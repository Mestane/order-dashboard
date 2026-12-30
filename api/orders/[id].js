import { getSql } from "../../lib/db.js";
import { canWriteOrders } from "../../lib/permissions.js";

function getOrderId(request) {
    const url = new URL(request.url);

    return Number(url.pathname.split("/").at(-1));
}

function isValidOrderId(id) {
    return Number.isInteger(id) && id >= 1 && id <= 2147483647;
}

export async function GET(request) {
    const id = getOrderId(request);

    if (!isValidOrderId(id)) {
        return Response.json({ error: "Invalid order ID" }, { status: 400 });
    }

    try {
        const sql = getSql();

        const [order] = await sql`
            SELECT id, platform, status, created_at
            FROM orders
            WHERE id = ${id}
        `;

        if (!order) {
            return Response.json({ error: "Order not found" }, { status: 404 });
        }

        return Response.json(order, {
            status: 200,
            headers: {
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("Failed to fetch order:", error.message);

        return Response.json(
            { error: "Failed to fetch order" },
            { status: 500 },
        );
    }
}

export async function PATCH(request) {
    if (!canWriteOrders()) {
        return Response.json(
            { error: "Order modifications are disabled" },
            { status: 403 },
        );
    }

    const id = getOrderId(request);

    if (!isValidOrderId(id)) {
        return Response.json({ error: "Invalid order ID" }, { status: 400 });
    }

    let body;

    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { status } = body ?? {};

    if (!["Pending", "Completed"].includes(status)) {
        return Response.json({ error: "Invalid status" }, { status: 400 });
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

export async function DELETE(request) {
    if (!canWriteOrders()) {
        return Response.json(
            { error: "Order modifications are disabled" },
            { status: 403 },
        );
    }

    const id = getOrderId(request);

    if (!isValidOrderId(id)) {
        return Response.json({ error: "Invalid order ID" }, { status: 400 });
    }

    try {
        const sql = getSql();

        const [order] = await sql`
            DELETE FROM orders
            WHERE id = ${id}
            RETURNING id
        `;

        if (!order) {
            return Response.json({ error: "Order not found" }, { status: 404 });
        }

        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("Failed to delete order:", error.message);

        return Response.json(
            { error: "Failed to delete order" },
            { status: 500 },
        );
    }
}
