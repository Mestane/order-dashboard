export function canWriteOrders() {
    return process.env.ORDER_WRITES_ENABLED === "true";
}
