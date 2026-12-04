import { byId, roster, spriteId, formName, stages } from "./data.js";
import { stats, bonuses, newSave } from "./state.js";
export const FIELD = { width: 1400, enemy: 115, ally: 1285, cap: 50 };
export class Battle {
  constructor(
    save = newSave(),
    stage = stages[0],
    items = [],
    rng = Math.random,
  ) {
    this.save = structuredClone(save);
    this.deck = [...save.deck];
    this.stage = stage;
    this.items = [...items];
    this.rng = rng;
    this.units = [];
    this.effects = [];
    this.time = 0;
    this.money = 0;
    this.worker = items.includes("rich") ? 8 : 1;
    this.cooldowns = {};
    this.paused = false;
    this.result = null;
    this.kills = 0;
    this.serial = 0;
    this.spawnTime = 4;
    this.spawnIndex = 0;
    this.cannon = 0;
    this.cannonFlash = 0;
    this.bossSpawned = false;
    this.bossAlert = 0;
    this.sniper = 12;
    this.rewarded = false;
    this.baseMax = [
      stage.baseHP,
      Math.round(3000 * (1 + save.upgrades.base * 0.12)),
    ];
    this.bases = [...this.baseMax];
    this.bonus = bonuses(save);
    this.combo =
      this.deck.includes(1) && this.deck.includes(4) && this.deck.includes(7);
    if (this.combo)
      this.baseMax[1] = this.bases[1] = Math.round(this.baseMax[1] * 1.1);
  }
  get capacity() {
    return Math.floor(
      (1000 + (this.worker - 1) * 850) * (1 + this.save.upgrades.wallet * 0.08),
    );
  }
  get income() {
    return (
      (48 + (this.worker - 1) * 16) *
      (1 + this.save.upgrades.income * 0.08) *
      this.bonus.income
    );
  }
  get workerCost() {
    return 140 * this.worker;
  }
  get cannonTime() {
    return 35 * (1 - this.save.upgrades.charge * 0.03);
  }
  get count() {
    return this.units.filter((u) => !u.enemy && u.hp > 0).length;
  }
  upgradeWorker() {
    if (
      this.paused ||
      this.result ||
      this.worker === 8 ||
      this.money < this.workerCost
    )
      return false;
    this.money -= this.workerCost;
    this.worker++;
    return true;
  }
  summon(id) {
    const p = byId(id);
    if (
      !p ||
      !this.deck.includes(id) ||
      !this.save.levels[id] ||
      this.paused ||
      this.result ||
      this.money < p.cost ||
      (this.cooldowns[id] || 0) > 0 ||
      this.count >= FIELD.cap
    )
      return false;
    const st = stats(this.save, p);
    this.money -= p.cost;
    this.cooldowns[id] = st.cooldown;
    this.createUnit(st, false);
    return true;
  }
  createUnit(p, enemy = false, boss = false) {
    const lv = p.level || 1;
    const u = {
      ...p,
      uid: ++this.serial,
      enemy,
      boss,
      sprite: p.sprite || spriteId(p, lv),
      name: formName(p, lv),
      x: enemy ? FIELD.enemy + 40 : FIELD.ally - 40,
      hp: p.hp,
      maxHP: p.hp,
      wait: 0,
      windup: 0,
      attacking: false,
      stun: 0,
      slow: 0,
      knock: 0,
      kbLeft: p.kb - 1,
      nextKB: (p.hp * (p.kb - 1)) / p.kb,
      attackFlash: 0,
      hitFlash: 0,
      metal: !!p.metal,
    };
    this.units.push(u);
    return u;
  }
  spawnEnemy(id, boss = false) {
    if (this.units.filter((u) => u.enemy).length >= 50) return null;
    const original =
      byId(id) || roster.find((p) => p.forms.includes(id)) || byId(19);
    const factor =
      this.stage.mult *
      (boss ? 5 : 1) *
      (1 + Math.min(1, Math.max(0, this.time - 300) / 600));
    const p = {
      ...original,
      sprite: id,
      hp: Math.round(original.hp * factor),
      atk: Math.round(original.atk * this.stage.mult * (boss ? 1.8 : 1)),
      cost: original.cost,
      level: 1,
      speed: original.speed * (boss ? 0.7 : 0.75),
      metal: this.stage.chapter === 3 && id === 74,
    };
    return this.createUnit(p, true, boss);
  }
  hit(u, damage, source = {}, critical = false) {
    if (u.hp <= 0) return;
    let dealt = damage;
    if (u.metal && !critical) dealt = 1;
    if (u.ability === "resist" && u.targets.includes(source.type))
      dealt *= 0.25;
    if (u.ability === "strong" && u.targets.includes(source.type)) dealt *= 0.5;
    u.hp = Math.max(0, u.hp - dealt);
    u.hitFlash = 0.14;
    this.effects.push({
      x: u.x,
      life: 0.65,
      text: Math.round(dealt).toString(),
      color: critical ? "#ffdf54" : u.enemy ? "#ffffff" : "#ffb0a1",
      kind: "damage",
    });
    if (u.hp <= 0) {
      if (u.enemy) {
        this.kills++;
        this.money = Math.min(
          this.capacity,
          this.money + Math.round(u.cost * 0.55 * (u.boss ? 3 : 1)),
        );
      }
      this.effects.push({ x: u.x, life: 0.7, kind: "faint" });
      return;
    }
    if (u.kbLeft > 0 && u.hp <= u.nextKB) {
      u.kbLeft = Math.max(0, Math.ceil((u.hp / u.maxHP) * u.kb) - 1);
      u.nextKB = (u.maxHP * u.kbLeft) / u.kb;
      this.knockback(u);
    }
  }
  knockback(u, distance = 52) {
    u.knock = 0.35;
    u.pushSpeed = distance / 0.35;
    u.windup = 0;
    u.attacking = false;
    u.wait = Math.max(u.wait, 0.25);
  }
  fireCannon() {
    if (this.paused || this.result || this.cannon < 1) return false;
    this.cannon = 0;
    this.cannonFlash = 0.6;
    const damage = 180 * (1 + this.save.upgrades.cannon * 0.15);
    for (const u of this.units.filter(
      (u) => u.enemy && u.hp > 0 && u.x > FIELD.ally - 1050,
    )) {
      this.hit(u, damage, { type: "normal" });
      if (u.hp > 0) this.knockback(u, 100);
    }
    return true;
  }
  inRange(u, v, extra = 0) {
    const d = (v.x - u.x) * (u.enemy ? 1 : -1);
    return (
      v.enemy !== u.enemy &&
      v.hp > 0 &&
      d >= -15 &&
      d >= (u.minRange || 0) - 15 &&
      d <= u.range + extra
    );
  }
  strike(u) {
    const opponents = this.units
      .filter((v) => this.inRange(u, v))
      .sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x));
    const victims = u.area ? opponents : opponents.slice(0, 1);
    const crit = u.ability === "critical" && this.rng() < u.chance;
    for (const v of victims) {
      let damage = u.atk * (crit ? 2 : 1);
      const targeted = u.targets?.includes(v.type);
      if (targeted && u.ability === "massive") damage *= 3;
      if (targeted && u.ability === "strong") damage *= 1.5;
      this.hit(v, damage, u, crit);
      if (v.hp > 0 && targeted && this.rng() < (u.chance || 1)) {
        if (u.ability === "freeze") v.stun = Math.max(v.stun, u.duration);
        if (u.ability === "slow") v.slow = Math.max(v.slow, u.duration);
        if (u.ability === "knock") this.knockback(v);
      }
    }
    if (u.ability === "wave")
      for (const v of this.units.filter(
        (v) => this.inRange(u, v, 120) && !victims.includes(v),
      ))
        this.hit(v, u.atk, u);
    const baseIndex = u.enemy ? 1 : 0,
      baseX = u.enemy ? FIELD.ally : FIELD.enemy;
    const dist = Math.abs(baseX - u.x);
    if (!opponents.length && dist <= u.range && dist >= (u.minRange || 0))
      this.bases[baseIndex] = Math.max(0, this.bases[baseIndex] - u.atk);
    u.attackFlash = 0.18;
    this.effects.push({
      x: u.x + (u.enemy ? 1 : -1) * Math.min(u.range, 75),
      life: 0.22,
      kind: "hit",
      color: u.color,
    });
  }
  update(dt) {
    if (this.paused || this.result || !Number.isFinite(dt) || dt <= 0) return;
    let remaining = Math.min(dt, 1);
    while (remaining > 1e-8 && !this.result) {
      const step = Math.min(remaining, 1 / 30);
      this.step(step);
      remaining -= step;
    }
  }
  step(dt) {
    this.time += dt;
    this.money = Math.min(this.capacity, this.money + this.income * dt);
    this.cannon = Math.min(1, this.cannon + dt / this.cannonTime);
    this.cannonFlash = Math.max(0, this.cannonFlash - dt);
    this.bossAlert = Math.max(0, this.bossAlert - dt);
    for (const id in this.cooldowns)
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    this.spawnTime -= dt;
    if (
      this.spawnTime <= 0 &&
      this.spawnIndex <
        14 + this.stage.chapter * 3 + Math.floor(this.stage.index * 0.6)
    ) {
      const p = this.stage.pool;
      this.spawnEnemy(p[this.spawnIndex++ % p.length]);
      this.spawnTime = this.stage.interval * (0.85 + this.rng() * 0.3);
    }
    if (
      this.stage.isBoss &&
      !this.bossSpawned &&
      (this.bases[0] <= this.baseMax[0] * 0.75 || this.time > 65)
    ) {
      this.bossSpawned = true;
      this.spawnEnemy(this.stage.boss, true);
      this.bossAlert = 3;
      for (const u of this.units.filter((u) => !u.enemy)) this.knockback(u, 90);
    }
    if (this.items.includes("sniper")) {
      this.sniper -= dt;
      if (this.sniper <= 0) {
        this.sniper = 12;
        const front = this.units
          .filter((u) => u.enemy && u.hp > 0)
          .sort((a, b) => b.x - a.x)[0];
        if (front) {
          this.hit(front, 40, { type: "normal" });
          this.knockback(front, 65);
        }
      }
    }
    for (const u of this.units) {
      if (u.hp <= 0) continue;
      u.attackFlash = Math.max(0, u.attackFlash - dt);
      u.hitFlash = Math.max(0, u.hitFlash - dt);
      u.wait = Math.max(0, u.wait - dt);
      u.slow = Math.max(0, u.slow - dt);
      if (u.knock > 0) {
        u.x = Math.min(
          FIELD.ally - 28,
          Math.max(
            FIELD.enemy + 28,
            u.x + (u.enemy ? -1 : 1) * u.pushSpeed * dt,
          ),
        );
        u.knock -= dt;
        continue;
      }
      if (u.stun > 0) {
        u.stun = Math.max(0, u.stun - dt);
        continue;
      }
      if (u.attacking) {
        u.windup -= dt;
        if (u.windup <= 0) {
          u.attacking = false;
          this.strike(u);
          u.wait = u.interval;
        }
        continue;
      }
      // Long-distance units stop when a target enters standing range, even inside their blind spot.
      const enemyAhead = this.units.some(
        (v) =>
          v.enemy !== u.enemy &&
          v.hp > 0 &&
          (v.x - u.x) * (u.enemy ? 1 : -1) >= -15 &&
          Math.abs(v.x - u.x) <= u.range,
      );
      const baseX = u.enemy ? FIELD.ally : FIELD.enemy;
      if (enemyAhead || Math.abs(baseX - u.x) <= u.range) {
        if (u.wait <= 0) {
          u.attacking = true;
          u.windup = Math.min(0.6, u.interval * 0.2);
        }
      } else u.x += (u.enemy ? 1 : -1) * u.speed * (u.slow > 0 ? 0.35 : 1) * dt;
    }
    this.units = this.units.filter((u) => u.hp > 0);
    this.effects = this.effects.filter((e) => (e.life -= dt) > 0);
    if (this.bases[1] <= 0) this.result = "defeat";
    else if (this.bases[0] <= 0) this.result = "victory";
  }
}
