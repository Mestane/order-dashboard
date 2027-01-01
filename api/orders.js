import { getSql } from "../lib/db.js";
import { canWriteOrders } from "../lib/permissions.js";
import { logger } from "../lib/logger.js";

export async function GET() {
    const handlerStart = performance.now();

    try {
        const sql = getSql();

        const queryStart = performance.now();

        const orders = await sql`
            SELECT id, platform, status, created_at
            FROM orders
            ORDER BY id
        `;

        const queryDuration = performance.now() - queryStart;

        const response = Response.json(orders, {
            status: 200,
            headers: {
                "Cache-Control": "no-store",
            },
        });

        const handlerDuration = performance.now() - handlerStart;

        logger.info("orders.query.completed", {
            method: "GET",
            operation: "SELECT",
            queryDurationMs: Number(queryDuration.toFixed(2)),
            handlerDurationMs: Number(handlerDuration.toFixed(2)),
            rowCount: orders.length,
            status: 200,
        });

        return response;
    } catch (error) {
        logger.error("orders.fetch.failed", {
            method: "GET",
            status: 500,
            errorType: error.name,
        });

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
        logger.warn("order.write.denied", {
            method: "POST",
            status: 403,
        });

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

        logger.info("order.created", {
            method: "POST",
            orderId: order.id,
            orderStatus: order.platform,
            status: 201,
        });

        return Response.json(order, {
            status: 201,
        });
    } catch (error) {
        logger.error("order.create.failed", {
            method: "POST",
            status: 500,
            errorType: error.name,
        });

        return Response.json(
            { error: "Failed to create order" },
            { status: 500 },
        );
    }
}
