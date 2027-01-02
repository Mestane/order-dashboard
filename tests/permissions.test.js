import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { canWriteOrders } from "../lib/permissions.js";

let originalValue;

beforeEach(() => {
    originalValue = process.env.ORDER_WRITES_ENABLED;
});

afterEach(() => {
    if (originalValue === undefined) {
        delete process.env.ORDER_WRITES_ENABLED;
    } else {
        process.env.ORDER_WRITES_ENABLED = originalValue;
    }
});

test("allows writes when flag is true", () => {
    process.env.ORDER_WRITES_ENABLED = "true";

    assert.equal(canWriteOrders(), true);
});

test("denies writes when flag is false", () => {
    process.env.ORDER_WRITES_ENABLED = "false";

    assert.equal(canWriteOrders(), false);
});

test("denies writes when flag is missing", () => {
    delete process.env.ORDER_WRITES_ENABLED;

    assert.equal(canWriteOrders(), false);
});

test("denies writes when flag is invalid", () => {
    process.env.ORDER_WRITES_ENABLED = "invalid";

    assert.equal(canWriteOrders(), false);
});

test("denies writes when flag is empty", () => {
    process.env.ORDER_WRITES_ENABLED = "";

    assert.equal(canWriteOrders(), false);
});

test("denies writes when flag is uppercase TRUE", () => {
    process.env.ORDER_WRITES_ENABLED = "TRUE";

    assert.equal(canWriteOrders(), false);
});
