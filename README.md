# ปลาหลดรั้น 101 — LOHD RUN 101

เกมวิ่งเก็บเหรียญ/ตอบคำถามในธีมจังหวัดร้อยเอ็ด รันเป็นเว็บแอป Node.js (Express) ตัวเดียว
ที่เสิร์ฟทั้งหน้าเกม (static frontend) และ REST API สำหรับ leaderboard ที่บันทึกลง PostgreSQL จริง

## โครงสร้างโปรเจกต์

```
server/           Express app (API + เสิร์ฟไฟล์ static จาก public/)
  index.js        entrypoint
  db.js           PostgreSQL connection pool
  routes/         REST routes (/api/leaderboard)
migrations/       node-pg-migrate migration files (schema ของฐานข้อมูล)
public/           หน้าเว็บเกมทั้งหมด (HTML/CSS/JS/assets) — โฟลเดอร์นี้ถูกเสิร์ฟตรง ๆ
  src/            โค้ดเกม (ES modules) — game.js, player.js, icons.js ฯลฯ
  data/           ข้อมูลด่าน/สถานที่/คำถาม/badge
  assets/         sprite, เสียง, พื้นหลัง, โลโก้
deploy/           ตัวอย่าง config สำหรับ deploy บน Ubuntu (systemd + nginx)
outputs/, work/   โค้ดเวอร์ชันเก่า/ไฟล์ระหว่างทำงาน — เก็บไว้อ้างอิงเท่านั้น ไม่ใช้ deploy
```

ทุกไอคอนในหน้าเว็บมาจาก SVG sprite ที่ฝังไว้ใน `public/index.html` (ดู `<svg id="iconSprite">`)
และเรียกใช้ผ่าน `public/src/icons.js` — ไม่มีการใช้ emoji ในโค้ดหรือ UI จุดใดเลย

## เตรียมเครื่อง (dev หรือ server) — Ubuntu

```bash
# Node.js 20 LTS (ผ่าน NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# PostgreSQL
sudo apt-get install -y postgresql postgresql-contrib
sudo -u postgres psql -c "CREATE USER lohd_run WITH PASSWORD 'changeme';"
sudo -u postgres psql -c "CREATE DATABASE lohd_run_101 OWNER lohd_run;"
```

## รันตอน dev (เครื่องตัวเอง)

```bash
npm install
cp .env.example .env        # แก้ DATABASE_URL ให้ตรงกับ Postgres ของคุณ
npm run migrate:up          # สร้างตาราง leaderboard
npm run dev                 # http://localhost:3000
```

ถ้ายังไม่ตั้งค่า `DATABASE_URL` เกมยังเปิดเล่นได้ปกติ (คะแนนจะ fallback ไปเก็บที่ localStorage
ฝั่งเบราว์เซอร์แทน) แต่ endpoint `/api/leaderboard` จะตอบ error จนกว่าจะต่อฐานข้อมูลจริง

## Deploy จริงบน Ubuntu server

1. คัดลอกโปรเจกต์ไปที่เซิร์ฟเวอร์ เช่น `/var/www/lohd-run-101` แล้ว `npm ci --omit=dev`
2. สร้าง `.env` จาก `.env.example` และตั้งรหัสผ่านฐานข้อมูลจริง (อย่า commit ไฟล์นี้)
3. รัน migration: `npm run migrate:up`
4. ติดตั้ง systemd service:
   ```bash
   sudo cp deploy/lohd-run-101.service /etc/systemd/system/
   sudo useradd --system --home /var/www/lohd-run-101 --shell /usr/sbin/nologin lohdrun
   sudo chown -R lohdrun:lohdrun /var/www/lohd-run-101
   sudo systemctl daemon-reload
   sudo systemctl enable --now lohd-run-101
   sudo systemctl status lohd-run-101
   ```
5. ตั้ง nginx reverse proxy:
   ```bash
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/lohd-run-101
   # แก้ server_name ในไฟล์ให้เป็นโดเมนจริงก่อน
   sudo ln -s /etc/nginx/sites-available/lohd-run-101 /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d your-domain.com   # ออก HTTPS ให้อัตโนมัติ
   ```
6. ตรวจสุขภาพเซิร์ฟเวอร์ได้ที่ `GET /healthz` (คืน `{ok:true}` เมื่อต่อฐานข้อมูลได้)

### อัปเดตเวอร์ชันใหม่

```bash
git pull
npm ci --omit=dev
npm run migrate:up          # รัน migration ใหม่ (ถ้ามี) ก่อน restart เสมอ
sudo systemctl restart lohd-run-101
```

## คำสั่ง migration ที่ใช้บ่อย

```bash
npm run migrate:up          # apply migration ทั้งหมดที่ยังไม่รัน
npm run migrate:down        # rollback migration ล่าสุด 1 ตัว
npm run migrate:create ชื่อ-migration   # สร้างไฟล์ migration ใหม่
```

## API

- `GET /api/leaderboard?limit=10` — คืนอันดับคะแนนสูงสุด `[{name, score, created_at}, ...]`
- `POST /api/leaderboard` — body `{"name": "...", "score": 123}` บันทึกคะแนนใหม่ (จำกัด 20 ครั้ง/5 นาที/IP)
- `GET /healthz` — health check สำหรับ monitoring
