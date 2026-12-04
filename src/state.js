import {
  roster,
  byId,
  starter,
  stages,
  treasureSets,
  upgrades,
  items,
} from "./data.js";
export const SAVE_KEY = "pokemon-frontier-v2";
export const newSave = () => ({
  version: 2,
  xp: 4500,
  gems: 300,
  tickets: 3,
  levels: Object.fromEntries(starter.map((id) => [id, 1])),
  deck: [...starter],
  upgrades: Object.fromEntries(upgrades.map((u) => [u.id, 0])),
  cleared: [],
  treasures: {},
  energy: 100,
  energyAt: Date.now(),
  items: { rich: 2, radar: 2, sniper: 2 },
  wins: 0,
  claimed: [],
  sound: true,
});
const int = (x, f = 0, max = 1e9) =>
  Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : f;
export function validateSave(raw) {
  if (!raw || raw.version !== 2 || !raw.levels || !Array.isArray(raw.deck))
    throw Error("지원하지 않는 저장 파일입니다.");
  const s = newSave();
  for (const k of ["xp", "gems", "tickets", "wins"]) s[k] = int(raw[k]);
  for (const p of roster)
    if (raw.levels[p.id])
      s.levels[p.id] = Math.max(1, int(raw.levels[p.id], 1, 30));
  s.deck = [
    ...new Set(raw.deck.filter((id) => byId(id) && s.levels[id])),
  ].slice(0, 10);
  while (s.deck.length < 10) s.deck.push(null);
  for (const u of upgrades) s.upgrades[u.id] = int(raw.upgrades?.[u.id], 0, 20);
  s.cleared = [
    ...new Set(
      (Array.isArray(raw.cleared) ? raw.cleared : []).filter(
        (id) => Number.isInteger(id) && id > 0 && id <= 48,
      ),
    ),
  ].sort((a, b) => a - b);
  for (const st of stages)
    if (raw.treasures?.[st.id])
      s.treasures[st.id] = int(raw.treasures[st.id], 0, 3);
  for (const it of items) s.items[it.id] = int(raw.items?.[it.id], 0, 9999);
  s.energy = int(raw.energy, 100, 100);
  s.energyAt = Number.isFinite(raw.energyAt)
    ? Math.min(Date.now(), raw.energyAt)
    : Date.now();
  s.claimed = (Array.isArray(raw.claimed) ? raw.claimed : []).filter((x) =>
    ["first", "ten", "collector", "graduate"].includes(x),
  );
  s.sound = raw.sound !== false;
  return s;
}
export function readSave(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return raw ? validateSave(JSON.parse(raw)) : newSave();
  } catch {
    return newSave();
  }
}
export function recoverEnergy(s, now = Date.now()) {
  const steps = Math.floor(Math.max(0, now - s.energyAt) / 60000);
  if (s.energy >= 100) {
    s.energyAt = now;
    return;
  }
  if (steps > 0) {
    s.energy = Math.min(100, s.energy + steps);
    s.energyAt += steps * 60000;
  }
}
export const available = (s, id) =>
  id === 1 || s.cleared.includes(id - 1) || s.cleared.includes(id);
export const rank = (s) => Object.values(s.levels).reduce((a, b) => a + b, 0);
export function bonuses(s) {
  const b = { income: 1, hp: 1, atk: 1, xp: 1 };
  for (let c = 0; c < 3; c++)
    for (const set of treasureSets) {
      const q = set.indices.map((i) => s.treasures[i + c * 16] || 0);
      if (q.every(Boolean))
        b[set.effect] += (set.value * q.reduce((a, v) => a + v, 0)) / 12;
    }
  return b;
}
export function stats(s, p) {
  const lv = s.levels[p.id] || 1,
    f = 1 + (lv - 1) * 0.11,
    b = bonuses(s);
  return {
    ...p,
    hp: Math.round(p.hp * f * b.hp),
    atk: Math.round(p.atk * f * b.atk),
    cooldown: Math.max(1, p.cooldown * (1 - s.upgrades.research * 0.03)),
    level: lv,
  };
}
export const levelCost = (s, id) =>
  Math.floor(100 * (1 + byId(id).rarity * 0.55) * (s.levels[id] || 1) ** 1.35);
