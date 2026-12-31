function log(level, event, metadata = {}) {
    const entry = {
        ...metadata,
        timestamp: new Date().toISOString(),
        level,
        event,
    };

    const message = JSON.stringify(entry);

    switch (level) {
        case "ERROR":
            console.error(message);
            break;

        case "WARN":
            console.warn(message);
            break;

        default:
            console.info(message);
    }
}

export const logger = {
    info: (event, metadata) => log("INFO", event, metadata),
    warn: (event, metadata) => log("WARN", event, metadata),
    error: (event, metadata) => log("ERROR", event, metadata),
};
