// server/db.js
// PostgreSQL connection pool ตัวเดียวที่ใช้ร่วมกันทั้งแอป

import pg from "pg";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn(
    "[db] DATABASE_URL is not set — API routes that touch the database will fail until it is configured (see .env.example)."
  );
}

export const pool = connectionString
  ? new Pool({
      connectionString,
      max: Number(process.env.DB_POOL_MAX || 10),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    })
  : null;

pool?.on("error", (err) => {
  // ป้องกัน connection ที่ idle อยู่แล้วหลุดเงียบ ๆ ไม่ให้ crash ทั้งโปรเซส
  console.error("[db] unexpected error on idle client", err);
});

export async function query(text, params) {
  if (!pool) throw new Error("Database is not configured (DATABASE_URL missing)");
  return pool.query(text, params);
}

export async function healthCheck() {
  if (!pool) return false;
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
