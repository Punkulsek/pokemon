import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { roster, stages, spriteId, byId, formName } from "../src/data.js";
import {
  newSave,
  validateSave,
  readSave,
  levelCost,
  levelUp,
  stats,
  upgrade,
  upgradeCost,
  equip,
  bonuses,
  recoverEnergy,
  beginStage,
  reward,
  recruit,
  claim,
} from "../src/state.js";
import { Battle } from "../src/battle.js";
test("every playable form and boss has a cached PNG and animated GIF", async () => {
  const ids = new Set([
    ...roster.flatMap((p) => p.forms),
    ...stages.map((s) => s.boss),
  ]);
  for (const id of ids) {
    const png = await readFile(
      new URL(`../assets/sprites/${id}.png`, import.meta.url),
    );
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const gif = await readFile(
      new URL(`../assets/animated/${id}.gif`, import.meta.url),
    );
    assert.equal(gif.subarray(0, 3).toString(), "GIF");
  }
  assert.equal(ids.size, 54);
});
test("save import sanitizes numbers, invalid species, duplicate slots and unknown stages", () => {
  const raw = newSave();
  raw.xp = -5;
  raw.energy = 999;
  raw.levels[25] = Infinity;
  raw.levels[999] = 100;
  raw.deck = [25, 25, 999, 7];
  raw.cleared = [1, 1, -1, 49, "3"];
  const s = validateSave(raw);
  assert.equal(s.xp, 0);
  assert.equal(s.energy, 100);
  assert.equal(s.levels[25], 1);
  assert.equal(s.levels[999], undefined);
  assert.deepEqual(s.deck.slice(0, 2), [25, 7]);
  assert.equal(s.deck.length, 10);
  assert.deepEqual(s.cleared, [1]);
  assert.throws(() => validateSave({}));
});
test("corrupt save safely falls back, valid save round trips", () => {
  const s = newSave();
  s.levels[25] = 10;
  s.xp = 897;
  assert.deepEqual(readSave({ getItem: () => JSON.stringify(s) }), s);
  assert.equal(readSave({ getItem: () => "{corrupt" }).xp, 4500);
});
test("level-up deducts exact XP, increases stats, evolves at 10 and 20 and caps at 30", () => {
  const s = newSave(),
    before = stats(s, byId(1)).atk,
    cost = levelCost(s, 1),
    xp = s.xp;
  assert.equal(levelUp(s, 1), true);
  assert.equal(s.xp, xp - cost);
  assert.ok(stats(s, byId(1)).atk > before);
  assert.equal(spriteId(byId(1), 9), 1);
  assert.equal(spriteId(byId(1), 10), 2);
  assert.equal(spriteId(byId(1), 20), 3);
  assert.equal(formName(byId(1), 20), "이상해꽃");
  s.levels[1] = 30;
  s.xp = 1e6;
  assert.equal(levelUp(s, 1), false);
  s.xp = 0;
  assert.equal(levelUp(s, 7), false);
  assert.equal(levelUp(s, 150), false);
});
test("permanent research charges XP and caps at 20", () => {
  const s = newSave(),
    cost = upgradeCost(s, "income"),
    xp = s.xp;
  assert.equal(upgrade(s, "income"), true);
  assert.equal(s.xp, xp - cost);
  assert.equal(s.upgrades.income, 1);
  s.upgrades.income = 20;
  assert.equal(upgrade(s, "income"), false);
  assert.equal(upgrade(s, "bogus"), false);
});
test("deck swaps existing Pokémon and never creates duplicate species", () => {
  const s = newSave(),
    old = s.deck[0];
  assert.equal(equip(s, 0, 25), true);
  assert.equal(s.deck[0], 25);
  assert.ok(s.deck.includes(old));
  assert.equal(new Set(s.deck).size, 10);
  assert.equal(equip(s, 0, 150), false);
  assert.equal(equip(s, 10, 25), false);
});
test("energy regeneration preserves remainder, caps at 100 and rejects future clock gains", () => {
  const s = newSave();
  s.energy = 50;
  s.energyAt = 1000;
  recoverEnergy(s, 126000);
  assert.equal(s.energy, 52);
  assert.equal(s.energyAt, 121000);
  recoverEnergy(s, 1000);
  assert.equal(s.energy, 52);
  recoverEnergy(s, 100000000);
  assert.equal(s.energy, 100);
});
test("stage and item costs are atomic; locked/empty/insufficient entries fail", () => {
  const s = newSave();
  assert.equal(beginStage(s, 2, ["rich"]), false);
  assert.equal(s.items.rich, 2);
  assert.equal(s.energy, 100);
  assert.equal(beginStage(s, 1, ["rich", "radar"]), true);
  assert.equal(s.energy, 95);
  assert.equal(s.items.rich, 1);
  assert.equal(s.items.radar, 1);
  s.energy = 0;
  s.energyAt = Date.now();
  assert.equal(beginStage(s, 1), false);
  s.energy = 100;
  s.deck.fill(null);
  assert.equal(beginStage(s, 1), false);
});
test("first-clear reward is idempotent, repeat clears only give repeat XP and treasure", () => {
  const s = newSave(),
    xp = s.xp,
    gems = s.gems,
    b = new Battle(s, stages[0]);
  b.result = "victory";
  const r = reward(s, b, () => 0.5);
  assert.equal(r.xp, 700);
  assert.equal(s.xp, xp + 700);
  assert.equal(s.gems, gems + 20);
  assert.equal(s.treasures[1], 3);
  assert.equal(reward(s, b), null);
  assert.equal(s.wins, 1);
  const again = new Battle(s, stages[0]);
  again.result = "victory";
  assert.equal(reward(s, again).gems, 0);
  assert.equal(s.xp, xp + 1050);
  assert.equal(s.cleared.length, 1);
});
test("loss gives no reward; milestone clear unlocks its Pokémon and boss ticket", () => {
  const s = newSave(),
    b = new Battle(s, stages[1]);
  b.result = "defeat";
  assert.equal(reward(s, b), null);
  b.result = "victory";
  assert.deepEqual(reward(s, b).unlocked, [10]);
  assert.equal(s.levels[10], 1);
  const boss = new Battle(s, stages[3]);
  boss.result = "victory";
  const tickets = s.tickets;
  reward(s, boss);
  assert.equal(s.tickets, tickets + 1);
});
test("treasures require the entire set, scale by quality, stack chapters, never downgrade", () => {
  const s = newSave();
  s.treasures = { 1: 3, 2: 3, 3: 3 };
  assert.equal(bonuses(s).income, 1);
  s.treasures[4] = 3;
  assert.equal(bonuses(s).income, 1.3);
  for (const id of [17, 18, 19, 20]) s.treasures[id] = 1;
  assert.ok(Math.abs(bonuses(s).income - 1.4) < 1e-9);
  const b = new Battle(s, stages[3], ["radar"]);
  b.result = "victory";
  reward(s, b);
  assert.equal(s.treasures[4], 3);
});
test("recruitment uses tickets first, handles new/duplicate units and refuses insufficient funds", () => {
  const s = newSave(),
    g = s.gems;
  const r = recruit(s, () => 0);
  assert.equal(r.id, 147);
  assert.equal(r.duplicate, false);
  assert.equal(s.gems, g);
  assert.equal(s.tickets, 2);
  const xp = s.xp;
  assert.equal(recruit(s, () => 0).duplicate, true);
  assert.equal(s.xp, xp + 4000);
  s.tickets = 0;
  s.gems = 149;
  assert.equal(recruit(s), null);
  assert.equal(s.gems, 149);
});
test("mission reward can be claimed only once after requirement is met", () => {
  const s = newSave();
  assert.equal(claim(s, "first"), false);
  s.wins = 1;
  const g = s.gems;
  assert.equal(claim(s, "first"), true);
  assert.equal(s.gems, g + 50);
  assert.equal(claim(s, "first"), false);
});
