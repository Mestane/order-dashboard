const orders = [
    { id: 1001, platform: "Shopify", status: "Pending" },
    { id: 1002, platform: "Amazon", status: "Completed" },
    { id: 1003, platform: "Etsy", status: "Pending" },
    { id: 1004, platform: "Shopify", status: "Pending" },
];

export function GET() {
    return Response.json(orders);
}
