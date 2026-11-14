import { byId } from "./data.js";
export class Battle {
  constructor(deck) {
    this.deck = [...deck];
    this.units = [];
    this.energy = 300;
    this.time = 0;
    this.bases = [2400, 2400];
    this.cooldowns = {};
    this.spawnTime = 3;
    this.result = null;
    this.paused = false;
    this.kills = 0;
    this.serial = 0;
    this.effects = [];
  }
  summon(id, enemy = false) {
    const p = byId(id);
    if (
      !p ||
      this.result ||
      this.paused ||
      (!enemy &&
        (!this.deck.includes(id) ||
          this.energy < p.cost ||
          (this.cooldowns[id] || 0) > 0))
    )
      return false;
    if (!enemy) {
      this.energy -= p.cost;
      this.cooldowns[id] = p.cooldown;
    }
    this.units.push({
      ...p,
      hp: enemy ? p.hp * 0.8 : p.hp,
      maxHp: enemy ? p.hp * 0.8 : p.hp,
      atk: enemy ? p.atk * 0.8 : p.atk,
      enemy,
      x: enemy ? 1020 : 180,
      attack: 0,
      uid: this.serial++,
    });
    return true;
  }
  update(dt) {
    if (this.paused || this.result) return;
    dt = Math.min(dt, 0.1);
    this.time += dt;
    this.energy = Math.min(999, this.energy + 40 * dt);
    for (const k in this.cooldowns)
      this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    this.spawnTime -= dt;
    if (this.spawnTime <= 0) {
      const pool = this.time < 25 ? [133, 1, 52] : [1, 4, 7, 25, 52];
      this.summon(pool[Math.floor(this.time * 7) % pool.length], true);
      this.spawnTime = Math.max(2.7, 6 - this.time / 50);
    }
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.attack -= dt;
      const dir = u.enemy ? -1 : 1;
      const target = this.units
        .filter(
          (v) => v.enemy !== u.enemy && v.hp > 0 && (v.x - u.x) * dir >= -20,
        )
        .sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x))[0];
      const base = u.enemy ? 130 : 1070;
      const inRange = target && Math.abs(target.x - u.x) <= u.range;
      if (inRange || Math.abs(base - u.x) <= u.range) {
        if (u.attack <= 0) {
          u.attack = 1;
          const x = inRange ? target.x : base;
          if (inRange) {
            target.hp -= u.atk;
            if (target.hp <= 0 && !u.enemy) this.kills++;
          } else
            this.bases[u.enemy ? 0 : 1] = Math.max(
              0,
              this.bases[u.enemy ? 0 : 1] - u.atk,
            );
          this.effects.push({
            x,
            y: 350,
            life: 0.35,
            color: u.enemy ? "#ff7891" : "#ffda68",
          });
        }
      } else u.x += dir * u.speed * dt;
    }
    this.units = this.units.filter((u) => u.hp > 0);
    this.effects = this.effects.filter((e) => (e.life -= dt) > 0);
    if (this.bases[0] <= 0) this.result = "defeat";
    else if (this.bases[1] <= 0) this.result = "victory";
  }
}
export function drawBattle(ctx, b, images) {
  const w = 1200,
    h = 480;
  ctx.clearRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#b8e5ea");
  sky.addColorStop(0.65, "#eaf0d5");
  sky.addColorStop(1, "#89b59b");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#83aaa7" : "#a6c6b6";
    ctx.beginPath();
    ctx.moveTo(i * 260 - 200, 310);
    ctx.lineTo(i * 260 + 20, 100 + (i % 3) * 30);
    ctx.lineTo(i * 260 + 280, 310);
    ctx.fill();
  }
  ctx.fillStyle = "#76aa8b";
  ctx.fillRect(0, 305, w, 175);
  ctx.fillStyle = "#d7d0ad";
  ctx.beginPath();
  ctx.moveTo(0, 355);
  ctx.lineTo(1200, 335);
  ctx.lineTo(1200, 425);
  ctx.lineTo(0, 445);
  ctx.fill();
  ctx.strokeStyle = "#eef4d5";
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(1200, 380);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [i, x] of [130, 1070].entries()) {
    ctx.fillStyle = "#2a3651";
    ctx.fillRect(x - 43, 235, 86, 128);
    ctx.fillStyle = i ? "#d86687" : "#7372e1";
    ctx.fillRect(x - 55, 235, 110, 24);
    ctx.fillStyle = "#eaf2f1";
    ctx.fillRect(x - 30, 275, 60, 85);
    ctx.fillStyle = i ? "#ef8ba8" : "#83ddd0";
    ctx.beginPath();
    ctx.arc(x, 295, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#243047";
    ctx.fillRect(x - 20, 325, 40, 35);
    ctx.fillStyle = "#29354b";
    ctx.fillRect(x - 58, 202, 116, 9);
    ctx.fillStyle = i ? "#ed7897" : "#63d6bb";
    ctx.fillRect(x - 58, 202, (116 * b.bases[i]) / 2400, 9);
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#29354b";
    ctx.fillText(`${Math.ceil(b.bases[i])} / 2400`, x, 192);
  }
  for (const u of [...b.units].sort((a, b) => a.uid - b.uid)) {
    let y = 350 + (u.uid % 3) * 13;
    ctx.fillStyle = "#25384330";
    ctx.beginPath();
    ctx.ellipse(u.x, y + 23, 32, 8, 0, 0, 7);
    ctx.fill();
    const im = images[u.id];
    if (im?.complete && im.naturalWidth) {
      ctx.save();
      ctx.translate(u.x, y - 18 + Math.sin(b.time * 7 + u.uid) * 3);
      if (u.enemy) ctx.scale(-1, 1);
      ctx.drawImage(im, -43, -43, 86, 86);
      ctx.restore();
    }
    ctx.fillStyle = "#27344a";
    ctx.fillRect(u.x - 23, y - 64, 46, 5);
    ctx.fillStyle = u.enemy ? "#ff8799" : "#68dec3";
    ctx.fillRect(u.x - 23, y - 64, 46 * Math.max(0, u.hp / u.maxHp), 5);
  }
  for (const e of b.effects) {
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 30 * (1 - e.life / 0.4), 0, 7);
    ctx.stroke();
  }
}
