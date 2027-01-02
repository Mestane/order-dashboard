import { test, before } from "node:test";
import assert from "node:assert/strict";
import { db } from "../lib/db.js";
import { POST } from "../api/orders.js";
import { GET, PATCH, DELETE } from "../api/orders/[id].js";

before(() => {
    const databaseUrl = process.env.TEST_DATABASE_URL;
    const expectedHost = process.env.TEST_DATABASE_HOST;

    assert.ok(databaseUrl, "TEST_DATABASE_URL must be configured");

    assert.ok(expectedHost, "TEST_DATABASE_HOST must be configured");

    const url = new URL(databaseUrl);

    assert.equal(
        url.hostname,
        expectedHost,
        "Refusing to run against an unexpected database",
    );

    process.env.DATABASE_URL = databaseUrl;
    process.env.ORDER_WRITES_ENABLED = "true";
});

function createRequest(path, method, body) {
    return new Request(`http://localhost:3000${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

test("connects to the test database successfully", async () => {
    const sql = db.getSql();

    const [result] = await sql`
        SELECT 1 AS connected
    `;

    assert.equal(result.connected, 1);
});

test("completes the order CRUD lifecycle", async (t) => {
    const sql = db.getSql();

    // CREATE
    const createResponse = await POST(
        createRequest("/api/orders", "POST", {
            platform: "Shopify",
        }),
    );

    assert.equal(createResponse.status, 201);

    const createdOrder = await createResponse.json();
    const id = createdOrder.id;

    assert.ok(Number.isInteger(id) && id > 0);

    // CLEANUP
    t.after(async () => {
        await sql`
            DELETE FROM orders
            WHERE id = ${id}
        `;
    });

    assert.equal(createdOrder.platform, "Shopify");
    assert.equal(createdOrder.status, "Pending");

    // READ
    const getResponse = await GET(createRequest(`/api/orders/${id}`, "GET"));

    assert.equal(getResponse.status, 200);

    const fetchedOrder = await getResponse.json();

    assert.equal(fetchedOrder.id, id);
    assert.equal(fetchedOrder.status, "Pending");

    // UPDATE
    const updateResponse = await PATCH(
        createRequest(`/api/orders/${id}`, "PATCH", {
            status: "Completed",
        }),
    );

    assert.equal(updateResponse.status, 200);

    const updatedOrder = await updateResponse.json();

    assert.equal(updatedOrder.status, "Completed");

    // VERIFY DATABASE
    const [databaseOrder] = await sql`
        SELECT status
        FROM orders
        WHERE id = ${id}
    `;

    assert.equal(databaseOrder.status, "Completed");

    // DELETE
    const deleteResponse = await DELETE(
        createRequest(`/api/orders/${id}`, "DELETE"),
    );

    assert.equal(deleteResponse.status, 204);

    // VERIFY DELETION
    const orders = await sql`
        SELECT id
        FROM orders
        WHERE id = ${id}
    `;

    assert.equal(orders.length, 0);
});

test("database rejects invalid platform", async (t) => {
    const sql = db.getSql();

    await assert.rejects(
        async () => {
            const [order] = await sql`
                INSERT INTO orders (platform)
                VALUES ('Unknown')
                RETURNING id
            `;

            t.after(async () => {
                await sql`
                    DELETE FROM orders
                    WHERE id = ${order.id}
                `;
            });
        },
        { code: "23514" },
    );
});

test("database rejects invalid status", async (t) => {
    const sql = db.getSql();

    await assert.rejects(
        async () => {
            const [order] = await sql`
                INSERT INTO orders (platform, status)
                VALUES ('Shopify', 'Invalid')
                RETURNING id
            `;

            t.after(async () => {
                await sql`
                    DELETE FROM orders
                    WHERE id = ${order.id}
                `;
            });
        },
        { code: "23514" },
    );
});
