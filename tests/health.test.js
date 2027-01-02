import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../api/health.js";

test("GET health returns service status successfully", async () => {
    const response = await GET();

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.equal(body.status, "UP");
    assert.equal(body.service, "order-dashboard");
    assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
});
