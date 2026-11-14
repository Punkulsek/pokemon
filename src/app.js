import { roster, byId, readDeck, loadPokemon, dataStatus } from "./data.js";
import { Battle, drawBattle } from "./battle.js";
import { imageTag as img, setupFallbacks, renderSprites } from "./images.js";
const app = document.querySelector("#app");
let page = "home",
  deck = readDeck(),
  selected = 25,
  slot = 0,
  battle = null,
  last = 0,
  filter = "전체",
  query = "";
const tag = (p) =>
  `<span class="type" style="--type:${p.color}">${p.type}</span>`;
const source = () =>
  dataStatus.loading
    ? "데이터 연결 중"
    : `API ${dataStatus.live}/8 · 캐시 ${dataStatus.cached}/8${dataStatus.failed ? " · 실패 " + dataStatus.failed : ""}`;
function top() {
  return `<div class="game-top"><button class="back" data-page="home" aria-label="홈으로">${page === "home" ? "◒" : "‹"}</button><div class="game-title"><small>POKÉMON FRONTLINE</small><strong>${{ home: "트레이너 베이스", stages: "전장 선택", collection: "포켓몬 보관함", team: "출전 팀 편성", battle: "태초의 초원" }[page]}</strong></div><div class="top-right">${page === "battle" ? `<div class="energy">ϟ <b id="energy">300</b><small>/ 999 · +40/초</small></div><b id="timer">00:00</b><button id="pause" class="glass">Ⅱ 일시정지</button><button id="leave" class="glass">나가기</button>` : `<span class="connection">● ${source()}</span><div class="trainer"><span>✦</span> 루키 트레이너</div>`}</div></div>`;
}
function deckCards(edit = false) {
  return deck
    .map((id, i) => {
      const p = byId(id);
      return `<button class="deck-card ${edit && slot === i ? "selected" : ""}" ${edit ? `data-slot="${i}"` : `data-detail="${id}"`}><span class="slot-num">0${i + 1}</span>${img(p)}<strong>${p.name}</strong><span class="cost">ϟ ${p.cost}</span></button>`;
    })
    .join("");
}
function home() {
  return `<section class="lobby"><div class="world-sky"></div><div class="stadium"></div><div class="lobby-caption"><span>준비됐나요, 트레이너?</span><h1>우리의 전선은<br>여기서 시작돼.</h1></div><div class="lobby-menu"><button data-page="collection"><i>◉</i><span>포켓몬 보관함<small>8마리의 파트너</small></span><b>›</b></button><button data-page="team"><i>▦</i><span>팀 편성<small>나만의 출전 조합</small></span><b>›</b></button><button data-page="stages" class="menu-battle"><i>⚔</i><span>전장 선택<small>태초의 초원</small></span><b>›</b></button></div><div class="partner-stage"><div class="partner-circle"></div>${img(byId(1), "partner-small")}${img(byId(25), "partner-main")}${img(byId(4), "partner-right")}<div class="partner-label"><span>PARTNER · No.025</span><strong>피카츄 ${tag(byId(25))}</strong></div></div><div class="lobby-bottom"><div class="squad-preview"><div class="squad-label"><small>READY TO GO</small><strong>출전 포켓몬</strong></div><div class="deck-row">${deckCards()}</div></div><button class="primary deploy" data-page="stages"><small>준비 완료 · 5 / 5</small>출격하기 <span>➜</span></button></div></section>`;
}
function stages() {
  return `<section class="stage-screen"><div class="stage-map"><div class="map-hill h1"></div><div class="map-hill h2"></div><div class="map-path"></div><div class="map-title"><small>KANTO · TRAINING FIELD</small><h1>첫 번째 전선</h1><p>파트너와 함께 전장을 돌파하세요.</p></div><button class="stage-node selected" aria-label="태초의 초원 선택"><span>01</span>태초의 초원<small>선택됨</small></button></div><aside class="stage-info"><span class="eyebrow">STAGE 01</span><h2>태초의 초원</h2><div class="field-preview">◒</div><p>아군 기지를 지키며 상대 기지를 파괴하세요.<br>소환 에너지는 시간이 지나면 회복됩니다.</p><dl><dt>승리 조건</dt><dd>상대 기지 체력 0</dd><dt>기지 체력</dt><dd>2,400</dd><dt>에너지 생성</dt><dd>40 / 초</dd></dl><button class="glass" data-page="team">출전 팀 확인 ▦</button><button class="primary" data-page="battle">전투 시작 <span>➜</span></button></aside></section>`;
}
function collection(edit = false) {
  const p = byId(selected),
    list = roster.filter(
      (p) => (filter === "전체" || p.role === filter) && p.name.includes(query),
    );
  return `<section class="collection-screen">${edit ? `<div class="formation"><div><span class="eyebrow">BATTLE SQUAD</span><h2>출전 포켓몬</h2><small>슬롯 선택 → 포켓몬 선택<br>✓ 자동 저장 · 중복 불가</small></div><div class="edit-deck">${deckCards(true)}</div><button class="primary" data-page="stages">출격 준비 ➜</button></div>` : ""}<div class="collection-layout"><div class="catalog"><div class="filters">${["전체", "공격", "방어", "원거리", "밸런스", "스피드"].map((t) => `<button data-filter="${t}" class="${filter === t ? "chosen" : ""}">${t}</button>`).join("")}<input aria-label="포켓몬 검색" placeholder="이름 검색" value="${query}"></div><div class="pokemon-grid">${list.map((p) => `<button data-${edit ? "pick" : "detail"}="${p.id}" class="pokemon-card ${selected === p.id ? "selected" : ""}" style="--type:${p.color}"><div><span>No.${String(p.id).padStart(3, "0")}</span>${deck.includes(p.id) ? "<small>출전 중</small>" : ""}</div>${img(p)}<h3>${p.name}</h3>${tag(p)}<span class="role">${p.role}</span></button>`).join("") || "<p>검색 결과가 없습니다.</p>"}</div></div><aside class="detail" style="--type:${p.color}"><span class="eyebrow">PARTNER DATA · ${String(p.id).padStart(3, "0")}</span>${img(p)}<h2>${p.name} ${tag(p)}</h2><p>${p.role}형 · 게임 전용 능력치</p><div class="stats">${[
    ["체력", p.hp, 800],
    ["공격력", p.atk, 100],
    ["이동 속도", p.speed, 80],
    ["사거리", p.range, 200],
  ]
    .map(
      ([n, v, m]) =>
        `<div><span>${n}</span><b>${v}</b><i><em style="width:${(v / m) * 100}%"></em></i></div>`,
    )
    .join(
      "",
    )}</div><div class="detail-cost"><span>ϟ 소환 ${p.cost}</span><span>◷ ${p.cooldown}초</span></div><div class="api-data"><small>${p.source || "기본 데이터 연결 중"}</small>${p.api ? `<span>${p.api.height / 10}m · ${p.api.weight / 10}kg</span><span>종족값 HP ${p.api.stats[0].base_stat} / 공격 ${p.api.stats[1].base_stat}</span>` : ""}</div>${edit ? "" : `<button class="glass" data-page="team">팀 편성으로 이동 ▦</button>`}</aside></div></section>`;
}
function battleView() {
  return `<section class="battle-screen"><div class="arena"><div class="arena-labels"><span>◆ 아군 기지</span><span>상대 기지 ◆</span></div><canvas id="battle-canvas" width="1200" height="480" aria-label="포켓몬 실시간 전투"></canvas><div id="sprite-layer" aria-hidden="true"></div><div id="overlay"></div></div><div class="summon-panel"><div class="summon-caption"><strong>포켓몬 소환</strong><small>클릭 또는 키보드 1–5<br>이동과 공격은 자동</small></div><div class="summon-cards">${deck
    .map((id, i) => {
      const p = byId(id);
      return `<button data-summon="${id}"><kbd>${i + 1}</kbd>${img(p)}<div><strong>${p.name}</strong><span>ϟ ${p.cost}</span></div><small class="cooldown">소환 가능</small><i class="cooldown-track"><b></b></i></button>`;
    })
    .join("")}</div></div></section>`;
}
function render() {
  app.className = `screen-${page}`;
  app.innerHTML =
    top() +
    `<main>${page === "home" ? home() : page === "stages" ? stages() : page === "battle" ? battleView() : collection(page === "team")}</main><div class="game-bottom"><span>POKÉMON FRONTLINE · 비공식 팬 프로젝트</span><span>${page === "battle" ? "상대 기지를 파괴하면 승리합니다." : "플레이 가능한 1차 프로토타입 · KANTO"}</span></div>`;
  setupFallbacks(app);
  bind();
}
function go(p) {
  if (page === "battle" && battle && !battle.result && p !== "battle") {
    showLeave(p);
    return;
  }
  page = p;
  if (p === "battle") battle = new Battle(deck);
  render();
}
function showLeave(p = "home") {
  battle.paused = true;
  document.querySelector("#overlay").innerHTML =
    `<div class="modal"><span class="eyebrow">LEAVE BATTLE</span><h2>전투를 종료할까요?</h2><p>현재 전투 진행 상황은 저장되지 않습니다.</p><button class="primary" id="confirm-leave">전투 종료</button><button class="glass" id="cancel-leave">계속하기</button></div>`;
  document.querySelector("#confirm-leave").onclick = () => {
    battle = null;
    page = p;
    render();
  };
  document.querySelector("#cancel-leave").onclick = () => {
    battle.paused = false;
    render();
  };
}
function bind() {
  document
    .querySelectorAll("[data-page]")
    .forEach((el) => (el.onclick = () => go(el.dataset.page)));
  document.querySelectorAll("[data-detail]").forEach(
    (el) =>
      (el.onclick = () => {
        selected = +el.dataset.detail;
        page = "collection";
        render();
      }),
  );
  document.querySelectorAll("[data-slot]").forEach(
    (el) =>
      (el.onclick = () => {
        slot = +el.dataset.slot;
        selected = deck[slot];
        render();
      }),
  );
  document.querySelectorAll("[data-pick]").forEach(
    (el) =>
      (el.onclick = () => {
        const id = +el.dataset.pick,
          old = deck.indexOf(id);
        if (old >= 0) [deck[slot], deck[old]] = [deck[old], deck[slot]];
        else deck[slot] = id;
        selected = id;
        try {
          localStorage.setItem("frontline-deck", JSON.stringify(deck));
        } catch {}
        render();
      }),
  );
  document.querySelectorAll("[data-filter]").forEach(
    (el) =>
      (el.onclick = () => {
        filter = el.dataset.filter;
        render();
      }),
  );
  const search = document.querySelector("input");
  if (search)
    search.oninput = (e) => {
      query = e.target.value.replace(/[<>"&]/g, "");
      const pos = e.target.selectionStart;
      render();
      const n = document.querySelector("input");
      n.focus();
      n.setSelectionRange(pos, pos);
    };
  document
    .querySelectorAll("[data-summon]")
    .forEach((el) => (el.onclick = () => battle.summon(+el.dataset.summon)));
  const pause = document.querySelector("#pause");
  if (pause)
    pause.onclick = () => {
      if (battle.result) return;
      battle.paused = !battle.paused;
      pause.textContent = battle.paused ? "▶ 계속하기" : "Ⅱ 일시정지";
      document.querySelector("#overlay").innerHTML = battle.paused
        ? '<div class="pause-label">일시정지</div>'
        : "";
    };
  const leave = document.querySelector("#leave");
  if (leave) leave.onclick = () => showLeave();
  const stage = document.querySelector(".stage-node");
  if (stage)
    stage.onclick = () => {
      document.querySelector(".stage-info").classList.remove("flash");
      requestAnimationFrame(() =>
        document.querySelector(".stage-info").classList.add("flash"),
      );
    };
}
function loop(now) {
  const dt = last ? (now - last) / 1000 : 0;
  last = now;
  if (page === "battle" && battle) {
    const prior = battle.result;
    battle.update(dt);
    drawBattle(document.querySelector("canvas").getContext("2d"), battle, {});
    renderSprites(document.querySelector("#sprite-layer"), battle);
    document.querySelector("#energy").textContent = Math.floor(battle.energy);
    document.querySelector("#timer").textContent =
      `${String(Math.floor(battle.time / 60)).padStart(2, "0")}:${String(Math.floor(battle.time % 60)).padStart(2, "0")}`;
    document.querySelectorAll("[data-summon]").forEach((el) => {
      const p = byId(+el.dataset.summon),
        cd = battle.cooldowns[p.id] || 0;
      el.disabled =
        !!battle.result || battle.paused || cd > 0 || battle.energy < p.cost;
      el.classList.toggle("unaffordable", battle.energy < p.cost);
      el.querySelector(".cooldown").textContent =
        cd > 0
          ? `${cd.toFixed(1)}초`
          : battle.energy < p.cost
            ? "에너지 부족"
            : "소환 가능";
      el.querySelector(".cooldown-track b").style.width =
        `${100 * (1 - cd / p.cooldown)}%`;
    });
    if (!prior && battle.result) {
      document.querySelector("#overlay").innerHTML =
        `<div class="modal"><span class="eyebrow">${battle.result === "victory" ? "VICTORY" : "DEFEAT"}</span><h2>${battle.result === "victory" ? "멋진 승리예요!" : "다시 도전해 볼까요?"}</h2><p>${Math.floor(battle.time)}초 전투 · 상대 포켓몬 ${battle.kills}마리 처치</p><button id="retry" class="primary">다시 도전 ➜</button><button id="back" class="glass">홈으로</button></div>`;
      document.querySelector("#retry").onclick = () => go("battle");
      document.querySelector("#back").onclick = () => go("home");
    }
  }
  requestAnimationFrame(loop);
}
document.addEventListener("keydown", (e) => {
  if (page === "battle" && !e.repeat && /^[1-5]$/.test(e.key))
    battle.summon(deck[+e.key - 1]);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && battle && page === "battle" && !battle.result) {
    battle.paused = true;
    render();
    document.querySelector("#pause").textContent = "▶ 계속하기";
    document.querySelector("#overlay").innerHTML =
      '<div class="pause-label">일시정지</div>';
  }
});
render();
requestAnimationFrame(loop);
loadPokemon().then(() => {
  if (page !== "battle") render();
});
