import {
  roster,
  byId,
  starter,
  stages,
  chapters,
  TYPES,
  formName,
  spriteId,
  rarityNames,
  treasureSets,
  upgrades,
  items,
} from "./data.js";
import {
  SAVE_KEY,
  readSave,
  validateSave,
  recoverEnergy,
  available,
  rank,
  bonuses,
  stats,
  levelCost,
  levelUp,
  upgradeCost,
  upgrade,
  equip,
  beginStage,
  reward,
  recruit,
  missions,
  claim,
} from "./state.js";
import { Battle, FIELD } from "./battle.js";
import {
  imageTag as img,
  setupFallbacks,
  renderSprites,
  spriteURL,
  animatedURL,
} from "./images.js";
import { drawBattle, mapSVG } from "./scene.js";
import { icon, number as num, helpHTML } from "./ui.js";
const $ = (q) => document.querySelector(q),
  app = $("#app");
let storage;
try {
  storage = localStorage;
} catch {
  storage = {
    getItem: () => null,
    setItem: () => {
      throw Error();
    },
  };
}
let save = readSave(storage),
  page = "home",
  chapter = 1,
  selectedStage = 1,
  selected = 25,
  slot = 0,
  filter = "전체",
  query = "",
  battle = null,
  speed = 1,
  selectedItems = [],
  modal = "",
  rewardData = null,
  toastTimer,
  audioCtx,
  last = 0,
  lastHud = 0,
  saveFailed = false;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function persist() {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    if (!saveFailed) {
      saveFailed = true;
      toast(
        "브라우저 저장이 제한되어 있습니다. 설정에서 저장 파일을 내보내세요.",
      );
    }
  }
}
function toast(text) {
  $("#toast").textContent = text;
  $("#toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3000);
}
function sound(type = "click") {
  if (!save.sound) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const o = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    o.connect(g);
    g.connect(audioCtx.destination);
    const t = audioCtx.currentTime;
    o.type = "sine";
    o.frequency.setValueAtTime(
      { click: 520, deploy: 740, win: 880, cannon: 160, upgrade: 660 }[type] ||
        440,
      t,
    );
    o.frequency.exponentialRampToValueAtTime(
      type === "cannon" ? 45 : 920,
      t + 0.14,
    );
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.start();
    o.stop(t + 0.21);
  } catch {}
}
const action = (name, label, cls = "", extra = "") =>
  `<button data-action="${name}" class="${cls}" ${extra}>${label}</button>`;
const typeTag = (p) =>
  `<span class="type-tag" style="--type:${p.color}">${TYPES[p.type][0]}</span>`;
