import "./style.css";

const orders = [
    { id: 1001, platform: "Shopify", status: "Pending" },
    { id: 1002, platform: "Amazon", status: "Completed" },
    { id: 1003, platform: "Etsy", status: "Pending" },
    { id: 1004, platform: "Shopify", status: "Pending" },
];

function render() {
    const completed = orders.filter(
        (order) => order.status === "Completed",
    ).length;

    document.querySelector("#app").innerHTML = `
        <header>
            <h1>Order Management - version 2</h1>
            <span>v1.1.0</span>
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

    if (order) {
        order.status = "Completed";
        render();
    }
});

render();
