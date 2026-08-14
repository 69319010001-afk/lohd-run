// server/index.js
// Express app: เสิร์ฟหน้าเว็บเกม (public/) + REST API (/api/*) จากโปรเซสเดียว
// รันหลัง reverse proxy (nginx) บน Ubuntu ผ่าน systemd — ดู deploy/ และ README.md

import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import compression from "compression";

import { healthCheck } from "./db.js";
import leaderboardRouter from "./routes/leaderboard.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const PORT = Number(process.env.PORT || 3000);

const app = express();

// อยู่หลัง nginx เสมอในโปรดักชัน — ต้องเชื่อ X-Forwarded-* เพื่อให้ rate-limit/log เห็น IP จริง
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        mediaSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
      },
    },
  })
);
app.use(compression());
app.use(express.json({ limit: "10kb" }));

app.get("/healthz", async (_req, res) => {
  const dbOk = await healthCheck();
  res.status(dbOk ? 200 : 503).json({ ok: dbOk, uptime: process.uptime() });
});

app.use("/api/leaderboard", leaderboardRouter);

app.use(
  express.static(PUBLIC_DIR, {
    maxAge: process.env.NODE_ENV === "production" ? "1d" : 0,
    index: "index.html",
  })
);

// 404 สำหรับ /api/* ที่ไม่ match route ไหนเลย
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[server] unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(PORT, () => {
  console.log(`[server] LOHD RUN 101 listening on port ${PORT}`);
});

function shutdown(signal) {
  console.log(`[server] received ${signal}, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