const level = (id) => save.levels[id] || 1;
const navs = [
  ["map", "map", "모험"],
  ["collection", "ball", "포켓몬"],
  ["team", "team", "편성"],
  ["lab", "flask", "연구소"],
  ["treasures", "trophy", "보물"],
  ["recruit", "ticket", "영입"],
  ["shop", "bag", "상점"],
];
function top() {
  const titles = {
    home: "포켓몬 기지",
    map: "전투 개시!!",
    collection: "파워 업",
    team: "캐릭터 편성",
    lab: "기지 파워 업",
    treasures: "보물 리스트",
    recruit: "포켓몬 뽑기",
    shop: "아이템 상점",
  };
  return `<header class="topbar bc-top"><h1>${titles[page] || "포켓몬 기지"}</h1><div class="bc-top-right"><span class="bc-xp-label">경험치 <b>XP</b></span><strong class="bc-xp-number">${num(save.xp)}</strong>${action("settings", icon("gear"), "bc-settings", 'aria-label="설정"')}</div></header>`;
}
function bottom() {
  return `<footer class="bc-bottom">${action("page:home", icon("back"), "bc-back", 'aria-label="기지로 돌아가기"')}${page === "home" ? action("help", icon("help"), "bc-help", 'aria-label="도움말"') : ""}<div class="bc-bottom-center">${action("page:shop", icon("bag") + "아이템 상점", "bc-shop-button")}${action("page:treasures", icon("trophy") + "보물", "bc-shop-button")}</div><div class="bc-diamond"><span>다이아</span>${icon("gem")}<strong>${num(save.gems)}</strong></div></footer>`;
}
function homeView() {
  return `<section class="bc-base"><div class="bc-paper-door door-left"></div><div class="bc-paper-door door-right"></div><div class="bc-door-seam"></div><div class="bc-door-handle handle-left">${icon("ball")}</div><div class="bc-door-handle handle-right">${icon("ball")}</div><div class="bc-base-controls"><div class="bc-rank-row">${action("missions", `<span>유저 랭크</span><strong>${rank(save)}</strong>`, "bc-rank")}${action("page:treasures", icon("trophy"), "bc-calendar", 'aria-label="보물 리스트"')}</div><div class="bc-main-buttons">${action("page:map", "<span>전투 개시!!</span>", "bc-main-button")}${action("page:collection", "<span>파워 업</span>", "bc-main-button")}${action("page:team", "<span>캐릭터 편성</span>", "bc-main-button")}</div><div class="bc-base-icons">${action("menu", icon("book") + "<b>메뉴</b>")}${action("page:lab", icon("flask") + "<b>기지 강화</b>")}${action("missions", icon("clipboard") + "<b>미션</b>")}</div></div><div class="bc-base-partner"><div class="bc-speech">포켓몬 기지에 어서 와!<br>파트너를 강화하고<br>관동지방을 정복하자!<br><small>전투 코스트로 같은 포켓몬을<br>몇 번이고 출격시킬 수 있어!</small></div><img class="pixel bc-mascot" src="${animatedURL(25)}" alt="피카츄"><span class="bc-partner-name">피카츄</span></div><div class="bc-capsule-menu"><span>새로운 동료가 기다린다!</span>${action("page:collection", icon("bag") + "<b>보관함</b>", "bc-storage")}${action("page:recruit", icon("ball") + "<b>포켓몬 뽑기</b><small>영입권 " + save.tickets + "장</small>", "bc-gacha")}</div><div class="bc-chapter-badge">관동편 제 ${chapter}장</div></section>`;
}
function nav() {
  return "";
}
function deckCards(mode = "view") {
  return save.deck
    .map((id, i) => {
      const p = byId(id);
      return action(
        (mode === "edit" ? "slot:" : "detail:") + (mode === "edit" ? i : id),
        `<span class="slot-number">${i === 9 ? "0" : i + 1}</span>${p ? `${img(p, level(id))}<b>${formName(p, level(id))}</b><small>${num(p.cost)} <span>¢</span></small>` : `<span class="empty-slot">＋</span><b>빈 슬롯</b>`}`,
        `deck-card ${mode === "edit" && slot === i ? "selected" : ""}`,
        `aria-label="${i + 1}번 ${p ? p.name : "빈 슬롯"}"`,
      );
    })
    .join("");
}
function deckBar() {
  return `<section class="deck-bar"><div class="deck-heading"><strong>출격 편성 <span>${save.deck.filter(Boolean).length}/10</span></strong><small>같은 포켓몬도 반복 출격 가능</small>${action("page:team", "편성 변경", "text-button")}</div><div class="deck-list">${deckCards()}</div></section>`;
}
const positions = [
  [17, 74],
  [23, 66],
  [31, 62],
  [41, 57],
  [42, 49],
  [35, 39],
  [44, 34],
  [49, 26],
  [60, 26],
  [65, 36],
  [73, 45],
  [81, 51],
  [81, 62],
  [71, 71],
  [58, 81],
  [44, 76],
];
function mapView() {
  const st = stages[selectedStage - 1],
    locked = !available(save, st.id),
    done = save.cleared.includes(st.id);
  return `<section class="bc-map-page"><div class="bc-map-heading"><strong>${chapters[chapter - 1]} 제${chapter}장</strong><div class="chapter-tabs">${chapters.map((_, i) => action("chapter:" + (i + 1), `${i + 1}장`, chapter === i + 1 ? "active" : "")).join("")}</div>${action("stage-info", "등장하는 적", "bc-small-yellow")}</div><div class="bc-map-world">${mapSVG()}<div class="bc-stage-banner"><span>${done ? "클리어!" : locked ? "미개방" : "도전 가능"}</span><strong>${st.name}</strong></div>${stages
    .filter((t) => t.chapter === chapter)
    .map(
      (t, i) =>
        `<button class="map-node ${selectedStage === t.id ? "selected" : ""} ${save.cleared.includes(t.id) ? "cleared" : ""} ${!available(save, t.id) ? "locked" : ""}" style="left:${positions[i][0]}%;top:${positions[i][1]}%" data-action="stage:${t.id}" aria-label="${t.index}. ${t.name}"><span>${save.cleared.includes(t.id) ? icon("check") : String(t.index)}</span><b>${t.name}</b></button>`,
    )
    .join(
      "",
    )}${action("prev-stage", icon("back"), "bc-map-prev", 'aria-label="이전 스테이지"')}${action("next-select", icon("back"), "bc-map-next", 'aria-label="다음 스테이지"')}<div class="bc-stage-info"><b>필요 통솔력 ${st.energy}</b><span>${done ? "보물 수집에 다시 도전!" : "첫 승리 XP " + num(st.xp * 2) + " / 다이아 " + st.gems}</span>${save.treasures[st.id] ? '<strong class="bc-map-treasure">보물 ' + ["", "★", "★★", "★★★"][save.treasures[st.id]] + "</strong>" : ""}</div></div><div class="bc-map-launch"><div class="bc-stamina"><span>통솔력</span><b><span id="stamina">${save.energy}</span><small> / 100</small></b></div><div class="bc-items">${items.map((it) => action("item:" + it.id, icon(it.id === "rich" ? "coin" : it.id === "radar" ? "trophy" : "bolt") + `<b>${it.name}</b><small>${save.items[it.id]}</small>`, selectedItems.includes(it.id) ? "active" : "", `title="${it.desc}" aria-label="${it.name} ${save.items[it.id]}개" aria-pressed="${selectedItems.includes(it.id)}" ${!save.items[it.id] ? "disabled" : ""}`)).join("")}</div>${action("page:team", "편성", "bc-small-yellow")}${action("start", locked ? "이전 지역 클리어" : "출진!!", "bc-main-button bc-launch", locked ? "disabled" : "")}</div></section>`;
}
function collectionView(edit = false) {
  const p = byId(selected),
    lv = level(selected),
    s = stats(save, p),
    owned = !!save.levels[p.id],
    index = roster.indexOf(p),
    list = roster.filter((p) => filter === "전체" || p.role === filter);
  return `<section class="bc-power-page ${edit ? "bc-formation-page" : ""}"><div class="bc-unit-top"><strong>${edit ? "출격 슬롯을 선택하세요" : "캐릭터"}</strong><div class="bc-role-tabs">${["전체", "벽", "탱커", "딜러", "원거리", "속공", "제어"].map((t) => action("filter:" + t, t, filter === t ? "active" : "")).join("")}</div>${action("page:lab", "기지 강화", "bc-small-yellow")}</div>${edit ? `<div class="bc-formation"><div class="deck-list">${deckCards("edit")}</div><b>${slot + 1}번 슬롯 선택 중</b></div>` : ""}<div class="bc-card-stage"><div class="bc-carousel">${list
    .map((q) => {
      const active = q.id === selected,
        qlv = level(q.id);
      return `<button class="bc-unit-card ${active ? "selected" : ""} ${save.levels[q.id] ? "" : "unowned"}" data-action="select:${q.id}" aria-label="${q.name} 선택"><header>${formName(q, qlv)}</header><div class="bc-unit-image">${img(q, qlv)}${save.deck.includes(q.id) ? '<span class="bc-equipped">출격</span>' : ""}<b>레벨 <strong>${save.levels[q.id] ? qlv : "?"}</strong></b></div><footer>${save.levels[q.id] ? `필요 <b>XP</b> <strong>${qlv >= 30 ? "MAX" : num(levelCost(save, q.id))}</strong>` : icon("lock") + " 미보유"}</footer></button>`;
    })
    .join(
      "",
    )}</div></div><div class="bc-power-info"><div class="bc-power-actions">${owned ? action(edit ? "equip" : "level:" + p.id, edit ? "편성하기!!" : lv >= 30 ? "레벨 MAX" : "파워 업!!", "bc-main-button bc-power-button", !edit && (lv >= 30 || save.xp < levelCost(save, p.id)) ? "disabled" : "") : `<div class="bc-unlock">${p.unlock}번째 스테이지 클리어로 획득</div>`}<span>${rarityNames[p.rarity]} · ${p.area ? "범위 공격" : "단일 공격"} · ${TYPES[p.type][0]}</span></div><div class="bc-description"><h2>${formName(p, lv)}</h2><p>${p.desc || "전선의 든든한 동료! 코스트를 모아 반복해서 출격시키자."}</p><div class="bc-stat-line"><span>체력 <b>${num(s.hp)}</b></span><span>공격 <b>${num(s.atk)}</b></span><span>사거리 <b>${s.range}</b></span><span>출격 <b>${p.cost}원</b></span><span>생산 <b>${s.cooldown.toFixed(1)}초</b></span></div><small>${p.forms.length > 1 ? "Lv.10 진화" + (p.forms.length > 2 ? " · Lv.20 최종진화" : "") : "단일 형태"} · 최대 Lv.30</small></div></div></section>`;
}
function labView() {
  return `<section class="standard-page"><div class="section-heading"><div><span class="eyebrow">PROFESSOR'S LAB</span><h1>전선을 위한 연구</h1></div><span class="section-meta">영구 강화 · 전투마다 적용</span></div><div class="lab-banner"><div>${icon("flask")}<h2>작은 연구가, 큰 차이를.</h2><p>일꾼의 효율부터 포켓몬포의 위력까지.<br>경험치로 기지의 기본 능력을 강화하세요.</p></div>${img(byId(52), 10)}<span class="lab-stamp">RESEARCH<br>DEPARTMENT</span></div><div class="upgrade-grid">${upgrades.map((u) => `<article class="upgrade-card"><div class="upgrade-icon">${icon(u.icon)}</div><div><h3>${u.name}<span>Lv.${save.upgrades[u.id]} / 20</span></h3><p>${u.desc}</p><div class="level-dots">${Array.from({ length: 20 }, (_, i) => `<i class="${i < save.upgrades[u.id] ? "filled" : ""}"></i>`).join("")}</div>${action("upgrade:" + u.id, save.upgrades[u.id] >= 20 ? "연구 완료" : `연구하기 <b>XP ${num(upgradeCost(save, u.id))}</b>`, "upgrade-button", save.upgrades[u.id] >= 20 || save.xp < upgradeCost(save, u.id) ? "disabled" : "")}</div></article>`).join("")}</div><p class="hint">관동 스타터 조합: 이상해씨 + 파이리 + 꼬부기를 함께 편성하면 아군 기지 체력 +10%.</p></section>`;
}
function treasuresView() {
  const b = bonuses(save);
  return `<section class="standard-page"><div class="section-heading"><div><span class="eyebrow">TREASURE COLLECTION</span><h1>모험의 보물</h1></div><div class="chapter-tabs">${chapters.map((_, i) => action("treasure-chapter:" + (i + 1), `${i + 1}장`, chapter === i + 1 ? "active" : "")).join("")}</div></div><div class="bonus-strip">${Object.entries(
    b,
  )
    .map(
      ([k, v]) =>
        `<div><span>${{ income: "코스트 생산", hp: "포켓몬 체력", atk: "포켓몬 공격력", xp: "획득 경험치" }[k]}</span><b>+${Math.round((v - 1) * 100)}<small>%</small></b></div>`,
    )
    .join("")}</div><div class="treasure-grid">${treasureSets
    .map((set) => {
      const ids = set.indices.map((i) => i + (chapter - 1) * 16),
        active = ids.every((i) => save.treasures[i]);
      return `<article class="treasure-set"><div class="treasure-title">${icon("trophy")}<div><h3>${set.name}</h3><p>${set.label} 최대 +30%</p></div><span class="${active ? "active" : ""}">${active ? "효과 적용 중" : "4개 수집 시 활성화"}</span></div><div class="treasure-pieces">${ids.map((id) => action("treasure-stage:" + id, `<div class="medal quality-${save.treasures[id] || 0}">${icon(save.treasures[id] ? "star" : "lock")}</div><strong>${stages[id - 1].name}</strong><small>${["미획득", "조잡한 보물", "평범한 보물", "최고급 보물"][save.treasures[id] || 0]}</small>`)).join("")}</div></article>`;
    })
    .join(
      "",
    )}</div><p class="hint">세트 4개를 모두 모으면 품질의 평균에 따라 효과가 적용됩니다. 3개 장의 효과는 누적됩니다. 반복 클리어 시 더 높은 품질로 갱신할 수 있습니다.</p></section>`;
}
function recruitView() {
  return `<section class="recruit-page"><div class="section-heading"><div><span class="eyebrow">NEW PARTNERS</span><h1>새로운 동료를 만나세요</h1></div><span class="section-meta">영입권 ${save.tickets}장 보유</span></div><div class="recruit-main"><div class="recruit-copy"><span class="pill">관동 포켓몬 영입</span><h2>함께라면,<br>어떤 전선도.</h2><p>다양한 역할과 특성을 가진 파트너.<br>새로운 조합으로 다음 지역에 도전하세요.</p><div class="recruit-rates"><span>레어 <b>70%</b></span><span>슈퍼 레어 <b>25%</b></span><span>전설 <b>5%</b></span></div>${action("recruit", icon("ball") + `파트너 영입 <small>${save.tickets ? "영입권 1장" : icon("gem") + "150"}</small>`, "primary", !save.tickets && save.gems < 150 ? "disabled" : "")}<small>중복 영입은 XP로 전환됩니다.<br>모든 포켓몬은 스테이지 클리어로도 확정 획득 가능합니다.</small></div><div class="recruit-art"><div class="recruit-ring"></div><img class="pixel recruit-hero" src="${spriteURL(149)}" alt="망나뇽"><img class="pixel recruit-side side-a" src="${spriteURL(94)}" alt="팬텀"><img class="pixel recruit-side side-b" src="${spriteURL(131)}" alt="라프라스"><span class="spark s1">✦</span><span class="spark s2">✧</span><span class="spark s3">✦</span><div class="recruit-label">새로운 가능성이 기다리고 있어요</div></div></div></section>`;
}
function shopView() {
  return `<section class="standard-page"><div class="section-heading"><div><span class="eyebrow">SUPPLY STATION</span><h1>모험가의 보급소</h1></div><span class="section-meta">플레이로 획득한 다이아로 교환</span></div><div class="shop-grid">${items.map((it, i) => `<article class="shop-card"><div class="shop-icon color-${i}">${icon(["coin", "trophy", "bolt"][i])}</div><span class="eyebrow">BATTLE ITEM</span><h2>${it.name}</h2><p>${it.desc}</p><span class="owned-count">보유 ${save.items[it.id]}개</span>${action("buy:" + it.id, `1개 교환 ${icon("gem")} ${it.price}`, "primary", save.gems < it.price ? "disabled" : "")}</article>`).join("")}<article class="shop-card"><div class="shop-icon color-3">${icon("bolt")}</div><span class="eyebrow">ENERGY REFILL</span><h2>통솔력 회복</h2><p>통솔력을 최대 100만큼 회복</p><span class="owned-count">현재 ${save.energy} / 100</span>${action("refill", `회복하기 ${icon("gem")} 30`, "primary", save.gems < 30 || save.energy >= 100 ? "disabled" : "")}</article></div><p class="hint">다이아는 첫 클리어와 미션 보상으로 획득합니다. 실제 결제 기능은 없습니다.</p></section>`;
}
function battleView() {
  return `<section class="battle-screen"><div class="battle-toolbar"><div><span class="eyebrow">CHAPTER ${battle.stage.chapter} · STAGE ${String(battle.stage.index).padStart(2, "0")}</span><h2>${battle.stage.name}</h2></div><span class="battle-clock">${icon("clock")}<b id="battle-time">00:00</b></span><span class="unit-count">출격 <b id="unit-count">0</b> / 50</span><div class="battle-money">${icon("coin")}<b id="money">0</b><span>/ <b id="capacity">${num(battle.capacity)}</b></span></div>${action("speed", "×" + speed, "square", 'id="speed" aria-label="전투 속도 변경"')}${action("pause", icon("pause"), "square", 'id="pause" aria-label="일시정지"')}${action("leave", icon("close"), "square", 'aria-label="전투 나가기"')}</div><div class="arena"><canvas width="1400" height="520" id="battle-canvas" aria-label="왼쪽 적 기지와 오른쪽 아군 기지 사이의 실시간 전투"></canvas><div id="sprite-layer" aria-hidden="true"></div><div class="base-label enemy-label">상대 기지</div><div class="base-label ally-label">트레이너 기지</div><div id="boss-alert">${icon("castle")} 강력한 적이 나타났습니다!</div><div class="arena-instruction" id="battle-instruction">아래 포켓몬을 눌러 출격하세요. 코스트는 자동으로 충전됩니다.</div><div id="battle-overlay"></div></div><div class="battle-controls"><button class="worker-button" data-action="worker" id="worker"><div>${img(byId(52))}<span>일꾼 나옹</span></div><b>Lv. <span id="worker-level">${battle.worker}</span><small> / 8</small></b><strong id="worker-cost">${battle.workerCost} ¢</strong><small id="income">+${Math.round(battle.income)} / 초</small><kbd>W</kbd></button><div class="summon-grid">${battle.deck
    .map((id, i) => {
      const p = byId(id);
      return p
        ? `<button data-action="summon:${id}" class="summon-card" id="summon-${id}" aria-label="${formName(p, level(id))} 출격 ${p.cost} 코스트"><kbd>${i === 9 ? 0 : i + 1}</kbd><span class="summon-level">Lv.${level(id)}</span>${img(p, level(id))}<b>${formName(p, level(id))}</b><strong>${num(p.cost)} <small>¢</small></strong><div class="cooldown-mask"></div><small class="cooldown-label"></small><i class="ready-track"><em></em></i></button>`
        : `<div class="summon-card empty-slot">빈 슬롯</div>`;
    })
    .join(
      "",
    )}</div><button class="cannon-button" data-action="cannon" id="cannon"><div class="cannon-ring">${icon("bolt")}</div><b>포켓몬포</b><strong id="cannon-status">충전 중</strong><i><em id="cannon-fill"></em></i><kbd>SPACE</kbd></button></div><div class="battle-foot"><span>키보드 1–9, 0 출격 · W 일꾼 · SPACE 기지포 · P 일시정지</span><span>${battle.combo ? "스타터 조합 · 기지 체력 +10%" : "포켓몬은 자동으로 이동하고 공격합니다."}</span></div></section>`;
}
function render() {
  app.className = page === "battle" ? "in-battle" : "bc-game page-" + page;
  app.innerHTML =
    (page === "battle" ? "" : top()) +
    `<div class="app-body">${page === "battle" ? "" : nav()}<main>${({ home: homeView, map: mapView, collection: () => collectionView(false), team: () => collectionView(true), lab: labView, treasures: treasuresView, recruit: recruitView, shop: shopView, battle: battleView }[page] || mapView)()}</main></div>${page === "battle" ? "" : bottom()}`;
  setupFallbacks(app);
  renderModal();
  if (page === "battle") hud();
  else if (page === "collection" || page === "team")
    requestAnimationFrame(() =>
      document
        .querySelector(".bc-unit-card.selected")
        ?.scrollIntoView({ block: "nearest", inline: "center" }),
    );
}
function showModal(title, body, footer = "", className = "") {
  modal = `<div class="modal-backdrop"><section class="modal ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${title}</h2>${action("close", icon("close"), "icon-button", 'aria-label="닫기"')}</header><div class="modal-content">${body}</div>${footer ? `<footer>${footer}</footer>` : ""}</section></div>`;
  renderModal();
}
function renderModal() {
  $("#modal-root").innerHTML = modal;
  setupFallbacks($("#modal-root"));
}
function closeModal() {
  modal = "";
  renderModal();
}
function settings() {
  if (battle && !battle.result && page === "battle") {
    battle.paused = true;
    pauseOverlay();
  }
  showModal(
    "설정",
    `<div class="settings-row"><div><strong>효과음</strong><small>출격, 강화, 기지포 효과음</small></div>${action("sound", save.sound ? "켜짐" : "꺼짐", "toggle " + (save.sound ? "on" : ""))}</div><div class="settings-row"><div><strong>저장 데이터</strong><small>브라우저 자동 저장 · 다른 기기로 이동할 때 백업</small></div>${action("export", "내보내기", "secondary")}${action("import", "가져오기", "secondary")}</div><div class="settings-row"><div><strong>트레이너 랭크 ${rank(save)}</strong><small>보유 포켓몬 레벨의 합 · ${save.cleared.length}/48 지역 클리어</small></div></div><div class="credits"><strong>크레딧 · 자료 출처</strong><p>비공식 포켓몬 팬 게임 · 포켓몬 이미지: PokeAPI/sprites<br>게임 구조 참고: The Battle Cats (PONOS), Battle Cats Wiki<br>배경·UI·게임 코드는 이 프로젝트에서 제작했습니다.</p><a href="https://github.com/PokeAPI/sprites" target="_blank" rel="noopener">PokeAPI 스프라이트</a> · <a href="https://github.com/Punkulsek/pokemon/tree/feat/pokemon-frontier" target="_blank" rel="noopener">프로젝트 소스</a></div>`,
    "",
    "settings-modal",
  );
}
function pauseOverlay() {
  if (!battle || battle.result || page !== "battle") return;
  $("#battle-overlay").innerHTML = battle.paused
    ? `<div class="pause-card"><span class="eyebrow">TAKE A BREATH</span><h2>잠시 쉬어가세요</h2>${action("pause", icon("play") + "전투 계속하기", "primary")}${action("leave", "전투 나가기", "text-button")}</div>`
    : "";
  $("#pause").innerHTML = icon(battle.paused ? "play" : "pause");
  $("#pause").setAttribute(
    "aria-label",
    battle.paused ? "전투 계속하기" : "일시정지",
  );
}
function start() {
  const st = stages[selectedStage - 1];
  if (!beginStage(save, selectedStage, selectedItems)) {
    toast(
      save.energy < st.energy
        ? "통솔력이 부족합니다. 상점에서 회복하거나 잠시 기다려주세요."
        : "출격 조건을 확인해주세요.",
    );
    return;
  }
  persist();
  battle = new Battle(save, st, selectedItems);
  selectedItems = [];
  rewardData = null;
  page = "battle";
  speed = 1;
  closeModal();
  render();
  sound("deploy");
}
function resultOverlay() {
  const win = battle.result === "victory",
    r = rewardData;
  $("#battle-overlay").innerHTML =
    `<div class="result-card"><span class="result-emblem">${icon(win ? "trophy" : "castle")}</span><span class="eyebrow">${win ? "STAGE CLEAR" : "TRY AGAIN"}</span><h2>${win ? "멋진 승리입니다!" : "전선을 다시 세워볼까요?"}</h2><p>${battle.stage.name} · ${Math.floor(battle.time / 60)}분 ${Math.floor(battle.time % 60)}초 · ${battle.kills}마리 격파</p>${r ? `<div class="result-rewards"><span>XP <b>+${num(r.xp)}</b></span>${r.gems ? `<span>${icon("gem")} <b>+${r.gems}</b></span>` : ""}${r.ticket ? `<span>${icon("ticket")} <b>+1</b></span>` : ""}</div><p class="treasure-result">${r.quality ? `${["", "조잡한", "평범한", "최고급"][r.quality]} 보물 획득!` : "이번에는 보물이 발견되지 않았어요."}</p>${r.unlocked.length ? `<div class="unlock-result">${r.unlocked.map((id) => img(byId(id)) + `<b>${byId(id).name} 영입!</b>`).join("")}</div>` : ""}` : '<p class="defeat-tip">저렴한 벽 유닛을 반복 출격하고, 일꾼을 강화해보세요.<br>포켓몬 레벨과 연구소 강화도 도움이 됩니다.</p>'}<div class="result-buttons">${action("back-map", "모험 지도로", "secondary")}${win && battle.stage.id < 48 ? action("next-stage", "다음 지역", "primary") : action("retry", "다시 도전", "primary")}</div></div>`;
}
function hud() {
  if (!battle || page !== "battle") return;
  $("#money").textContent = num(battle.money);
  $("#capacity").textContent = num(battle.capacity);
  $("#unit-count").textContent = battle.count;
  $("#battle-time").textContent =
    `${String(Math.floor(battle.time / 60)).padStart(2, "0")}:${String(Math.floor(battle.time % 60)).padStart(2, "0")}`;
  $("#worker-level").textContent = battle.worker;
  $("#worker-cost").textContent =
    battle.worker === 8 ? "MAX" : num(battle.workerCost) + " ¢";
  $("#income").textContent = "+" + Math.round(battle.income) + " / 초";
  $("#worker").disabled =
    battle.paused ||
    !!battle.result ||
    battle.worker === 8 ||
    battle.money < battle.workerCost;
  $("#cannon").disabled = battle.paused || !!battle.result || battle.cannon < 1;
  $("#cannon").classList.toggle("charged", battle.cannon === 1);
  $("#cannon-status").textContent =
    battle.cannon === 1
      ? "발사 준비 완료"
      : Math.ceil((1 - battle.cannon) * battle.cannonTime) + "초";
  $("#cannon-fill").style.width = battle.cannon * 100 + "%";
  $("#boss-alert").classList.toggle("visible", battle.bossAlert > 0);
  $("#battle-instruction").style.opacity = battle.time > 12 ? 0 : 1;
  for (const id of battle.deck.filter(Boolean)) {
    const p = byId(id),
      el = $("#summon-" + id),
      cd = battle.cooldowns[id] || 0,
      full = stats(save, p).cooldown;
    el.disabled =
      battle.paused ||
      !!battle.result ||
      cd > 0 ||
      battle.money < p.cost ||
      battle.count >= 50;
    el.classList.toggle("affordable", battle.money >= p.cost && cd <= 0);
    el.querySelector(".cooldown-mask").style.height = (cd / full) * 100 + "%";
    el.querySelector(".cooldown-label").textContent =
      cd > 0
        ? cd.toFixed(1) + "s"
        : battle.money < p.cost
          ? "코스트 부족"
          : battle.count >= 50
            ? "출격 상한"
            : "출격";
    el.querySelector(".ready-track em").style.width =
      100 * (1 - cd / full) + "%";
  }
}
function route(p) {
  if (page === "battle" && battle && !battle.result) return;
  page = p;
  query = "";
  filter = "전체";
  closeModal();
  render();
}
async function handle(name) {
  const [a, arg] = name.split(":");
  if (a === "close") {
    closeModal();
    return;
  }
  if (a === "menu") {
    showModal(
      "메뉴",
      navs
        .map(([p, i, t]) => action("page:" + p, icon(i) + t, "bc-menu-link"))
        .join("") +
        action("settings", icon("gear") + "설정", "bc-menu-link") +
        action("help", icon("help") + "도움말", "bc-menu-link"),
    );
    return;
  }
  if (a === "prev-stage" || a === "next-select") {
    selectedStage = Math.min(
      chapter * 16,
      Math.max(
        (chapter - 1) * 16 + 1,
        selectedStage + (a === "prev-stage" ? -1 : 1),
      ),
    );
    render();
    return;
  }
  if (a === "stage-info") {
    const st = stages[selectedStage - 1];
    showModal(
      st.name + " · 등장하는 적",
      `<div class="bc-enemy-guide">${st.pool.map((id) => img(byId(id)) + `<b>${byId(id).name}</b>`).join("")}${st.isBoss ? `<img class="pixel" src="${spriteURL(st.boss)}" alt="보스"><b>보스 등장!</b>` : ""}</div><p>${st.description}</p>`,
    );
    return;
  }
  if (a === "page") {
    route(arg);
    return;
  }
  if (a === "help") {
    if (page === "battle" && battle && !battle.result) {
      battle.paused = true;
      pauseOverlay();
    }
    showModal("전투 가이드", helpHTML, "", "wide-modal");
    return;
  }
  if (a === "settings") {
    settings();
    return;
  }
  if (a === "sound") {
    save.sound = !save.sound;
    persist();
    settings();
    return;
  }
  if (a === "fullscreen") {
    try {
      document.fullscreenElement
        ? await document.exitFullscreen()
        : await document.documentElement.requestFullscreen();
    } catch {
      toast(
        "이 화면에서는 전체 화면을 지원하지 않습니다. 브라우저 F11을 사용하세요.",
      );
    }
    return;
  }
  if (a === "chapter" || a === "treasure-chapter") {
    chapter = +arg;
    if (a === "chapter") selectedStage = (chapter - 1) * 16 + 1;
    render();
    return;
  }
  if (a === "stage" || a === "treasure-stage") {
    selectedStage = +arg;
    if (a === "treasure-stage") {
      chapter = stages[selectedStage - 1].chapter;
      page = "map";
    }
    render();
    return;
  }
  if (a === "detail") {
    if (!byId(+arg)) return;
    selected = +arg;
    page = "collection";
    render();
    return;
  }
  if (a === "select") {
    selected = +arg;
    render();
    return;
  }
  if (a === "slot") {
    slot = +arg;
    if (save.deck[slot]) selected = save.deck[slot];
    render();
    return;
  }
  if (a === "filter") {
    filter = arg;
    if (filter !== "전체" && byId(selected).role !== filter)
      selected = roster.find((p) => p.role === filter).id;
    render();
    return;
  }
  if (a === "equip") {
    if (equip(save, slot, selected)) {
      persist();
      toast(`${slot + 1}번 슬롯에 ${byId(selected).name} 배치`);
      sound();
      render();
    }
    return;
  }
  if (a === "level") {
    const before = level(+arg);
    if (levelUp(save, +arg)) {
      persist();
      sound("upgrade");
      render();
      if (before === 9 || before === 19) {
        const p = byId(+arg);
        if (p.forms.length > (before === 9 ? 1 : 2))
          showModal(
            "새로운 모습으로 진화!",
            `<div class="evolution">${img(p, level(+arg))}<h2>${formName(p, level(+arg))}</h2><p>Lv.${level(+arg)} 달성 · 앞으로의 전선도 함께!</p></div>`,
            action("close", "확인", "primary"),
          );
      }
    }
    return;
  }
  if (a === "upgrade") {
    if (upgrade(save, arg)) {
      persist();
      sound("upgrade");
      render();
    }
    return;
  }
  if (a === "item") {
    if (selectedItems.includes(arg))
      selectedItems = selectedItems.filter((id) => id !== arg);
    else if (save.items[arg] > 0) selectedItems.push(arg);
    render();
    return;
  }
  if (a === "start") {
    start();
    return;
  }
  if (a === "summon") {
    if (!modal && battle?.summon(+arg)) {
      sound("deploy");
      hud();
    }
    return;
  }
  if (a === "worker") {
    if (!modal && battle?.upgradeWorker()) {
      sound("upgrade");
      hud();
    }
    return;
  }
  if (a === "cannon") {
    if (!modal && battle?.fireCannon()) {
      sound("cannon");
      hud();
    }
    return;
  }
  if (a === "speed") {
    speed = speed === 1 ? 2 : 1;
    $("#speed").textContent = "×" + speed;
    return;
  }
  if (a === "pause") {
    if (!battle || battle.result || modal) return;
    battle.paused = !battle.paused;
    pauseOverlay();
    hud();
    return;
  }
  if (a === "leave") {
    if (battle.result) {
      handle("back-map");
      return;
    }
    battle.paused = true;
    pauseOverlay();
    showModal(
      "전투에서 나갈까요?",
      `<p>${battle.time < 10 ? "10초 이내 퇴각: 통솔력과 전투 아이템이 반환됩니다." : "10초 경과: 소모한 통솔력과 전투 아이템은 돌아오지 않습니다."}</p>`,
      action("close", "계속 머무르기", "secondary") +
        action("confirm-leave", "전투 나가기", "primary"),
    );
    return;
  }
  if (a === "confirm-leave" || a === "back-map") {
    if (a === "confirm-leave" && battle && !battle.result && battle.time < 10) {
      save.energy = Math.min(100, save.energy + battle.stage.energy);
      for (const it of battle.items) save.items[it]++;
      persist();
    }
    battle = null;
    page = "map";
    closeModal();
    render();
    return;
  }
  if (a === "retry") {
    selectedStage = battle.stage.id;
    start();
    return;
  }
  if (a === "next-stage") {
    selectedStage = battle.stage.id + 1;
    chapter = stages[selectedStage - 1].chapter;
    battle = null;
    page = "map";
    render();
    return;
  }
  if (a === "buy") {
    const it = items.find((i) => i.id === arg);
    if (it && save.gems >= it.price) {
      save.gems -= it.price;
      save.items[it.id]++;
      persist();
      sound();
      toast(it.name + " 1개 교환 완료");
      render();
    }
    return;
  }
  if (a === "refill") {
    if (save.gems >= 30 && save.energy < 100) {
      save.gems -= 30;
      save.energy = 100;
      save.energyAt = Date.now();
      persist();
      render();
      toast("통솔력을 모두 회복했습니다.");
    }
    return;
  }
  if (a === "recruit") {
    const r = recruit(save);
    if (!r) return;
    persist();
    render();
    sound("win");
    const p = byId(r.id);
    showModal(
      r.duplicate ? "반가운 동료를 다시 만났어요!" : "새로운 파트너!",
      `<div class="recruit-result"><span class="pill">${rarityNames[p.rarity]}</span>${img(p)}<h2>${p.name}</h2><p>${p.role} · ${p.desc || "전선의 든든한 동료"}</p><strong>${r.duplicate ? "중복 영입 · XP +" + num(r.xp) : "포켓몬 보관함에 합류했습니다."}</strong></div>`,
      action("close", "확인", "primary"),
    );
    return;
  }
  if (a === "missions") {
    showModal(
      "모험 미션",
      missions
        .map(
          (m) =>
            `<article class="mission"><div>${icon("star")}<h3>${m.name}</h3><p>${m.desc} · ${Math.min(m.target, m.value(save))}/${m.target}</p></div>${action("claim:" + m.id, save.claimed.includes(m.id) ? "수령 완료" : icon("gem") + m.gems, "secondary", save.claimed.includes(m.id) || m.value(save) < m.target ? "disabled" : "")}</article>`,
        )
        .join(""),
    );
    return;
  }
  if (a === "claim") {
    if (claim(save, arg)) {
      persist();
      render();
      handle("missions");
      sound("win");
    }
    return;
  }
  if (a === "export") {
    const blob = new Blob([JSON.stringify(save, null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = "pokemon-frontier-save.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  if (a === "import") {
    if (page === "battle") {
      toast("진행 중인 전투를 종료한 뒤 가져올 수 있습니다.");
      return;
    }
    $("#import-save").click();
    return;
  }
  if (a === "confirm-import") {
    try {
      save = validateSave(JSON.parse($("#import-save").dataset.pending));
      persist();
      selectedStage = 1;
      chapter = 1;
      selected = 25;
      page = "map";
      delete $("#import-save").dataset.pending;
      closeModal();
      render();
      toast("저장 데이터를 가져왔습니다.");
    } catch {
      toast("유효한 저장 파일이 아닙니다.");
    }
    return;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (b && !b.disabled) handle(b.dataset.action);
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    const pos = e.target.selectionStart;
    render();
    $("#search").focus();
    $("#search").setSelectionRange(pos, pos);
  }
});
$("#import-save").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    if (f.size > 1000000) throw Error();
    const text = await f.text();
    validateSave(JSON.parse(text));
    e.target.dataset.pending = text;
    showModal(
      "저장 데이터를 가져올까요?",
      "<p>현재 진행 상황이 선택한 파일의 진행 상황으로 바뀝니다. 필요한 경우 먼저 내보내기로 백업하세요.</p>",
      action("close", "취소", "secondary") +
        action("confirm-import", "가져오기", "primary"),
    );
  } catch {
    toast("지원하는 저장 파일을 선택해주세요.");
  }
});
document.addEventListener("keydown", (e) => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === "Escape") {
    if (modal) closeModal();
    else if (page === "battle") handle("pause");
    return;
  }
  if (page !== "battle" || e.repeat || modal) return;
  if (/^[0-9]$/.test(e.key)) {
    const idx = e.key === "0" ? 9 : Number(e.key) - 1;
    handle("summon:" + battle.deck[idx]);
  }
  if (e.key.toLowerCase() === "w") handle("worker");
  if (e.code === "Space") {
    e.preventDefault();
    handle("cannon");
  }
  if (e.key.toLowerCase() === "p") handle("pause");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && page === "battle" && battle && !battle.result) {
    battle.paused = true;
    pauseOverlay();
  }
  last = 0;
});
function loop(now) {
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  if (page === "battle" && battle) {
    const prev = battle.result;
    battle.update(dt * speed);
    drawBattle($("#battle-canvas").getContext("2d"), battle);
    renderSprites($("#sprite-layer"), battle);
    if (now - lastHud > 80) {
      hud();
      lastHud = now;
    }
    if (!prev && battle.result) {
      rewardData = reward(save, battle);
      persist();
      resultOverlay();
      hud();
      sound(battle.result === "victory" ? "win" : "click");
    }
  }
  requestAnimationFrame(loop);
}
recoverEnergy(save);
persist();
render();
requestAnimationFrame(loop);
setInterval(() => {
  const prior = save.energy;
  recoverEnergy(save);
  if (prior !== save.energy) {
    persist();
    const e = $("#stamina");
    if (e) e.textContent = save.energy;
    if (page === "shop") render();
  }
}, 1000);
