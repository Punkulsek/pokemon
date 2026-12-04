import { spriteId, formName } from "./data.js";
export const spriteURL = (id) =>
  new URL(`../assets/sprites/${id}.png`, import.meta.url).href;
export const animatedURL = (id) =>
  new URL(`../assets/animated/${id}.gif`, import.meta.url).href;
export function imageTag(p, level = 1, cls = "") {
  return `<img class="pixel ${cls}" src="${spriteURL(spriteId(p, level))}" alt="${formName(p, level)}" draggable="false">`;
}
export function setupFallbacks(container) {
  for (const im of container.querySelectorAll("img"))
    im.onerror = () => {
      im.onerror = null;
      im.src = new URL("../assets/placeholder.svg", import.meta.url).href;
    };
}
export function renderSprites(layer, b) {
  const live = new Set(b.units.map((u) => String(u.uid)));
  for (const el of [...layer.children])
    if (!live.has(el.dataset.uid)) el.remove();
  for (const u of b.units) {
    let el = layer.querySelector(`[data-uid="${u.uid}"]`);
    if (!el) {
      el = document.createElement("div");
      el.dataset.uid = u.uid;
      el.className = "battle-unit";
      const im = new Image();
      im.src = animatedURL(u.sprite);
      im.onerror = () => {
        im.onerror = null;
        im.src = spriteURL(u.sprite);
      };
      im.alt = u.name;
      el.append(im);
      const hp = document.createElement("i");
      hp.innerHTML = "<b></b>";
      el.append(hp);
      layer.append(el);
    }
    const big = u.boss ? 1.8 : ["탱커", "원거리"].includes(u.role) ? 1.22 : 1;
    el.style.left = `${u.x / 14}%`;
    el.style.bottom = `${18 + (u.uid % 4) * 1.05}%`;
    el.style.setProperty("--scale", big);
    el.style.setProperty("--direction", u.enemy ? -1 : 1);
    el.style.setProperty(
      "--hop",
      u.attacking || u.wait > 0.1 || b.paused
        ? "0px"
        : Math.sin(b.time * 9 + u.uid) * 3 + "px",
    );
    el.classList.toggle("striking", u.attackFlash > 0);
    el.classList.toggle("hurt", u.hitFlash > 0);
    el.classList.toggle("frozen", u.stun > 0);
    el.classList.toggle("slowed", u.slow > 0);
    el.classList.toggle("enemy", u.enemy);
    el.classList.toggle("boss-unit", u.boss);
    el.querySelector("b").style.width = `${(100 * u.hp) / u.maxHP}%`;
  }
}
