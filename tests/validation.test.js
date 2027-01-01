import { test } from "node:test";
import assert from "node:assert/strict";

import {
    isValidOrderId,
    isValidPlatform,
    isValidStatus,
} from "../lib/validation.js";

test("accepts valid order IDs", () => {
    for (const id of [1, 1001, 2147483647]) {
        assert.equal(isValidOrderId(id), true);
    }
});

test("rejects invalid order IDs", () => {
    for (const id of [
        0,
        -1,
        2147483648,
        1.5,
        NaN,
        Infinity,
        "1001",
        null,
        undefined,
    ]) {
        assert.equal(isValidOrderId(id), false);
    }
});

test("accepts supported platforms", () => {
    for (const platform of ["Shopify", "Amazon", "Etsy"]) {
        assert.equal(isValidPlatform(platform), true);
    }
});

test("rejects unsupported platforms", () => {
    for (const platform of ["Unknown", "shopify", "", null, undefined]) {
        assert.equal(isValidPlatform(platform), false);
    }
});

test("accepts supported statuses", () => {
    for (const status of ["Pending", "Completed"]) {
        assert.equal(isValidStatus(status), true);
    }
});

test("rejects invalid statuses", () => {
    for (const status of ["Unknown", "pending", "", null, undefined]) {
        assert.equal(isValidStatus(status), false);
    }
});
