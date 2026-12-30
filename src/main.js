import "./style.css";
const APP_ENV = import.meta.env.VITE_APP_ENV ?? "Unknown";
const WRITES_ENABLED = import.meta.env.VITE_ORDER_WRITES_ENABLED === "true";

let orders = [];
let updateInProgress = false;

function render() {
    const completed = orders.filter(
        (order) => order.status === "Completed",
    ).length;

    document.querySelector("#app").innerHTML = `
        <header>
            <h1>Order Management - version 2</h1>
            <span>v1.1.1 | ${APP_ENV}</span>
        </header>

        <section class="stats">
            <article>
                Total Orders
                <strong>${orders.length}</strong>
            </article>
            <article>
                Pending
                <strong>${orders.length - completed}</strong>
            </article>
            <article>
                Completed
                <strong>${completed}</strong>
            </article>
        </section>

        ${!WRITES_ENABLED ? '<p class="read-only-notice">Read-only demo mode</p>' : ""}
        <form id="order-form">
            <select name="platform" required
                ${updateInProgress || !WRITES_ENABLED ? "disabled" : ""}>
                <option value="Shopify">Shopify</option>
                <option value="Amazon">Amazon</option>
                <option value="Etsy">Etsy</option>
            </select>

            <button type="submit"
                ${updateInProgress || !WRITES_ENABLED ? "disabled" : ""}>
                Add Order
            </button>
        </form>

        <table>
            <thead>
                <tr>
                    <th>Order</th>
                    <th>Platform</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${orders
                    .map(
                        (order) => `
                    <tr>
                        <td>#${order.id}</td>
                        <td>${order.platform}</td>
                        <td class="${order.status.toLowerCase()}">
                            ${order.status}
                        </td>
                        <td>
                            <button
                                data-id="${order.id}"
                                data-action="complete"
                                ${order.status === "Completed" || updateInProgress || !WRITES_ENABLED ? "disabled" : ""}>
                                Complete
                            </button>

                            <button
                                class="delete-button"
                                data-id="${order.id}"
                                data-action="delete"
                                ${updateInProgress || !WRITES_ENABLED ? "disabled" : ""}>
                                Delete
                            </button>
                        </td>
                    </tr>
                `,
                    )
                    .join("")}
            </tbody>
        </table>
    `;
}

document.querySelector("#app").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-id][data-action]");

    if (!button || button.disabled || updateInProgress) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (!["complete", "delete"].includes(action)) return;

    if (action === "delete" && !confirm(`Delete order #${id}?`)) {
        return;
    }

    updateInProgress = true;
    render();

    try {
        if (action === "complete") {
            const response = await fetch(`/api/orders/${id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    status: "Completed",
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const updatedOrder = await response.json();

            orders = orders.map((order) =>
                order.id === id ? updatedOrder : order,
            );
        }

        if (action === "delete") {
            const response = await fetch(`/api/orders/${id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            orders = orders.filter((order) => order.id !== id);
        }
    } catch (error) {
        console.error("Order operation failed:", error);
        alert("Order operation failed.");
    } finally {
        updateInProgress = false;
        render();
    }
});

document.querySelector("#app").addEventListener("submit", async (event) => {
    if (event.target.id !== "order-form") return;

    event.preventDefault();

    if (updateInProgress) return;

    const formData = new FormData(event.target);
    const platform = formData.get("platform");

    updateInProgress = true;
    render();

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ platform }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const newOrder = await response.json();

        orders.push(newOrder);
    } catch (error) {
        console.error("Failed to create order:", error);
        alert("Failed to create order.");
    } finally {
        updateInProgress = false;
        render();
    }
});

async function initialize() {
    const app = document.querySelector("#app");

    app.textContent = "Loading orders...";

    try {
        const response = await fetch("/api/orders");

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        orders = await response.json();

        render();
    } catch (error) {
        console.error("Failed to load orders:", error);
        app.textContent = "Failed to load orders.";
    }
}

initialize();
