import test from "node:test";
import assert from "node:assert/strict";
import { Battle, FIELD } from "../src/battle.js";
import { newSave, stats, reward } from "../src/state.js";
import { stages, byId, roster } from "../src/data.js";
const quiet = () => {
  const b = new Battle();
  b.spawnTime = 1e8;
  return b;
};
const tick = (b, n) => {
  for (let i = 0; i < n; i++) b.update(0.1);
};
test("money, recharge and duplicate deployment use real costs", () => {
  const b = quiet();
  assert.equal(b.summon(19), false);
  b.money = 500;
  assert.equal(b.summon(19), true);
  assert.equal(b.money, 425);
  assert.equal(b.summon(19), false);
  tick(b, 22);
  assert.equal(b.summon(19), true);
  assert.equal(b.units.length, 2);
  assert.equal(b.summon(150), false);
});
test("pause freezes time, money, cooldown, attacks and input", () => {
  const b = quiet();
  b.money = 500;
  b.summon(7);
  const snapshot = JSON.stringify([b.time, b.money, b.cooldowns, b.units]);
  b.paused = true;
  tick(b, 50);
  assert.equal(
    JSON.stringify([b.time, b.money, b.cooldowns, b.units]),
    snapshot,
  );
  assert.equal(b.summon(19), false);
  assert.equal(b.upgradeWorker(), false);
  b.cannon = 1;
  assert.equal(b.fireCannon(), false);
});
test("worker reaches level 8, increases production and respects wallet cap", () => {
  const b = quiet(),
    income = b.income,
    cap = b.capacity;
  b.money = 1e6;
  for (let i = 0; i < 7; i++) assert.equal(b.upgradeWorker(), true);
  assert.equal(b.worker, 8);
  assert.equal(b.upgradeWorker(), false);
  assert.ok(b.income > income);
  assert.ok(b.capacity > cap);
  b.update(0.1);
  assert.equal(b.money, b.capacity);
});
test("deployment cap blocks the 51st ally but permits enemy units", () => {
  const b = quiet();
  for (let i = 0; i < FIELD.cap; i++) b.createUnit(stats(b.save, byId(19)));
  b.money = 500;
  assert.equal(b.summon(7), false);
  assert.ok(b.spawnEnemy(19));
  assert.equal(b.count, 50);
});
test("single attack hits nearest living opponent, not a dead or distant one", () => {
  const b = quiet(),
    u = b.createUnit({ ...byId(19), atk: 50 });
  u.x = 600;
  const dead = b.createUnit({ ...byId(19), hp: 0 }, true);
  dead.x = 590;
  const first = b.createUnit({ ...byId(7), hp: 1000 }, true);
  first.x = 580;
  const second = b.createUnit({ ...byId(7), hp: 1000 }, true);
  second.x = 565;
  b.strike(u);
  assert.equal(first.hp, 950);
  assert.equal(second.hp, 1000);
  assert.equal(dead.hp, 0);
});
test("area attack hits each eligible opponent once and ignores out-of-range enemies", () => {
  const b = quiet(),
    u = b.createUnit({ ...byId(1), atk: 50 });
  u.x = 600;
  const a = b.createUnit({ ...byId(7), hp: 1000 }, true);
  a.x = 500;
  const z = b.createUnit({ ...byId(7), hp: 1000 }, true);
  z.x = 450;
  const far = b.createUnit({ ...byId(7), hp: 1000 }, true);
  far.x = 400;
  b.strike(u);
  assert.equal(a.hp, 950);
  assert.equal(z.hp, 950);
  assert.equal(far.hp, 1000);
});
test("long-range blind spot cannot damage a close enemy", () => {
  const b = quiet(),
    u = b.createUnit(byId(63));
  u.x = 600;
  const v = b.createUnit({ ...byId(7), hp: 1000 }, true);
  v.x = 550;
  b.strike(u);
  assert.equal(v.hp, 1000);
  v.x = 400;
  b.strike(u);
  assert.equal(v.hp, 460);
});
test("HP threshold knockback cancels attack and cannot repeat at the same threshold", () => {
  const b = quiet(),
    u = b.createUnit({ ...byId(25), hp: 300, kb: 3 });
  u.attacking = true;
  u.windup = 0.3;
  b.hit(u, 110);
  assert.ok(u.knock > 0);
  assert.equal(u.attacking, false);
  assert.equal(u.kbLeft, 1);
  u.knock = 0;
  b.hit(u, 10);
  assert.equal(u.knock, 0);
  b.hit(u, 90);
  assert.ok(u.knock > 0);
  assert.equal(u.kbLeft, 0);
});
test("freeze applies only to specified attributes", () => {
  const b = quiet();
  b.rng = () => 0;
  const u = b.createUnit(byId(25));
  u.x = 600;
  const water = b.createUnit({ ...byId(7), hp: 2000 }, true);
  water.x = 500;
  const normal = b.createUnit({ ...byId(19), hp: 2000 }, true);
  normal.x = 550;
  b.strike(u);
  assert.equal(water.stun, 1.2);
  assert.equal(normal.stun, 0);
});
test("metal resists ordinary damage and takes critical damage", () => {
  const b = quiet(),
    v = b.createUnit({ ...byId(74), hp: 1000, metal: true }, true);
  b.hit(v, 300);
  assert.equal(v.hp, 999);
  b.hit(v, 300, {}, true);
  assert.equal(v.hp, 699);
});
test("cannon needs a charge and damages and knocks back only enemies in range", () => {
  const b = quiet();
  assert.equal(b.fireCannon(), false);
  const near = b.spawnEnemy(19);
  near.x = 800;
  near.hp = near.maxHP = 1000;
  const far = b.spawnEnemy(19);
  far.x = 150;
  const farHp = far.hp;
  const ally = b.createUnit(byId(7));
  const allyHp = ally.hp;
  b.cannon = 1;
  assert.equal(b.fireCannon(), true);
  assert.equal(near.hp, 820);
  assert.ok(near.knock > 0);
  assert.equal(far.hp, farHp);
  assert.equal(ally.hp, allyHp);
  assert.equal(b.cannon, 0);
});
test("boss trigger fires once and pushes allied front back", () => {
  const b = new Battle(newSave(), stages[3], [], () => 0.5);
  b.spawnTime = 1e8;
  b.money = 200;
  b.summon(19);
  b.bases[0] = b.baseMax[0] * 0.7;
  b.update(0.1);
  assert.equal(b.units.filter((u) => u.boss).length, 1);
  assert.ok(b.units.find((u) => !u.enemy).knock > 0);
  tick(b, 20);
  assert.equal(b.units.filter((u) => u.boss).length, 1);
});
test("new battle resets worker, money, cannon and per-unit cooldowns", () => {
  const s = newSave(),
    b = new Battle(s);
  b.money = 500;
  b.summon(19);
  b.upgradeWorker();
  b.cannon = 1;
  const next = new Battle(s);
  assert.equal(next.worker, 1);
  assert.equal(next.money, 0);
  assert.equal(next.cannon, 0);
  assert.deepEqual(next.cooldowns, {});
  assert.equal(new Battle(s, stages[0], ["rich"]).worker, 8);
});
test("idle strategy loses; an active starter strategy wins and stops after result", () => {
  const idle = new Battle();
  for (let i = 0; i < 10000 && !idle.result; i++) idle.update(0.1);
  assert.equal(idle.result, "defeat");
  const b = new Battle();
  for (let i = 0; i < 6000 && !b.result; i++) {
    for (const id of b.deck) b.summon(id);
    b.fireCannon();
    b.update(0.1);
  }
  assert.equal(b.result, "victory");
  assert.ok(b.kills > 0);
  assert.equal(b.bases[0], 0);
  const t = b.time;
  b.update(0.5);
  assert.equal(b.time, t);
  assert.equal(b.summon(19), false);
});
test("all chapter finales can be won with previously unlocked Pokémon, no capsules required", () => {
  for (const n of [16, 32, 48]) {
    const s = newSave();
    for (const p of roster)
      if (p.unlock < n || !p.unlock) s.levels[p.id] = n === 16 ? 20 : 30;
    for (const k in s.upgrades) s.upgrades[k] = n === 16 ? 10 : 20;
    for (let i = 1; i < n; i++) s.treasures[i] = 3;
    const heavy =
      n === 16 ? [92, 66, 58] : n === 32 ? [63, 131, 95] : [147, 143, 63, 131];
    s.deck = [19, 7, 74, 25, ...heavy];
    const b = new Battle(s, stages[n - 1], [], () => 0.5);
    let wall = 0,
      choice = 0;
    for (let k = 0; k < 12000 && !b.result; k++) {
      if (b.worker < 8) b.upgradeWorker();
      if (b.time > wall) {
        b.summon(7);
        b.summon(19);
        wall = b.time + 3;
      }
      const id = heavy[choice % heavy.length];
      if (!(b.cooldowns[id] > 0)) {
        if (b.summon(id)) choice++;
      } else choice++;
      b.fireCannon();
      b.update(0.1);
    }
    assert.equal(b.result, "victory", `stage ${n}`);
    assert.equal(b.bossSpawned, true);
  }
});
