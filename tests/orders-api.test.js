import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { GET as getOrders } from "../api/orders.js";
import { db } from "../lib/db.js";
import * as ordersApi from "../api/orders.js";

import { POST } from "../api/orders.js";

import { GET, PATCH, DELETE } from "../api/orders/[id].js";

const mockOrder = {
    id: 1001,
    platform: "Shopify",
    status: "Pending",
    created_at: "2027-01-01T09:00:00.000Z",
};

function mockSqlReturning(t, rows) {
    const mockSql = t.mock.fn(async () => rows);

    t.mock.method(db, "getSql", () => mockSql);

    return mockSql;
}

function mockSqlThrowing(t) {
    const mockSql = t.mock.fn(async () => {
        throw new Error("Simulated database failure");
    });

    t.mock.method(db, "getSql", () => mockSql);

    return mockSql;
}

let originalWritesEnabled;
let originalDatabaseUrl;

beforeEach(() => {
    originalWritesEnabled = process.env.ORDER_WRITES_ENABLED;
    originalDatabaseUrl = process.env.DATABASE_URL;

    process.env.ORDER_WRITES_ENABLED = "false";
    delete process.env.DATABASE_URL;
});

afterEach(() => {
    if (originalWritesEnabled === undefined) {
        delete process.env.ORDER_WRITES_ENABLED;
    } else {
        process.env.ORDER_WRITES_ENABLED = originalWritesEnabled;
    }

    if (originalDatabaseUrl === undefined) {
        delete process.env.DATABASE_URL;
    } else {
        process.env.DATABASE_URL = originalDatabaseUrl;
    }
});

