import { getSql } from "../lib/db.js";
import { canWriteOrders } from "../lib/permissions.js";

export async function GET() {
    try {
        const sql = getSql();

        const orders = await sql`
            SELECT id, platform, status, created_at
            FROM orders
            ORDER BY id
        `;

        return Response.json(orders, {
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("Failed to fetch orders:", error.message);

        return Response.json(
            { error: "Failed to fetch orders" },
            { status: 500 },
        );
    }
}

export async function PATCH(request) {
    let body;

    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { id, status } = body ?? {};

    if (
        !Number.isInteger(id) ||
        id < 1 ||
        id > 2147483647 ||
        !["Pending", "Completed"].includes(status)
    ) {
        return Response.json(
            { error: "Invalid order ID or status" },
            { status: 400 },
        );
    }

    try {
        const sql = getSql();

        const [order] = await sql`
            UPDATE orders
            SET status = ${status}
            WHERE id = ${id}
            RETURNING id, platform, status, created_at
        `;

        if (!order) {
            return Response.json({ error: "Order not found" }, { status: 404 });
        }

        return Response.json(order);
    } catch (error) {
        console.error("Failed to update order:", error.message);

        return Response.json(
            { error: "Failed to update order" },
            { status: 500 },
        );
    }
}

export async function POST(request) {
    if (!canWriteOrders()) {
        return Response.json(
            { error: "Order modifications are disabled" },
            { status: 403 },
        );
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { platform } = body ?? {};

    if (!["Shopify", "Amazon", "Etsy"].includes(platform)) {
        return Response.json({ error: "Invalid platform" }, { status: 400 });
    }

    try {
        const sql = getSql();

        const [order] = await sql`
            INSERT INTO orders (platform)
            VALUES (${platform})
            RETURNING id, platform, status, created_at
        `;

        return Response.json(order, {
            status: 201,
        });
    } catch (error) {
        console.error("Failed to create order:", error.message);

        return Response.json(
            { error: "Failed to create order" },
            { status: 500 },
        );
    }
}
