import { test } from "node:test";
import assert from "node:assert/strict";
import { logger } from "../lib/logger.js";

for (const level of ["info", "warn", "error"]) {
    test(`logger.${level} produces structured log`, (t) => {
        const mockConsole = t.mock.method(console, level, () => {});

        logger[level]("test.event", {
            orderId: 1001,
            status: 200,
        });

        assert.equal(mockConsole.mock.callCount(), 1);

        const entry = JSON.parse(
            mockConsole.mock.calls[0].arguments[0],
        );

        assert.equal(entry.level, level.toUpperCase());
        assert.equal(entry.event, "test.event");
        assert.equal(entry.orderId, 1001);
        assert.equal(entry.status, 200);

        assert.ok(!Number.isNaN(Date.parse(entry.timestamp)));
    });
}

test("logger works without metadata", (t) => {
    const mockConsole = t.mock.method(console, "info", () => {});

    logger.info("application.started");

    const entry = JSON.parse(
        mockConsole.mock.calls[0].arguments[0],
    );

    assert.equal(entry.level, "INFO");
    assert.equal(entry.event, "application.started");
});

test("logger protects reserved fields from metadata", (t) => {
    const mockConsole = t.mock.method(console, "info", () => {});

    logger.info("application.started", {
        level: "ERROR",
        event: "incorrect.event",
        timestamp: "invalid",
    });

    const entry = JSON.parse(
        mockConsole.mock.calls[0].arguments[0],
    );

    assert.equal(entry.level, "INFO");
    assert.equal(entry.event, "application.started");

    assert.ok(!Number.isNaN(Date.parse(entry.timestamp)));
});
