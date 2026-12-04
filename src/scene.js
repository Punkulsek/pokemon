// Original vector environment, rendered independently from PokeAPI Pokémon sprites.
const poly = (c, points, color) => {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const ellipse = (c, x, y, rx, ry, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
};
export function tree(c, x, y, s = 1, dark = false) {
  c.fillStyle = dark ? "#3d554c" : "#6e6951";
  c.fillRect(x - 7 * s, y - 15 * s, 14 * s, 72 * s);
  ellipse(c, x, y - 30 * s, 36 * s, 38 * s, dark ? "#37685d" : "#73aa78");
  ellipse(
    c,
    x - 22 * s,
    y - 12 * s,
    30 * s,
    28 * s,
    dark ? "#3c7563" : "#81b885",
  );
  ellipse(
    c,
    x + 22 * s,
    y - 10 * s,
    32 * s,
    29 * s,
    dark ? "#438271" : "#68a574",
  );
  ellipse(c, x, y + 4 * s, 37 * s, 24 * s, dark ? "#3b7b66" : "#78b17b");
}
export function drawLandscape(c, w, h, theme = "forest", time = 0) {
  const dusk = theme === "dusk",
    rock = theme === "rock";
  c.clearRect(0, 0, w, h);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, dusk ? "#bfc1db" : "#b9dfe3");
  g.addColorStop(0.7, dusk ? "#f1d6c1" : "#eef1d5");
  g.addColorStop(1, "#c9dba9");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  ellipse(c, w * 0.75, h * 0.22, h * 0.075, h * 0.075, "#fff7d6");
  for (let i = 0; i < 5; i++) {
    let x = ((i * 330 + time * 3) % (w + 300)) - 100;
    ellipse(c, x, h * 0.18 + (i % 2) * 24, 75, 12, "#ffffff55");
    ellipse(c, x + 35, h * 0.18 + (i % 2) * 24 - 10, 44, 20, "#ffffff55");
  }
  poly(
    c,
    [
      [0, h * 0.57],
      [0, h * 0.45],
      [w * 0.16, h * 0.21],
      [w * 0.29, h * 0.45],
      [w * 0.42, h * 0.27],
      [w * 0.63, h * 0.5],
      [w * 0.81, h * 0.23],
      [w, h * 0.46],
      [w, h * 0.7],
    ],
    dusk ? "#929cae" : "#93b8a8",
  );
  poly(
    c,
    [
      [0, h * 0.6],
      [0, h * 0.5],
      [w * 0.1, h * 0.42],
      [w * 0.22, h * 0.56],
      [w * 0.4, h * 0.36],
      [w * 0.56, h * 0.55],
      [w * 0.72, h * 0.38],
      [w * 0.88, h * 0.55],
      [w, h * 0.44],
      [w, h * 0.8],
    ],
    dusk ? "#7e9e92" : "#8bb697",
  );
  for (let i = 0; i < 30; i++)
    tree(c, (i * w) / 28, h * 0.57, 0.6 + (i % 3) * 0.2, true);
  c.fillStyle = rock ? "#c8be95" : "#a5c889";
  c.fillRect(0, h * 0.62, w, h * 0.38);
  for (let i = 0; i < 18; i++) {
    const x = (i * 137 + 17) % w,
      y = h * 0.65 + (i % 3) * 8;
    ellipse(c, x, y, 50, 16, rock ? "#c0b48c" : "#99be7e");
  }
  poly(
    c,
    [
      [0, h * 0.81],
      [w, h * 0.77],
      [w, h * 0.94],
      [0, h * 0.98],
    ],
    "#d8cda5",
  );
  poly(
    c,
    [
      [0, h * 0.81],
      [w, h * 0.77],
      [w, h * 0.795],
      [0, h * 0.835],
    ],
    "#e8dfb9",
  );
  for (let i = 0; i < 40; i++) {
    let x = (i * 117 + 23) % w,
      y = h * (0.82 + (i % 5) * 0.023);
    ellipse(c, x, y, 2 + (i % 3), 1, "#b8ad88");
  }
  for (let i = 0; i < 22; i++) {
    const x = (i * 161 + 33) % w,
      y = h * (0.97 + (i % 2) * 0.02);
    c.strokeStyle = "#749a68";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 4, y - 6);
    c.lineTo(x, y);
    c.lineTo(x + 3, y - 7);
    c.stroke();
  }
}
function base(c, x, y, enemy, hp, max) {
  const color = enemy ? "#667f70" : "#e87868";
  ellipse(c, x, y + 8, 74, 16, "#48654c33");
  c.fillStyle = "#748177";
  c.fillRect(x - 59, y - 92, 118, 96);
  c.fillStyle = "#f5eed8";
  c.fillRect(x - 55, y - 97, 110, 97);
  c.fillStyle = "#d7d6bf";
  c.fillRect(x + 25, y - 97, 30, 97);
  poly(
    c,
    [
      [x - 70, y - 97],
      [x - 49, y - 139],
      [x + 45, y - 139],
      [x + 70, y - 97],
    ],
    color,
  );
  c.fillStyle = enemy ? "#375948" : "#ba5e51";
  c.fillRect(x - 70, y - 97, 140, 8);
  c.fillStyle = "#405c58";
  c.fillRect(x - 18, y - 51, 36, 51);
  c.fillStyle = "#8cb6ae";
  c.fillRect(x - 44, y - 71, 18, 24);
  c.fillRect(x + 27, y - 71, 18, 24);
  ellipse(c, x, y - 103, 18, 18, "#fcf7e6");
  c.strokeStyle = "#435853";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y - 103, 11, 0, Math.PI * 2);
  c.moveTo(x - 11, y - 103);
  c.lineTo(x + 11, y - 103);
  c.stroke();
  ellipse(c, x, y - 103, 4, 4, "#435853");
  if (!enemy) {
    c.fillStyle = "#647e77";
    c.fillRect(x - 30, y - 155, 22, 20);
    c.fillRect(x - 61, y - 155, 40, 13);
  }
  c.fillStyle = "#29483dcc";
  c.fillRect(x - 65, y - 176, 130, 8);
  c.fillStyle = enemy ? "#e68a79" : "#7dd6ae";
  c.fillRect(x - 65, y - 176, 130 * Math.max(0, hp / max), 8);
  c.font = "bold 15px sans-serif";
  c.textAlign = "center";
  c.fillStyle = "#27463d";
  c.fillText(
    `${Math.ceil(hp).toLocaleString()} / ${max.toLocaleString()}`,
    x,
    y - 188,
  );
}
export function drawBattle(c, b) {
  const w = 1400,
    h = 520;
  drawLandscape(c, w, h, b.stage.theme, b.time);
  base(c, 115, h * 0.81, true, b.bases[0], b.baseMax[0]);
  base(c, 1285, h * 0.81, false, b.bases[1], b.baseMax[1]);
  for (const u of b.units)
    ellipse(
      c,
      u.x,
      h * (0.82 - (u.uid % 4) * 0.0105),
      u.boss ? 45 : 27,
      7,
      "#304f4933",
    );
  for (const e of b.effects) {
    c.save();
    c.globalAlpha = Math.min(1, e.life * 3);
    const y = h * 0.68;
    if (e.kind === "damage") {
      c.font = "900 19px sans-serif";
      c.textAlign = "center";
      c.strokeStyle = "#36564c";
      c.lineWidth = 3;
      c.strokeText(e.text, e.x, y - (0.65 - e.life) * 50);
      c.fillStyle = e.color;
      c.fillText(e.text, e.x, y - (0.65 - e.life) * 50);
    } else if (e.kind === "hit") {
      c.strokeStyle = e.color;
      c.lineWidth = 4;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        let a = (i * Math.PI) / 4;
        c.moveTo(e.x + Math.cos(a) * 13, y + 40 + Math.sin(a) * 13);
        c.lineTo(e.x + Math.cos(a) * 27, y + 40 + Math.sin(a) * 27);
      }
      c.stroke();
    } else {
      ellipse(c, e.x, y - 40 * (0.7 - e.life), 8, 12, "#ffffff");
    }
    c.restore();
  }
  if (b.cannonFlash > 0) {
    c.save();
    c.globalAlpha = b.cannonFlash;
    c.fillStyle = "#ddffcc";
    c.fillRect(230, h * 0.66, 1050, 60);
    c.fillStyle = "#ffffff";
    c.fillRect(230, h * 0.7, 1050, 13);
    c.restore();
  }
}
export function mapSVG() {
  return `<svg class="world-map" viewBox="0 0 1000 650" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="water" width="45" height="26" patternUnits="userSpaceOnUse"><path d="M5 15q8 5 16 0" stroke="#fff" opacity=".2" fill="none"/></pattern><pattern id="grass" width="55" height="48" patternUnits="userSpaceOnUse"><path d="m12 17 3 4 4-6M40 39l3 4 3-5" stroke="#547e52" opacity=".16" fill="none"/></pattern><filter id="shadow"><feDropShadow dx="0" dy="8" stdDeviation="0" flood-color="#3b8079" flood-opacity=".18"/></filter></defs><rect width="1000" height="650" fill="#8fc6c1"/><rect width="1000" height="650" fill="url(#water)"/><path d="M-20 28Q100 10 180 55T380 54Q445 19 540 45T740 48Q880 0 940 115L914 249Q1000 340 894 434L850 563Q762 640 652 588L545 616Q430 674 353 603Q205 655 127 551L25 497Q-35 380 33 293Z" fill="#eee6bd" filter="url(#shadow)"/><path d="M-5 45Q105 35 182 75T382 74Q445 39 540 65T725 68Q857 30 916 119L890 250Q965 338 871 421L825 544Q755 612 650 564L542 590Q432 648 359 578Q213 631 149 531L48 478Q-10 384 57 294Z" fill="#b3cd94"/><path d="M-5 45Q105 35 182 75T382 74Q445 39 540 65T725 68Q857 30 916 119L890 250Q965 338 871 421L825 544Q755 612 650 564L542 590Q432 648 359 578Q213 631 149 531L48 478Q-10 384 57 294Z" fill="url(#grass)"/><path d="M540 50Q492 150 568 221T540 380Q500 433 583 593" stroke="#e7e4b9" stroke-width="36" fill="none"/><path d="M540 50Q492 150 568 221T540 380Q500 433 583 593" stroke="#8fc6c1" stroke-width="25" fill="none"/><g fill="#8cb57b"><ellipse cx="250" cy="180" rx="140" ry="85"/><ellipse cx="744" cy="330" rx="120" ry="155"/></g><g fill="#789e79" stroke="#668e6d" stroke-width="2">${[
    [710, 85],
    [755, 100],
    [800, 95],
    [755, 142],
    [790, 165],
    [185, 195],
    [220, 175],
    [260, 205],
    [210, 225],
    [230, 275],
    [710, 420],
    [740, 445],
    [775, 417],
    [760, 483],
  ]
    .map(
      ([x, y]) =>
        `<path d="M${x - 18} ${y + 18}l18-42 18 42Z"/><path d="M${x - 23} ${y + 30}l23-43 23 43Z"/>`,
    )
    .join(
      "",
    )}</g><g fill="#acb494" stroke="#d5d9b5" stroke-width="6"><path d="M335 95l68-86 69 91Z"/><path d="M413 108l62-78 61 78Z"/><path d="M80 376l40-65 55 65Z"/></g><g fill="#e5e8cf"><path d="m378 42 25-33 26 34-22-9-11 13Z"/><path d="m453 57 22-27 22 28-19-7Z"/></g><path d="M168 482C150 430 260 423 310 402S412 400 426 334S348 302 352 252S465 236 488 169S606 148 638 201S663 285 725 291S807 302 813 380S706 465 680 503S523 535 459 488S353 520 300 551" fill="none" stroke="#849b6b" stroke-width="19" opacity=".25"/><path d="M168 482C150 430 260 423 310 402S412 400 426 334S348 302 352 252S465 236 488 169S606 148 638 201S663 285 725 291S807 302 813 380S706 465 680 503S523 535 459 488S353 520 300 551" fill="none" stroke="#f5ebc3" stroke-width="13"/><g transform="translate(880,505)" stroke="#477f76" fill="none"><circle r="27"/><path d="M0-36v72M-36 0h72"/><path d="m0-22 7 22-7-6-7 6Z" fill="#477f76"/><text y="-43" text-anchor="middle" fill="#477f76" stroke="none" font-size="15">N</text></g></svg>`;
}
