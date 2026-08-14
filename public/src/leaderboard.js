// src/leaderboard.js
// เซิร์ฟเวอร์ (PostgreSQL) คือแหล่งข้อมูลหลัก — เก็บสำเนาไว้ใน localStorage เป็น fallback
// เผื่อเน็ตหลุด/เซิร์ฟเวอร์ล่ม จะได้ยังโชว์อันดับล่าสุดที่เครื่องได้

import { submitScore as submitRemote, fetchLeaderboard as fetchRemote } from "./api.js";

const KEY = "lohd101_leaderboard";
const MAX_ENTRIES = 50;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function getLocalBest() {
  const list = load();
  return list.length ? Math.max(...list.map((e) => e.score)) : 0;
}

/** บันทึกคะแนนใหม่ขึ้นเซิร์ฟเวอร์ก่อน แล้วเก็บสำเนา local ไว้เสมอ */
export async function submitScore(name, score) {
  const list = load();
  list.push({ name: name || "Player", score, date: new Date().toISOString() });
  list.sort((a, b) => b.score - a.score);
  save(list.slice(0, MAX_ENTRIES));

  try {
    await submitRemote(name || "Player", score);
  } catch (e) {
    console.warn("[leaderboard] submit to server failed, kept local copy", e);
  }
}

/** คืน list อันดับ (สูง→ต่ำ) จากเซิร์ฟเวอร์ ถ้าเรียกไม่ได้ค่อย fallback local */
export async function getTop(limit = 10) {
  try {
    return await fetchRemote(limit);
  } catch (e) {
    console.warn("[leaderboard] fetch from server failed, fallback to local", e);
    return load()
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }
}

export async function renderLeaderboard(container, currentName) {
  if (!container) return;
  const top = await getTop(10);
  container.innerHTML = "";
  if (top.length === 0) {
    container.innerHTML = `<p class="hint">ยังไม่มีคะแนนบันทึกไว้ — ลองเล่นแล้วจบด่านดูสิ!</p>`;
    return;
  }
  top.forEach((entry, i) => {
    const row = document.createElement("div");
    row.className = "leaderboard-row" + (entry.name === currentName ? " me" : "");

    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = `#${i + 1}`;
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = entry.name; // textContent เพื่อกัน XSS จากชื่อผู้เล่นที่ผู้ใช้พิมพ์เอง
    const score = document.createElement("span");
    score.className = "score";
    score.textContent = entry.score;

    row.append(rank, name, score);
    container.appendChild(row);
  });
}
