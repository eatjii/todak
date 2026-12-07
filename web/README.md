# 토닥토닥 웹 (1단계)

`index.html`을 더블클릭하면 브라우저에서 열려요. 본문 서체(Pretendard)는 인터넷에 연결되어 있을 때 불러와요.

## 파일 구성
- `index.html` — 로그인 전 메인
- 회원가입·로그인 — `index.html` 위에 흐린 배경의 창으로 떠요 (`index.html#signup`, `index.html#login`)
- `main.html` — 로그인 후 메인: 노란 원 3개, 프로필 메뉴, 타이머, 주간 리포트 요약 (`css/main.css`, `js/main.js`, `js/timer.js`)
- `today.html` — 오늘의 나: 하루 에너지, 날씨 기분·에너지·집중력 기록, 작은 행동 추천 (`css/today.css`, `js/today.js`)
- `js/actions.js` — 작은 행동 목록과 추천 규칙 (할 일 쪼개기에서도 같이 써요) / `js/weather.js` — 날씨 아이콘 2종
- `care.html`, `tasks.html`, `report.html` — 기능 페이지 (다음 단계에서 채워요, `css/sub.css`)
- `css/auth.css`, `js/auth.js` — 회원가입·로그인 창 / `js/store.js` — 회원 정보 임시 저장(이 브라우저에만)
- `preview-circles.html` — 노란 원 3개에 넣을 아이콘 시안
- `css/base.css` — 색, 서체, 커서, 버튼 등 공통 디자인 값
- `css/landing.css` — 로그인 전 메인 전용 스타일
- `js/common.js` — 상단 시계
- `js/landing.js` — 캐릭터 눈동자가 마우스를 따라가는 효과
- `assets/` — 로고·심볼, 손 아이콘(`icons/`), 커서(`cursors/`), DynaPuff 서체(`fonts/`, OFL 라이선스)

## 색 코드
| 이름 | 값 |
|---|---|
| 파랑 | #0791fe |
| 노랑 | #fbde18 |
| 초록 | #70bf44 |
| 분홍 | #ec82a3 |
| 손 아이콘 파랑 | #4787c7 |
| 잉크(검정) | #231f20 |

## 편집 모드 (위치·크기 직접 조정)
1. 브라우저 주소 끝에 `?edit` 또는 `#edit`를 붙여 열어요.
   예) `file:///Users/heojii/Desktop/토닥토닥/web/index.html?edit`
2. 점선으로 표시된 요소를 끌어서 옮겨요. 화살표 키는 1px, Shift+화살표는 10px, `+`/`-`는 크기를 바꿔요.
3. 창 너비가 640px 이하이면 모바일 위치로 따로 저장돼요.
4. **[파일 내려받기]** 로 받은 `layout-페이지이름.js` 파일로 `web/js/layout/` 안의 같은 이름 파일을 바꾸면 위치가 확정돼요.
   (바꾸기 전까지는 이 브라우저에만 임시 보관돼요.)
5. **[편집 끝내기]** 를 누르면 원래 화면으로 돌아가요. 편집 모드는 주소에 `?edit`이 있을 때만 켜져요.
