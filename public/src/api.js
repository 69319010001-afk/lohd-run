// src/api.js
// ไคลเอนต์เรียก REST API ของ backend เอง (Express + PostgreSQL) — แทนที่ Supabase stub เดิม
// Endpoint ทั้งหมดอยู่ใต้ /api ซึ่งเสิร์ฟจากเซิร์ฟเวอร์เดียวกับหน้าเว็บ (ไม่ต้องตั้งค่า URL แยก)

const BASE = "/api";

export async function submitScore(name, score) {
  const res = await fetch(`${BASE}/leaderboard`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, score }),
  });
  if (!res.ok) throw new Error(`submitScore failed: ${res.status}`);
  return res.json();
}

export async function fetchLeaderboard(limit = 10) {
  const res = await fetch(`${BASE}/leaderboard?limit=${encodeURIComponent(limit)}`);
  if (!res.ok) throw new Error(`fetchLeaderboard failed: ${res.status}`);
  return res.json();
}
