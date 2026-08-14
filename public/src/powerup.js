// src/powerup.js
// Power-up: Magnet, Shield, Speed, Double Coin
// วาดด้วย canvas vector shapes ล้วน ๆ ไม่ใช้ emoji (สอดคล้องกับ obstacle.js ที่ยังไม่มีไฟล์ภาพจริง)

import { rectsOverlap } from "./collision.js";
import { toast } from "./ui.js";

const KIND_META = {
  magnet: { icon: "magnet", duration: 6, label: "Magnet", color: "#ff7ac1" },
  shield: { icon: "shield", duration: 8, label: "Shield", color: "#2bb3a3" },
  speed: { icon: "bolt", duration: 5, label: "Speed Boost", color: "#f4b93f" },
  doubleCoin: { icon: "coin", duration: 7, label: "Double Coin", color: "#ffd35c" },
};

export const POWERUP_SIZE = 36;

export class Powerup {
  constructor(kind, x, y) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.collected = false;
    this.t = 0;
  }

  update(dt, worldSpeed) {
    this.x -= worldSpeed * dt;
    this.t += dt;
    this.y = this.baseY + Math.sin(this.t * 3) * 6;
  }

  getRect() {
    return { x: this.x - POWERUP_SIZE / 2, y: this.y - POWERUP_SIZE / 2, w: POWERUP_SIZE, h: POWERUP_SIZE };
  }

  draw(ctx) {
    const meta = KIND_META[this.kind];
    const r = POWERUP_SIZE / 2;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.shadowColor = "rgba(244,185,63,.8)";
    ctx.shadowBlur = 10;

    ctx.fillStyle = "rgba(21,15,48,.75)";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = meta.color;
    ctx.fillStyle = meta.color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawPowerupGlyph(ctx, this.kind, r * 0.55);

    ctx.restore();
  }
}

/** วาดสัญลักษณ์ของแต่ละ powerup ด้วยเส้น/รูปทรงล้วน ๆ ในกรอบรัศมี s รอบจุด (0,0) */
function drawPowerupGlyph(ctx, kind, s) {
  ctx.beginPath();
  if (kind === "magnet") {
    ctx.moveTo(-s * 0.6, -s);
    ctx.lineTo(-s * 0.6, s * 0.1);
    ctx.arc(0, s * 0.1, s * 0.6, Math.PI, 0, true);
    ctx.lineTo(s * 0.6, -s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, -s);
    ctx.lineTo(-s * 0.6, -s * 0.55);
    ctx.moveTo(s * 0.6, -s);
    ctx.lineTo(s * 0.6, -s * 0.55);
    ctx.stroke();
  } else if (kind === "shield") {
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.85, -s * 0.5);
    ctx.lineTo(s * 0.85, s * 0.15);
    ctx.quadraticCurveTo(s * 0.85, s * 0.9, 0, s * 1.05);
    ctx.quadraticCurveTo(-s * 0.85, s * 0.9, -s * 0.85, s * 0.15);
    ctx.lineTo(-s * 0.85, -s * 0.5);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === "speed") {
    ctx.moveTo(s * 0.15, -s);
    ctx.lineTo(-s * 0.55, s * 0.15);
    ctx.lineTo(0, s * 0.15);
    ctx.lineTo(-s * 0.15, s);
    ctx.lineTo(s * 0.55, -s * 0.15);
    ctx.lineTo(0, -s * 0.15);
    ctx.closePath();
    ctx.fill();
  } else {
    // doubleCoin: เหรียญสองวง
    ctx.arc(-s * 0.35, 0, s * 0.55, 0, Math.PI * 2);
    ctx.moveTo(s * 0.9, s * 0.55);
    ctx.arc(s * 0.35, 0, s * 0.55, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export class PowerupManager {
  constructor() {
    this.items = [];
    this.spawnTimer = 8;
    this.active = { magnet: 0, shield: 0, speed: 0, doubleCoin: 0 };
  }

  reset() {
    this.items = [];
    this.spawnTimer = 8;
    this.active = { magnet: 0, shield: 0, speed: 0, doubleCoin: 0 };
  }

  update(dt, worldSpeed, canvasWidth, groundY, player, onCollect) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const kinds = Object.keys(KIND_META);
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.items.push(new Powerup(kind, canvasWidth + 40, groundY - 130));
      this.spawnTimer = 9 + Math.random() * 6;
    }

    for (const p of this.items) {
      if (p.collected) continue;
      p.update(dt, worldSpeed);
      if (player && rectsOverlap(p.getRect(), player.getHitbox())) {
        p.collected = true;
        this.active[p.kind] = KIND_META[p.kind].duration;
        toast(`${KIND_META[p.kind].label}!`, KIND_META[p.kind].icon);
        onCollect?.(p);
      }
    }
    this.items = this.items.filter((p) => !p.collected && p.x > -60);

    for (const key of Object.keys(this.active)) {
      if (this.active[key] > 0) this.active[key] = Math.max(0, this.active[key] - dt);
    }
  }

  isActive(kind) {
    return this.active[kind] > 0;
  }

  /** ใช้ Shield กันชนหนึ่งครั้ง — คืน true ถ้ามี shield ให้ใช้ */
  consumeShield() {
    if (this.active.shield > 0) {
      this.active.shield = 0;
      return true;
    }
    return false;
  }

  draw(ctx) {
    for (const p of this.items) if (!p.collected) p.draw(ctx);
  }
}
