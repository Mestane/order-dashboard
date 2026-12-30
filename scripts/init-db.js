import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

const schema = await readFile(
    new URL("../db/schema.sql", import.meta.url),
    "utf8",
);

const seed = await readFile(
    new URL("../db/seed.sql", import.meta.url),
    "utf8",
);

await sql.query(schema);
await sql.query(seed);

console.log("Database initialized successfully.");

const orders = await sql`
    SELECT * FROM orders ORDER BY id
`;

console.table(orders);
