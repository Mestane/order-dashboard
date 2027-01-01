export function isValidOrderId(id) {
    return Number.isInteger(id) && id >= 1 && id <= 2147483647;
}

export function isValidPlatform(platform) {
    return ["Shopify", "Amazon", "Etsy"].includes(platform);
}

export function isValidStatus(status) {
    return ["Pending", "Completed"].includes(status);
}