export function levelUp(s, id) {
  if (!s.levels[id] || s.levels[id] >= 30) return false;
  const cost = levelCost(s, id);
  if (s.xp < cost) return false;
  s.xp -= cost;
  s.levels[id]++;
  return true;
}
export const upgradeCost = (s, id) =>
  Math.floor(350 * (s.upgrades[id] + 1) ** 1.55);
export function upgrade(s, id) {
  if (!upgrades.some((u) => u.id === id) || s.upgrades[id] >= 20) return false;
  const cost = upgradeCost(s, id);
  if (s.xp < cost) return false;
  s.xp -= cost;
  s.upgrades[id]++;
  return true;
}
export function equip(s, slot, id) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 9 || !s.levels[id])
    return false;
  const old = s.deck.indexOf(id);
  if (old >= 0) [s.deck[old], s.deck[slot]] = [s.deck[slot], s.deck[old]];
  else s.deck[slot] = id;
  return true;
}
export function beginStage(s, id, selected = []) {
  recoverEnergy(s);
  const st = stages[id - 1];
  if (!st || !available(s, id) || s.energy < st.energy || !s.deck.some(Boolean))
    return false;
  const used = [...new Set(selected)];
  if (used.some((k) => !items.some((i) => i.id === k) || !s.items[k]))
    return false;
  s.energy -= st.energy;
  if (s.energy === 100 - st.energy) s.energyAt = Date.now();
  for (const k of used) s.items[k]--;
  return true;
}
export function reward(s, b, rng = Math.random) {
  if (b.result !== "victory" || b.rewarded) return null;
  b.rewarded = true;
  const st = b.stage,
    first = !s.cleared.includes(st.id);
  const xp = Math.round(st.xp * bonuses(s).xp * (first ? 2 : 1));
  s.xp += xp;
  s.wins++;
  if (first) {
    s.cleared.push(st.id);
    s.cleared.sort((a, b) => a - b);
    s.gems += st.gems;
    if (st.isBoss) s.tickets++;
  }
  let quality = 0;
  if (b.items.includes("radar") || st.id === 1) quality = 3;
  else if (rng() < 0.6) quality = 1 + Math.floor(rng() * 3);
  quality = Math.min(3, quality);
  if (quality) s.treasures[st.id] = Math.max(s.treasures[st.id] || 0, quality);
  const unlocked = [];
  for (const p of roster)
    if (first && p.unlock === st.id && !s.levels[p.id]) {
      s.levels[p.id] = 1;
      unlocked.push(p.id);
    }
  return {
    xp,
    gems: first ? st.gems : 0,
    ticket: first && st.isBoss ? 1 : 0,
    quality,
    first,
    unlocked,
  };
}
export function recruit(s, rng = Math.random) {
  if (s.tickets <= 0 && s.gems < 150) return null;
  if (s.tickets > 0) s.tickets--;
  else s.gems -= 150;
  const roll = rng(),
    r = roll < 0.05 ? 3 : roll < 0.3 ? 2 : 1;
  const pool = roster.filter((p) => p.rarity === r),
    p = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  const duplicate = !!s.levels[p.id];
  if (duplicate) s.xp += r === 3 ? 4000 : r === 2 ? 1600 : 700;
  else s.levels[p.id] = 1;
  return {
    id: p.id,
    duplicate,
    xp: duplicate ? (r === 3 ? 4000 : r === 2 ? 1600 : 700) : 0,
  };
}
export const missions = [
  {
    id: "first",
    name: "첫 번째 발걸음",
    desc: "전투 1회 승리",
    target: 1,
    value: (s) => s.wins,
    gems: 50,
  },
  {
    id: "ten",
    name: "전선의 지휘관",
    desc: "전투 10회 승리",
    target: 10,
    value: (s) => s.wins,
    gems: 150,
  },
  {
    id: "collector",
    name: "새로운 동료들",
    desc: "포켓몬 15종 보유",
    target: 15,
    value: (s) => Object.keys(s.levels).length,
    gems: 150,
  },
  {
    id: "graduate",
    name: "관동 챔피언",
    desc: "관동 원정 16스테이지 클리어",
    target: 16,
    value: (s) => s.cleared.filter((i) => i <= 16).length,
    gems: 300,
  },
];
export function claim(s, id) {
  const m = missions.find((m) => m.id === id);
  if (!m || s.claimed.includes(id) || m.value(s) < m.target) return false;
  s.claimed.push(id);
  s.gems += m.gems;
  return true;
}
