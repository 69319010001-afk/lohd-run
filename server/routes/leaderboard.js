// server/routes/leaderboard.js
// GET  /api/leaderboard?limit=10   -> อันดับคะแนนสูงสุด
// POST /api/leaderboard {name,score} -> บันทึกคะแนนใหม่ (ไม่มีระบบบัญชีผู้ใช้ ตามที่ตกลงไว้)

import { Router } from "express";
import rateLimit from "express-rate-limit";
import { query } from "../db.js";

const router = Router();

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 10;
const MAX_NAME_LEN = 24;
const MAX_SCORE = 10_000_000; // กันคะแนนหลุดโลกจากการยิง API ตรง ๆ

const submitLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "ส่งคะแนนบ่อยเกินไป กรุณาลองใหม่ภายหลัง" },
});

function sanitizeName(raw) {
  if (typeof raw !== "string") return null;
  let cleaned = "";
  for (const ch of raw) {
    const code = ch.codePointAt(0);
    if (code >= 0x20 && code !== 0x7f) cleaned += ch;
  }
  cleaned = cleaned.trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_NAME_LEN);
}

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(req.query.limit, 10) || DEFAULT_LIMIT));
    const { rows } = await query(
      "SELECT name, score, created_at FROM leaderboard ORDER BY score DESC, created_at ASC LIMIT $1",
      [limit]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post("/", submitLimiter, async (req, res, next) => {
  try {
    const name = sanitizeName(req.body?.name) || "Player";
    const score = Number(req.body?.score);

    if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
      return res.status(400).json({ error: `score ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง ${MAX_SCORE}` });
    }

    const { rows } = await query(
      "INSERT INTO leaderboard (name, score) VALUES ($1, $2) RETURNING id, name, score, created_at",
      [name, score]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
