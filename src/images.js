import { byId } from "./data.js";
const root =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
const local = (p) => new URL(`../assets/${p}`, import.meta.url).href;
const resolved = new Map(),
  pending = new Map();
export const artwork = (id, { shiny = false } = {}) =>
  byId(id)?.api?.sprites?.other?.["official-artwork"]?.[
    shiny ? "front_shiny" : "front_default"
  ] || `${root}other/official-artwork/${shiny ? "shiny/" : ""}${id}.png`;
export const sprite = (id, { shiny = false, animated = true } = {}) =>
  byId(id)?.api?.sprites?.other?.showdown?.[
    shiny ? "front_shiny" : "front_default"
  ] && animated
    ? byId(id).api.sprites.other.showdown[
        shiny ? "front_shiny" : "front_default"
      ]
    : `${root}${animated ? "other/showdown/" : ""}${shiny ? "shiny/" : ""}${id}.${animated ? "gif" : "png"}`;
const placeholder = local("placeholder.svg");
function candidates(id, kind, shiny) {
  return [
    ...new Set(
      kind === "art"
        ? [
            artwork(id, { shiny }),
            ...(!shiny ? [local(`${id}.png`)] : []),
            sprite(id, { animated: false, shiny }),
            placeholder,
          ]
        : [
            sprite(id, { shiny }),
            sprite(id, { animated: false, shiny }),
            ...(!shiny
              ? [local(`battle/${id}.gif`), local(`battle/${id}.png`)]
              : []),
            placeholder,
          ],
    ),
  ];
}
function resolve(id, kind, shiny = false) {
  const key = `${id}-${kind}-${shiny}`;
  if (resolved.has(key)) return Promise.resolve(resolved.get(key));
  if (pending.has(key)) return pending.get(key);
  const work = (async () => {
    for (const url of candidates(id, kind, shiny)) {
      const ok = await new Promise((done) => {
        const im = new Image();
        const timeout = setTimeout(() => done(false), 6000);
        im.onload = () => {
          clearTimeout(timeout);
          done(true);
        };
        im.onerror = () => {
          clearTimeout(timeout);
          done(false);
        };
        im.src = url;
      });
      if (ok) {
        resolved.set(key, url);
        return url;
      }
    }
    return placeholder;
  })();
  pending.set(key, work);
  return work;
}
export function setupFallbacks(container) {
  container.querySelectorAll("img[data-pokemon]").forEach((im) => {
    resolve(+im.dataset.pokemon, "art").then((url) => {
      im.src = url;
      im.dataset.source = url.startsWith(root) ? "remote" : "cache";
    });
  });
}
export function imageTag(p, cls = "") {
  return `<img class="${cls}" data-pokemon="${p.id}" src="${placeholder}" alt="${p.name}">`;
}
export function renderSprites(layer, battle) {
  const live = new Set(battle.units.map((u) => String(u.uid)));
  for (const el of [...layer.children])
    if (!live.has(el.dataset.uid)) el.remove();
  for (const u of battle.units) {
    let el = layer.querySelector(`[data-uid="${u.uid}"]`);
    if (!el) {
      el = document.createElement("div");
      el.dataset.uid = u.uid;
      el.className = "battle-unit";
      const im = new Image();
      im.alt = u.name;
      im.src = placeholder;
      el.append(im);
      layer.append(el);
      resolve(u.id, "battle", !!u.shiny).then((url) => {
        im.src = url;
        im.dataset.source = url.startsWith(root) ? "remote" : "cache";
      });
    }
    el.style.left = `${u.x / 12}%`;
    el.style.top = `${(350 + (u.uid % 3) * 13 + 20) / 4.8}%`;
    el.style.setProperty("--direction", u.enemy ? 1 : -1);
    el.classList.toggle("striking", u.attack > 0.8 && !battle.paused);
    el.classList.toggle("paused", battle.paused);
  }
}
