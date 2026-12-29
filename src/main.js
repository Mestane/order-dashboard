import "./style.css";
const APP_ENV = import.meta.env.VITE_APP_ENV ?? "Unknown";

const orders = [
    { id: 1001, platform: "Shopify", status: "Pending" },
    { id: 1002, platform: "Amazon", status: "Completed" },
    { id: 1003, platform: "Etsy", status: "Pending" },
    { id: 1004, platform: "Shopify", status: "Pending" },
];

const STORAGE_KEY = "order-dashboard:completed-orders";

function loadOrderStatuses() {
    try {
        const completedIds = JSON.parse(
            localStorage.getItem(STORAGE_KEY) ?? "[]",
        );

        if (!Array.isArray(completedIds)) return;

        for (const order of orders) {
            if (completedIds.includes(order.id)) {
                order.status = "Completed";
            }
        }
    } catch (error) {
        console.warn("Failed to load order statuses:", error);
    }
}

function saveOrderStatuses() {
    try {
        const completedIds = orders
            .filter((order) => order.status === "Completed")
            .map((order) => order.id);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds));
    } catch (error) {
        console.warn("Failed to save order statuses:", error);
    }
}

loadOrderStatuses();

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
                            <button data-id="${order.id}"
                                ${order.status === "Completed" ? "disabled" : ""}>
                                Complete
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

document.querySelector("#app").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-id]");
    if (!button) return;

    const order = orders.find(
        (order) => order.id === Number(button.dataset.id),
    );

    if (order && order.status === "Pending") {
        order.status = "Completed";
        saveOrderStatuses();
        render();
    }
});

render();
