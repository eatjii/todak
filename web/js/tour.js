/* =========================================================
   홈 화면 사용 방법 (위치별 안내 투어)
   - 화면의 한 곳을 밝게 비추고, 옆에 말풍선으로 설명해요
   - 페이지마다 처음 들어왔을 때 한 번 보여 주고, 왼쪽 아래 '?' 버튼으로 다시 볼 수 있어요
   - TodakTour.start()  /  주소 뒤에 ?tour=1 을 붙이면 바로 볼 수 있어요
   ========================================================= */
(function () {
  var HELP = { sel: "#tour-btn", title: "사용 방법 다시 보기", icon: "hand-index-one.svg", pad: 6,
    desc: "이 <b>?</b> 버튼을 누르면 지금 보고 있는 페이지의 사용 방법을 언제든 다시 볼 수 있어요." };
  var TABS = { sel: ".ch-tabs", title: "토닥이 · 토닥 타임", icon: "hand-heart-pink.svg",
    desc: "위의 두 탭으로 <b>토닥이</b>와의 대화와 <b>토닥 타임</b>을 오갈 수 있어요. 토닥 타임 시간은 탭을 옮겨도 계속 흘러요." };
  var TOURS = {
    main: [
      { sel: ".nx-nav", title: "메뉴", icon: "hand-point-right.svg",
        desc: "여기서 <b>홈</b>, <b>주요 기능</b>, <b>토닥이와 이야기</b>, <b>생활 리포트</b>로 이동해요. 어느 페이지에서든 이 메뉴로 돌아올 수 있어요." },
      { sel: "#go-btn", title: "시작해 볼까요", icon: "hand-thumbs-up.svg", pad: 12,
        desc: "누르면 <b>오늘의 나 → 챙기기 → 할 일 쪼개기</b> 순서로 이어져요. 하나만 해도 충분해요." },
      { sel: "#features", title: "주요 기능 3가지", icon: "hand-ok.svg",
        desc: "<b>오늘의 나</b> 기분·에너지 기록 · <b>챙기기</b> 밥·물·잠 챙기기 · <b>할 일 쪼개기</b> 큰 일을 작게 나누기. 아래 작은 칸에 오늘 기록했는지 보여요." },
      { sel: ".nx-week", title: "최근 7일 생활 리포트", icon: "hand-high-five-pink.svg",
        desc: "<b style=\"color:#0791fe\">파란 선</b>은 에너지, <b style=\"color:#e0558a\">분홍 선</b>은 끝낸 할 일이에요. 누르면 자세한 리포트를 볼 수 있어요." },
      { sel: ".nx-cheer", title: "서로 토닥토닥", icon: "hand-heart-pink.svg",
        desc: "다른 사람들의 평가와 응원이 여기에 쌓여요. <b>평가 숨기기</b>로 점수를 감출 수 있고, 다른 사람 리포트에 응원을 남길 수도 있어요." },
      { sel: ".nx-todo", title: "오늘의 할 일", icon: "hand-index-one.svg",
        desc: "체크하면 작은 폭죽이 터지고, 모두 끝내면 손이 <b>오케이</b>로 바뀌어요. <b>할 일 추가하기</b>로 바로 적을 수 있어요." },
      { sel: "#timer", title: "집중 타이머", icon: "hand-fist.svg",
        desc: "<b>3분만 해도 성공</b>이에요. 중간에 멈춰도 한 만큼 리포트에 기록돼요." },
      { sel: "#profile-btn", title: "내 프로필", icon: "hand-gun.svg", pad: 6,
        desc: "프로필 변경, <b>작은 하루 모드</b>, <b>오늘은 쉬는 날</b>, 복약 기능을 켜고 끌 수 있어요." },
      { sel: ".nx-help", title: "도움이 필요할 때", icon: "hand-clasp-pink.svg", pad: 6,
        desc: "많이 힘들 땐 언제든 여기를 눌러 주세요. 바로 도움받을 수 있는 곳을 알려 드려요." },
      { sel: "#sound-toggle", title: "소리 켜기·끄기", icon: "hand-palm.svg", pad: 6,
        desc: "클릭 소리와 축하 소리를 한 번에 끄고 켤 수 있어요." },
      HELP
    ],
    today: [
      { sel: ".day", title: "하루 에너지 단계", icon: "hand-ok.svg",
        desc: "<b>아침·점심·저녁·밤</b> 네 칸이에요. 지금 시간대가 크게 보이고, 칸을 눌러 다른 시간대를 기록할 수도 있어요." },
      { sel: "#check", title: "상태 기록하기", icon: "hand-point-right.svg",
        desc: "<b>기분 날씨</b>, <b>에너지</b>, <b>집중력</b>을 고르고 저장해요. 메모는 쓰고 싶을 때만 적어도 돼요." },
      { sel: "#sd-card", title: "작은 하루 모드", icon: "hand-palm.svg",
        desc: "힘든 날엔 할 일을 조금만 보여 줘요. 에너지를 낮게 남기면 저절로 켜지고, 직접 켜도 돼요. <b>쉬는 날로 하기</b>도 여기 있어요." },
      { sel: "#acts", title: "지금 해 볼 만한 작은 행동", icon: "hand-thumbs-up.svg",
        desc: "기록한 상태에 맞는 작은 행동을 추천해요. 해냈으면 눌러서 남기고, 직접 적을 수도 있어요." },
      HELP
    ],
    care: [
      { sel: "#care-sum", title: "오늘 챙긴 것", icon: "hand-ok.svg",
        desc: "수면·식사·물을 얼마나 챙겼는지 한눈에 보여요." },
      { sel: ".sleep-card", title: "어젯밤 수면", icon: "hand-palm.svg",
        desc: "대략 몇 시간 잤는지 밀어서 고르고, 잠이 어땠는지 골라 저장해요. 정확하지 않아도 괜찮아요." },
      { sel: ".meal-card", title: "삼시세끼 체크", icon: "hand-clasp-pink.svg",
        desc: "먹은 끼니의 동그라미를 눌러요. 무엇을 먹었는지는 적고 싶을 때만 적어도 돼요." },
      { sel: ".water-card", title: "물 마시기", icon: "hand-high-five.svg",
        desc: "<b>+ −</b> 로 마신 컵 수를 맞추고 저장해요. 한 잔씩 채워지는 게 보여요." },
      { sel: "#med-card", title: "오늘의 복약", icon: "hand-heart-pink.svg",
        desc: "먹었는지 가볍게 남겨요. 한 번 놓쳐도 괜찮아요." },
      HELP
    ],
    tasks: [
      { sel: ".cal-bar", title: "달력 넘기기 · 보기 방식", icon: "hand-point-right.svg",
        desc: "<b>‹ ›</b> 로 넘기고, <b>오늘</b>을 누르면 오늘로 돌아와요. <b>월·주</b>로 보기 방식을 바꿀 수 있어요." },
      { sel: "#calendar", title: "달력", icon: "hand-index-one.svg",
        desc: "색으로 <b>일정·과제·일상·미룬 일</b>을 구분해요. 월 보기에서 날짜를 누르면 그날 목록이 크게 떠요." },
      { sel: "#add-btn", title: "+ 추가하기", icon: "hand-ok.svg", pad: 8,
        desc: "종류, 시간, 반복, 작은 단계까지 정해서 추가해요." },
      { sel: "#quick", title: "빠르게 추가", icon: "hand-thumbs-up.svg", pad: 8,
        desc: "제목만 적고 <b>추가</b>를 누르면 고른 날에 바로 들어가요." },
      { sel: "#day-list", title: "그날 목록", icon: "hand-high-five-pink.svg",
        desc: "동그라미를 눌러 완료하고, 못 한 일은 <b>내일로 미루기</b>를 눌러도 괜찮아요. <b>수정</b>으로 고칠 수 있어요." },
      HELP
    ],
    chat: [
      TABS,
      { sel: ".ch-mode", title: "대화 방식", icon: "hand-point-right.svg", pad: 6,
        desc: "<b>편하게 말하기</b>는 토닥이(AI)가 연결되면 열려요. 지금은 <b>버튼으로만</b>을 누르면 버튼으로 바로 기록할 수 있어요." },
      { sel: ".ch-foot", title: "여기서 이야기해요", icon: "hand-index-one.svg",
        desc: "아래 버튼을 누르거나 하고 싶은 말을 적어요. 토닥이가 오늘의 기록으로 정리해 줘요." },
      { sel: ".ch-side .side-box", title: "오늘 채운 기록", icon: "hand-ok.svg",
        desc: "오늘의 나, 수면, 식사·물, 할 일 중 무엇을 채웠는지 보여요." },
      { sel: ".side-pink", title: "토닥 타임까지", icon: "hand-heart-pink.svg",
        desc: "기록이 쌓이면 비슷한 목표를 가진 친구와 15분 이야기할 수 있어요. 남은 조건이 여기 보여요." },
      { sel: ".side-help", title: "지금 많이 힘들다면", icon: "hand-clasp-pink.svg",
        desc: "24시간 이야기할 수 있는 상담 전화예요. 토닥이는 상담사가 아니니, 많이 힘들 땐 꼭 연락해 주세요." },
      HELP
    ],
    talktime: [
      TABS,
      { sel: "#st-lock .cond", title: "열리는 조건", icon: "hand-ok.svg",
        desc: "최근 14일 중 7일 기록하고, 이번 주 할 일 3개를 끝내면 열려요. 쉬어 간 날도 기록한 날로 쳐요." },
      { sel: "#st-lock .how", title: "토닥 타임은 이렇게 해요", icon: "hand-index-one.svg",
        desc: "<b>하루 1번 15분</b>, 닉네임으로만 만나요. 주제 카드가 있어서 어색하지 않게 시작할 수 있어요." },
      { sel: "#st-wait .goals", title: "목표 고르기", icon: "hand-point-right.svg",
        desc: "오늘 이야기 나눌 목표를 골라요. 같은 목표를 가진 친구와 이어져요." },
      { sel: "#promise", title: "대화 약속", icon: "hand-clasp-pink.svg",
        desc: "연락처·SNS·학교 이름은 자동으로 가려져요. 서로 평가하지 않고 들어 주기로 약속해요." },
      { sel: "#find-btn", title: "친구 찾기", icon: "hand-thumbs-up.svg", pad: 8,
        desc: "누르면 비슷한 목표를 가진 친구를 찾아요. 찾으면 <b>15분 이야기 시작</b>을 눌러요." },
      { sel: "#st-chat .safety", title: "나가기 · 차단 · 신고", icon: "hand-palm.svg", pad: 6,
        desc: "불편하면 언제든 나가거나 차단·신고할 수 있어요." },
      { sel: ".tt-friends", title: "토닥 친구", icon: "hand-heart-pink.svg",
        desc: "대화 뒤 둘 다 저장하면 친구가 돼요. <b>다시 만나기</b>, 하루 한 번 <b>스티커</b> 보내기를 할 수 있어요." },
      HELP
    ],
    report: [
      { sel: ".rp-tabs", title: "내 리포트 · 서로 토닥", icon: "hand-high-five.svg",
        desc: "<b>내 리포트</b>에서 내 기록을 보고, <b>서로 토닥</b>에서 다른 사람들의 리포트와 응원을 볼 수 있어요." },
      { sel: ".seg", title: "주간 · 월간", icon: "hand-point-right.svg", pad: 6,
        desc: "한 주씩 또는 한 달씩 볼 수 있어요. <b>‹ ›</b> 로 지난 기록도 넘겨 봐요." },
      { sel: "#sum", title: "한눈에 요약", icon: "hand-ok.svg",
        desc: "기록한 날, 물, 끝낸 할 일 같은 숫자를 먼저 보여 줘요. 잘한 점부터 봐요." },
      { sel: ".pattern-card", title: "나만의 회복 패턴", icon: "hand-thumbs-up.svg",
        desc: "최근 60일 기록에서 나에게 잘 맞았던 것을 찾아 줘요." },
      { sel: "#ch-today", title: "그래프", icon: "hand-high-five-pink.svg",
        desc: "에너지와 기분, 챙기기, 할 일을 그래프로 이어 봤어요. 빈 날이 있어도 괜찮아요." },
      HELP
    ],
    share: [
      { sel: ".rp-tabs", title: "내 리포트 · 서로 토닥", icon: "hand-high-five.svg",
        desc: "두 탭으로 내 리포트와 서로 토닥을 오가요." },
      { sel: "#my-share", title: "내 리포트 공개", icon: "hand-palm.svg",
        desc: "공개하면 기록한 날 수·물·끝낸 할 일과 <b>작은 성공</b> 한 줄만 보여요. 기분과 메모는 보이지 않아요." },
      { sel: ".stories", title: "토닥 이야기", icon: "hand-heart-pink.svg",
        desc: "토닥토닥과 함께 작은 변화를 만든 사람들의 이야기예요. 응원을 보낼 수 있어요." },
      { sel: "#filters", title: "목표로 보기", icon: "hand-point-right.svg", pad: 6,
        desc: "나와 비슷한 목표를 가진 사람들의 리포트만 골라 볼 수 있어요." },
      { sel: "#peers", title: "다른 사람들의 리포트", icon: "hand-thumbs-up.svg",
        desc: "응원 버튼으로 하루에 한 사람당 한 번 응원을 보낼 수 있어요." },
      HELP
    ]
  };
  var PAGE = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  var STEPS = TOURS[PAGE] || [];
  var ICON = "assets/icons/";

  var css = document.createElement("style");
  css.textContent = [
    ".tour-block{position:fixed;inset:0;z-index:400}",
    ".tour-hole{position:fixed;z-index:401;border-radius:26px;pointer-events:none;",
    "box-shadow:0 0 0 4px rgba(255,255,255,.95),0 0 0 9999px rgba(14,32,56,.58);transition:all .35s cubic-bezier(.2,.9,.3,1)}",
    ".tour-tip{position:fixed;z-index:402;width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:20px 20px 16px;border-radius:24px;",
    "background:#fff;box-shadow:0 24px 60px rgba(7,40,90,.3);font-family:var(--font-body);transition:top .35s cubic-bezier(.2,.9,.3,1),left .35s cubic-bezier(.2,.9,.3,1),opacity .2s}",
    ".tour-tip .tt-top{display:flex;align-items:center;gap:10px;margin-bottom:8px}",
    ".tour-tip .tt-ic{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#ffd400;flex:none}",
    ".tour-tip .tt-ic img{width:64%;height:64%}",
    ".tour-tip .tt-step{font-size:12px;font-weight:800;color:#0791fe}",
    ".tour-tip h3{margin:0;font-size:19px;letter-spacing:-.01em;color:#231f20}",
    ".tour-tip p{margin:0 0 14px;font-size:14.5px;line-height:1.65;color:#4a5562}",
    ".tour-tip .tt-bar{height:5px;border-radius:9px;background:#e8f1fb;margin-bottom:14px;overflow:hidden}",
    ".tour-tip .tt-bar i{display:block;height:100%;background:#0791fe;border-radius:9px;transition:width .3s}",
    ".tour-tip .tt-btns{display:flex;align-items:center;gap:8px}",
    ".tour-tip .tt-skip{margin-right:auto;border:0;background:none;font:700 13px var(--font-body);color:#8a96a3;padding:8px 4px}",
    ".tour-tip .tt-btns .btn{min-height:42px;padding:0 18px;font-size:14px}",
    ".tour-tip::before{content:'';position:absolute;left:var(--ax,40px);width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:3px}",
    ".tour-tip.below::before{top:-7px}.tour-tip.above::before{bottom:-7px}",
    ".tour-tip.sheet::before{display:none}",
    "body.tour-on{overflow:hidden}",
    "@media (prefers-reduced-motion:reduce){.tour-hole,.tour-tip{transition:none}}"
  ].join("");
  document.head.appendChild(css);

  var block, hole, tip, i = 0, on = false, steps = [];
  function $(s, r) { return (r || document).querySelector(s); }

  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }

  function place() {
    if (!on) return;
    var s = steps[i], el = $(s.sel);
    var pad = s.pad != null ? s.pad : 10;
    var r = el.getBoundingClientRect();
    var radius = parseFloat(getComputedStyle(el).borderRadius) || 18;
    hole.style.left = (r.left - pad) + "px"; hole.style.top = (r.top - pad) + "px";
    hole.style.width = (r.width + pad * 2) + "px"; hole.style.height = (r.height + pad * 2) + "px";
    hole.style.borderRadius = Math.min(40, radius + pad) + "px";

    var W = innerWidth, H = innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight, gap = 18;
    tip.classList.remove("above", "below", "sheet");
    if (W < 640) {                                     // 휴대폰: 아래쪽 고정 카드
      var spaceBelow = H - (r.bottom + pad);
      tip.style.left = "12px";
      tip.style.top = (spaceBelow > th + 30 ? H - th - 16 : Math.max(12, r.top - pad - th - gap)) + "px";
      tip.classList.add("sheet");
      return;
    }
    var below = r.bottom + pad + gap + th < H - 8 || r.top - pad - gap - th < 8;
    var top = below ? r.bottom + pad + gap : r.top - pad - gap - th;
    top = Math.max(8, Math.min(H - th - 8, top));
    var cx = r.left + r.width / 2;
    var left = Math.max(12, Math.min(W - tw - 12, cx - tw / 2));
    tip.style.left = left + "px"; tip.style.top = top + "px";
    tip.style.setProperty("--ax", Math.max(22, Math.min(tw - 38, cx - left - 8)) + "px");
    tip.classList.add(below ? "below" : "above");
  }

  function render() {
    var s = steps[i];
    tip.innerHTML =
      '<div class="tt-top"><span class="tt-ic"><img src="' + ICON + s.icon + '" alt=""></span>' +
      '<div><span class="tt-step">사용 방법 ' + (i + 1) + " / " + steps.length + '</span><h3 id="tt-title">' + s.title + "</h3></div></div>" +
      "<p>" + s.desc + "</p>" +
      '<div class="tt-bar"><i style="width:' + ((i + 1) / steps.length * 100) + '%"></i></div>' +
      '<div class="tt-btns"><button type="button" class="tt-skip" data-t="end">건너뛰기</button>' +
      (i > 0 ? '<button type="button" class="btn btn-outline" data-t="prev">이전</button>' : "") +
      '<button type="button" class="btn btn-fill" data-t="next">' + (i < steps.length - 1 ? "다음" : "시작하기") + "</button></div>";
    var el = $(s.sel);
    var fixed = getComputedStyle(el).position === "fixed";
    if (!fixed) {
      var r = el.getBoundingClientRect();
      var want = innerWidth < 640 ? 90 : Math.max(90, (innerHeight - r.height) / 2 - 80);
      window.scrollTo({ top: Math.max(0, scrollY + r.top - want), behavior: "smooth" });
    }
    tip.style.opacity = "0";
    setTimeout(function () { place(); tip.style.opacity = "1"; var n = $('[data-t="next"]', tip); if (n) n.focus({ preventScroll: true }); }, fixed ? 30 : 420);
  }

  function end() {
    if (!on) return;
    on = false;
    document.body.classList.remove("tour-on");
    [block, hole, tip].forEach(function (x) { x.remove(); });
    removeEventListener("resize", place); removeEventListener("scroll", place, true);
    document.removeEventListener("keydown", key, true);
    markSeen();
    if (typeof TodakTour.onEnd === "function") TodakTour.onEnd();
  }
  function key(e) {
    if (e.key === "Escape") { e.stopPropagation(); end(); }
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  }
  function go(d) {
    var n = i + d;
    if (n < 0) return;
    if (n >= steps.length) { end(); return; }
    i = n; render();
  }

  function start() {
    if (on) return;
    steps = STEPS.filter(function (s) { return visible($(s.sel)); });
    if (!steps.length) return;
    on = true; i = 0;
    block = document.createElement("div"); block.className = "tour-block";
    hole = document.createElement("div"); hole.className = "tour-hole";
    tip = document.createElement("div"); tip.className = "tour-tip";
    tip.setAttribute("role", "dialog"); tip.setAttribute("aria-modal", "true"); tip.setAttribute("aria-labelledby", "tt-title");
    tip.setAttribute("data-no-click-sound", "");
    document.body.append(block, hole, tip);
    document.body.classList.add("tour-on");
    tip.addEventListener("click", function (e) {
      var t = e.target.closest("[data-t]"); if (!t) return;
      if (window.TodakCelebrate) TodakCelebrate.click("A1");
      var a = t.getAttribute("data-t");
      if (a === "next") go(1); else if (a === "prev") go(-1); else end();
    });
    addEventListener("resize", place); addEventListener("scroll", place, true);
    document.addEventListener("keydown", key, true);
    render();
  }

  /* ---------- 처음 들어온 페이지면 한 번 보여 주기 ---------- */
  function seenKey() { var u = window.TodakStore && TodakStore.currentUser && TodakStore.currentUser(); return u ? "todak-tour:" + u.email : null; }
  function seenMap() { try { return JSON.parse(localStorage.getItem(seenKey())) || {}; } catch (e) { return {}; } }
  function markSeen() { var k = seenKey(); if (!k) return; var m = seenMap(); m[PAGE] = 1; try { localStorage.setItem(k, JSON.stringify(m)); } catch (e) {} }

  /* ---------- '?' 버튼 (소리 버튼 위) ---------- */
  function helpButton() {
    if (!STEPS.length || document.getElementById("tour-btn")) return;
    var st = document.createElement("style");
    st.textContent =
      ".tour-btn{position:fixed;left:18px;bottom:76px;z-index:160;width:48px;height:48px;padding:0;display:grid;place-items:center;" +
      "border:2px solid var(--blue,#0791fe);border-radius:50%;background:rgba(255,255,255,.92);color:var(--blue,#0791fe);" +
      "font:800 22px/1 var(--font-body,inherit);box-shadow:0 6px 20px rgba(7,80,160,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);cursor:pointer;transition:transform .15s}" +
      ".tour-btn:hover{transform:translateY(-2px)}" +
      "body.auth-locked .tour-btn,body.sheet-locked .tour-btn{display:none}" +
      "@media (max-width:760px){.tour-btn{left:12px;bottom:64px;width:44px;height:44px;font-size:20px}body.flow-on .tour-btn{bottom:194px}}";
    document.head.appendChild(st);
    var b = document.createElement("button");
    b.type = "button"; b.id = "tour-btn"; b.className = "tour-btn";
    b.setAttribute("aria-label", "이 페이지 사용 방법 보기"); b.title = "사용 방법";
    b.textContent = "?";
    b.addEventListener("click", function () { start(); });
    document.body.appendChild(b);
  }

  window.TodakTour = { start: start, end: end, onEnd: null, page: PAGE };

  function boot() {
    helpButton();
    if (!STEPS.length || !seenKey()) return;
    var force = /[?&]tour=1/.test(location.search);
    if (PAGE === "main" && !force) return;               // 홈은 main.js가 처음 로그인 때 열어 줘요
    if (force || !seenMap()[PAGE]) setTimeout(function () {
      if (document.querySelector(".auth-overlay.is-open")) return;
      start();
    }, 1100);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
