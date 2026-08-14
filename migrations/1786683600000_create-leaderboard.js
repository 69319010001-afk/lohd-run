// migrations/1786683600000_create-leaderboard.js
// สร้างตาราง leaderboard — บันทึกชื่อ+คะแนนของผู้เล่น (ไม่มีระบบบัญชีผู้ใช้)

export const shorthands = undefined;

export const up = (pgm) => {
  pgm.createTable("leaderboard", {
    id: "id",
    name: { type: "varchar(24)", notNull: true },
    score: { type: "integer", notNull: true, check: "score >= 0" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  // รองรับ query หลักของแอป: ORDER BY score DESC, created_at ASC LIMIT n
  pgm.createIndex("leaderboard", [
    { name: "score", sort: "DESC" },
    { name: "created_at", sort: "ASC" },
  ], { name: "leaderboard_score_created_idx" });
};

export const down = (pgm) => {
  pgm.dropTable("leaderboard");
};
