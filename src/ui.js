const paths = {
  back: "M10 4 2 12l8 8v-5h4q5 0 7 4V9q-3-3-7-3h-4V4",
  book: "M3 3q5-1 9 3 4-4 9-3v16q-5-1-9 2-4-3-9-2V3zm9 3v15",
  clipboard: "M8 4H4v18h16V4h-4M8 2h8v5H8V2m-1 9h10M7 16h7",
  map: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5zm6-2v16m6-14v16",
  ball: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm0 0h6m6 0h6m-12 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0z",
  team: "M5 3h5v7H3V3h2zm11 0h5v7h-7V3h2zM3 14h7v7H3v-7zm11 0h7v7h-7v-7z",
  flask: "M9 3h6m-5 0v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M7 15h10",
  trophy:
    "M8 3h8v8a4 4 0 0 1-8 0V3zm0 2H4v4q0 4 5 4m7-8h4v4q0 4-5 4m-3 2v6m-4 0h8",
  bag: "M4 7h16v14H4V7zm4 0V5a4 4 0 0 1 8 0v2",
  gear: "m12 3 2 3 4-1 1 4 3 2-3 3 1 4-4 1-2 3-3-3-4 1-1-4-3-2 3-3-1-4 4-1 3-2zm-3 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0",
  bolt: "m13 2-9 12h7l-1 8 10-13h-7l0-7",
  coin: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm9-5v10m3-8H10q-3 0-1 3h5q3 3-1 3H9",
  gem: "m3 8 4-5h10l4 5-9 13L3 8zm0 0h18M7 3l5 18 5-18",
  clock: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm9-5v5l4 2",
  castle: "M3 21V7h4v4h3V4h4v7h3V7h4v14H3zm7 0v-6h4v6",
  star: "m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1 3-6",
  check: "m5 12 4 4L19 6",
  lock: "M6 10h12v11H6V10zm3 0V6a3 3 0 0 1 6 0v4m-3 4v3",
  close: "m6 6 12 12M18 6 6 18",
  play: "m8 4 12 8-12 8V4",
  pause: "M8 4v16M16 4v16",
  help: "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm6-4q3-4 6 0 1 2-3 4v2m0 3h.1",
  volume: "M3 9h4l5-5v16l-5-5H3V9zm13-2q5 5 0 10m3-13q8 8 0 16",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  ticket: "M3 6h18v4q-4 2 0 4v4H3v-4q4-2 0-4V6zm12 0v12",
};
export const icon = (id, cls = "") =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id] || paths.ball}"/></svg>`;
export const number = (n) => Math.floor(n).toLocaleString("ko-KR");
export const helpHTML = `<div class="help-grid"><article><h3>01 · 코스트와 일꾼</h3><p>전투 코스트는 자동으로 충전됩니다. 왼쪽 아래 일꾼을 강화하면 생산량과 지갑이 커집니다. 최대 Lv.8입니다. 전투마다 초기화됩니다.</p></article><article><h3>02 · 전선을 유지하기</h3><p>저렴한 꼬렛·꼬부기를 반복 출격해 공격을 받아내고, 그 뒤에 원거리 포켓몬을 쌓으세요. 같은 종류를 여러 마리 출격할 수 있으며 아군 상한은 50마리입니다.</p></article><article><h3>03 · 사거리와 넉백</h3><p>공격 범위에 적이 들어오면 멈춰서 자동 공격합니다. 단일·범위 공격, 선딜레이, 재공격 간격이 다릅니다. 체력 구간이 무너지면 뒤로 밀려나고 공격이 취소됩니다.</p></article><article><h3>04 · 포켓몬포</h3><p>기지포가 충전되면 클릭하거나 Space 키를 누르세요. 사거리 1,050 안의 적에게 피해를 주고 밀어냅니다. 보스가 나왔을 때 전선을 재정비하기 좋습니다.</p></article><article><h3>05 · 성장과 보물</h3><p>승리로 얻은 XP로 포켓몬과 기지를 강화하세요. 진화가 있는 포켓몬은 Lv.10, Lv.20에서 모습이 바뀝니다. 같은 세트의 보물 4개를 모으면 영구 보너스가 적용됩니다.</p></article><article><h3>06 · 특성 활용하기</h3><p>일반적인 포켓몬 타입 상성 배율 대신, 유닛별 지정 속성 특성을 사용합니다. 정지·둔화·맷집·초대미지·치명타를 조합하세요. 3장 메탈 꼬마돌은 치명타 외 피해를 1만 받습니다.</p></article></div><p class="hint">키보드 1~9, 0: 출격 · W: 일꾼 강화 · Space: 기지포 · P: 일시정지<br>통솔력은 1분에 1 회복합니다. 저장은 이 브라우저에 보관되며 설정에서 내보내기·가져오기를 할 수 있습니다.</p>`;
