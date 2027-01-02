import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { db } from "../lib/db.js";

let originalDatabaseUrl;

beforeEach(() => {
    originalDatabaseUrl = process.env.DATABASE_URL;

    delete process.env.DATABASE_URL;
});

afterEach(() => {
    if (originalDatabaseUrl === undefined) {
        delete process.env.DATABASE_URL;
    } else {
        process.env.DATABASE_URL = originalDatabaseUrl;
    }
});

test("getSql throws when DATABASE_URL is missing", () => {
    assert.throws(() => db.getSql(), /DATABASE_URL/);
});

test("getSql creates a SQL client when DATABASE_URL is configured", () => {
    process.env.DATABASE_URL =
        "postgresql://test:test@db.example.invalid/test?sslmode=require";

    const sql = db.getSql();

    assert.equal(typeof sql, "function");
});
