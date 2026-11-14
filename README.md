# Pokémon Frontline

HTML, CSS, JavaScript ES modules와 Canvas로 구현한 비공식 팬 게임 1차 프로토타입입니다.

## 실행

Node.js 24에서 `npm ci`, `npm start`를 실행합니다. 기본 포트는 3000이며 `PORT`로 변경할 수 있습니다. 별도 빌드나 비밀 키는 필요하지 않습니다.

## 현재 기능

- 홈, 포켓몬 보관함 및 검색/역할 필터, 5칸 팀 편성
- 1세대 포켓몬 8종 및 브라우저 localStorage 편성 저장
- 자동 재화 생성, 비용과 쿨타임, 자동 이동·공격·사망, 기지 파괴 승패
- 키보드 1–5 소환, 일시정지, 종료 확인, 재도전
- PokeAPI 기본 데이터 조회 및 공식 API 스냅샷 폴백

`npm test`는 비용/쿨타임, 일시정지, 실제 전투 시뮬레이션의 승리/패배, 재화 제한을 검증합니다.

## 구조

- `src/data.js`: 로스터, 전투 밸런스, PokeAPI 로딩, 저장된 편성 검증
- `src/battle.js`: DOM과 독립적인 전투 시뮬레이션 및 Canvas 렌더링
- `src/app.js`: 화면, 이벤트, 게임 루프
- `src/style.css`: 공통 디자인과 반응형 레이아웃
- `server.js`: 정적 개발 서버
- `assets/`, `data/`: PokeAPI 공식 이미지 및 기본 데이터 캐시

기본 데이터(키/몸무게/종족값)와 게임 전용 전투 수치는 분리되어 있습니다. API가 차단되거나 지연되면 공식 캐시로 동작하며 화면 하단에 데이터 출처를 표시합니다. 브라우저 저장소를 사용할 수 없으면 해당 세션에서만 편성이 유지됩니다. 전투 진행은 저장하지 않습니다.

이미지 출처: https://github.com/PokeAPI/sprites
데이터 출처: https://pokeapi.co / https://github.com/PokeAPI/api-data

온라인 대전, 교배, 육성, 스토리, 보물 및 계정 기능은 이번 구현에 포함하지 않습니다.

## GitHub Pages

`.github/workflows/pages.yml`은 main push 및 수동 실행 시 테스트 후 정적 파일만 Pages에 배포합니다. 저장소 Settings → Pages → Source를 GitHub Actions로 설정하세요. 이미지와 데이터 URL은 모듈 기준 상대 경로이므로 `/pokemon/` 하위에서도 동작합니다. 공개 배포 전 `ASSET_REVIEW.md`를 확인하세요.

전투 GIF는 Canvas 위의 HTML 이미지 레이어에서 재생합니다. 개체별 DOM을 유지해 프레임마다 이미지 요청을 반복하지 않습니다. `src/images.js`가 도감 번호·shiny 옵션·정적 폴백·최종 대체 이미지를 관리합니다. GIF의 자체 동작 애니메이션은 일시정지 중에도 계속되지만 전투 시간과 이동은 정지합니다.