// Helper function
function createRequest(path, method, body) {
    return new Request(`http://localhost:3000${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
}

// GET validation
test("GET rejects invalid order ID", async () => {
    const request = createRequest("/api/orders/0", "GET");

    const response = await GET(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid order ID",
    });
});

// Write protection
test("POST rejects writes in read-only mode", async () => {
    const request = createRequest("/api/orders", "POST", {
        platform: "Shopify",
    });

    const response = await POST(request);

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
        error: "Order modifications are disabled",
    });
});

test("PATCH rejects writes in read-only mode", async () => {
    const request = createRequest("/api/orders/1001", "PATCH", {
        status: "Completed",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
        error: "Order modifications are disabled",
    });
});

test("DELETE rejects writes in read-only mode", async () => {
    const request = createRequest("/api/orders/1001", "DELETE");

    const response = await DELETE(request);

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
        error: "Order modifications are disabled",
    });
});

// POST validation
test("POST rejects invalid platform", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders", "POST", {
        platform: "Unknown",
    });

    const response = await POST(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid platform",
    });
});

test("POST rejects invalid JSON body", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = new Request("http://localhost:3000/api/orders", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: "{",
    });

    const response = await POST(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid JSON body",
    });
});

// PATCH validation
test("PATCH rejects invalid status", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders/1001", "PATCH", {
        status: "Unknown",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid status",
    });
});

// DELETE validation
test("DELETE rejects invalid order ID", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders/0", "DELETE");

    const response = await DELETE(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid order ID",
    });
});

test("GET returns all orders successfully", async (t) => {
    const mockOrders = [
        {
            id: 1001,
            platform: "Shopify",
            status: "Pending",
            created_at: "2027-01-01T09:00:00.000Z",
        },
        {
            id: 1002,
            platform: "Amazon",
            status: "Completed",
            created_at: "2027-01-01T09:00:00.000Z",
        },
    ];

    const mockSql = t.mock.fn(async () => mockOrders);

    t.mock.method(db, "getSql", () => mockSql);

    const response = await getOrders();

    assert.equal(response.status, 200);

    assert.deepEqual(await response.json(), mockOrders);

    assert.equal(response.headers.get("Cache-Control"), "no-store");

    assert.equal(mockSql.mock.callCount(), 1);
});

test("GET returns an existing order", async (t) => {
    const mockSql = mockSqlReturning(t, [mockOrder]);

    const request = createRequest("/api/orders/1001", "GET");

    const response = await GET(request);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), mockOrder);
    assert.equal(mockSql.mock.callCount(), 1);
});

test("GET returns 404 when order does not exist", async (t) => {
    mockSqlReturning(t, []);

    const request = createRequest("/api/orders/9999", "GET");

    const response = await GET(request);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
        error: "Order not found",
    });
});

test("POST creates an order successfully", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const mockSql = mockSqlReturning(t, [mockOrder]);
    const mockConsole = t.mock.method(console, "info", () => {});

    const request = createRequest("/api/orders", "POST", {
        platform: "Shopify",
    });

    const response = await POST(request);

    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), mockOrder);
    assert.equal(mockSql.mock.callCount(), 1);

    assert.deepEqual(mockSql.mock.calls[0].arguments.slice(1), ["Shopify"]);

    assert.equal(mockConsole.mock.callCount(), 1);

    const logEntry = JSON.parse(mockConsole.mock.calls[0].arguments[0]);

    assert.equal(logEntry.event, "order.created");
    assert.equal(logEntry.method, "POST");
    assert.equal(logEntry.orderId, 1001);
    assert.equal(logEntry.platform, "Shopify");
    assert.equal(logEntry.status, 201);
});

test("PATCH updates an order successfully", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const updatedOrder = {
        ...mockOrder,
        status: "Completed",
    };

    const mockSql = mockSqlReturning(t, [updatedOrder]);

    const request = createRequest("/api/orders/1001", "PATCH", {
        status: "Completed",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), updatedOrder);
    assert.equal(mockSql.mock.callCount(), 1);

    assert.deepEqual(mockSql.mock.calls[0].arguments.slice(1), [
        "Completed",
        1001,
    ]);
});

test("PATCH returns 404 when order does not exist", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    mockSqlReturning(t, []);

    const request = createRequest("/api/orders/9999", "PATCH", {
        status: "Completed",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
        error: "Order not found",
    });
});

test("DELETE removes an order successfully", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const mockSql = mockSqlReturning(t, [{ id: 1001 }]);

    const request = createRequest("/api/orders/1001", "DELETE");

    const response = await DELETE(request);

    assert.equal(response.status, 204);
    assert.equal(await response.text(), "");
    assert.equal(mockSql.mock.callCount(), 1);

    assert.deepEqual(mockSql.mock.calls[0].arguments.slice(1), [1001]);
});

test("DELETE returns 404 when order does not exist", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    mockSqlReturning(t, []);

    const request = createRequest("/api/orders/9999", "DELETE");

    const response = await DELETE(request);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
        error: "Order not found",
    });
});

test("GET returns 500 when fetching orders fails", async (t) => {
    const mockSql = mockSqlThrowing(t);

    const response = await getOrders();

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
        error: "Failed to fetch orders",
    });

    assert.equal(mockSql.mock.callCount(), 1);
});

test("GET returns 500 when fetching an order fails", async (t) => {
    mockSqlThrowing(t);

    const request = createRequest("/api/orders/1001", "GET");

    const response = await GET(request);

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
        error: "Failed to fetch order",
    });
});

test("POST returns 500 when creating an order fails", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    mockSqlThrowing(t);

    const request = createRequest("/api/orders", "POST", {
        platform: "Shopify",
    });

    const response = await POST(request);

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
        error: "Failed to create order",
    });
});

test("PATCH returns 500 when updating an order fails", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    mockSqlThrowing(t);

    const request = createRequest("/api/orders/1001", "PATCH", {
        status: "Completed",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
        error: "Failed to update order",
    });
});

test("DELETE returns 500 when deleting an order fails", async (t) => {
    process.env.ORDER_WRITES_ENABLED = "true";

    mockSqlThrowing(t);

    const request = createRequest("/api/orders/1001", "DELETE");

    const response = await DELETE(request);

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
        error: "Failed to delete order",
    });
});

test("collection endpoint must not expose legacy PATCH handler", () => {
    assert.equal("PATCH" in ordersApi, false);
});

test("PATCH rejects invalid order ID", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders/0", "PATCH", {
        status: "Completed",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid order ID",
    });
});

test("PATCH rejects invalid JSON body", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = new Request("http://localhost:3000/api/orders/1001", {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        body: "{",
    });

    const response = await PATCH(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid JSON body",
    });
});

test("POST rejects null body", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders", "POST", null);

    const response = await POST(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid platform",
    });
});

test("PATCH rejects null body", async () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    const request = createRequest("/api/orders/1001", "PATCH", null);

    const response = await PATCH(request);

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        error: "Invalid status",
    });
});
