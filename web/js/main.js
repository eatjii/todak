/* =========================================================
   로그인 후 메인: 인사, 프로필 메뉴, 작은 창(모달), 주간 리포트 요약
   ========================================================= */
(function () {
  var user = TodakStore.currentUser();
  if (!user) return;
  var ICON = "assets/icons/";

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function save(patch) { user = TodakStore.updateUser(user.email, patch) || user; paint(); }

  /* ---------- 프로필 사진 (아이콘 + 배경색) ---------- */
  var AVATAR_ICONS = [
    "hand-palm.svg", "hand-heart-pink.svg", "hand-index-one.svg", "hand-ok.svg", "hand-thumbs-up.svg", "hand-high-five-pink.svg",
    "hand-peace.svg", "hand-rock.svg", "hand-shaka.svg", "hand-gun.svg", "hand-crossed.svg", "hand-fist.svg",
    "hand-point-right.svg", "hand-clasp-pink.svg", "hand-high-five.svg", "point-up-green.svg", "point-up-yellow.svg", "symbol"
  ];
  var AVATAR_COLORS = [
    { v: "#ffd400", n: "진한 노랑" }, { v: "#fbde18", n: "노랑" }, { v: "#e6f3ff", n: "하늘" }, { v: "#0791fe", n: "파랑" },
    { v: "#fde3ec", n: "연분홍" }, { v: "#e3f4da", n: "연두" }, { v: "#d0e2ec", n: "회청" }, { v: "#ffffff", n: "흰색" }
  ];
  function iconSrc(name) { return name === "symbol" ? "assets/symbol-heart.png" : ICON + name; }
  function avatarOf(u) { return u.avatar || { icon: "hand-palm.svg", bg: "#ffd400" }; }
  function applyAvatar(el, av) {
    el.style.backgroundColor = av.bg;
    var img = el.querySelector("img");
    if (img) img.src = iconSrc(av.icon);
  }

  /* ---------- 토스트 ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------- 이름·인사·복약 상태 ---------- */
  function paint() {
    $$("[data-nick]").forEach(function (el) { el.textContent = user.nickname; });
    $$("[data-email]").forEach(function (el) { el.textContent = user.email; });
    $$("[data-avatar]").forEach(function (el) { applyAvatar(el, avatarOf(user)); });
    var h = new Date().getHours();
    var small = window.TodakSmall && TodakSmall.isOn(), night = h >= 22 || h < 5;
    var rest = window.TodakRest && TodakRest.isRest();
    // 큰 환영 문구 아래 두 줄 (상황에 따라 바뀌어요)
    var lines = rest
      ? (night ? ["💤 오늘은 쉬는 날이었어요", "푹 쉰 것도 나를 챙긴 거예요."] : ["💤 오늘은 쉬는 날이에요", "아무것도 하지 않아도 괜찮아요."])
      : small
      ? (night ? ["작은 하루였어도 잘 버텼어요", "이제 편하게 쉬어도 괜찮아요."] : ["🌱 오늘은 작은 하루 모드예요", "기능 하나만 눌러도 충분해요."])
      : night ? ["오늘 하루도 정말 수고했어요", "남은 시간은 편하게 쉬어도 괜찮아요."]
        : ["오늘은 어떤 작은 걸 해 볼까요?", "하나만 해도 충분해요. 버튼을 누르면 오늘의 나부터 차례로 이어져요."];
    $("#hero-sub").textContent = lines[0];
    $("#hero-desc").textContent = lines[1];
    fitName();
    var rt = $("#rest-toggle");
    if (rt) {
      rt.setAttribute("aria-checked", String(!!rest));
      $("#rest-sub").textContent = rest ? "켜져 있어요 · 기록이 비어도 괜찮아요" : "아무것도 안 해도 괜찮은 날";
    }
    var sdt = $("#sd-toggle");
    if (sdt) {
      sdt.setAttribute("aria-checked", String(!!small));
      $("#sd-sub").textContent = small ? "켜져 있어요 · 할 일 3개, 한 끼, 물 1잔" : "힘든 날엔 조금만 보여 드려요";
    }

    var on = !!(user.medication && user.medication.enabled);
    var tog = $("#med-toggle");
    tog.setAttribute("aria-checked", String(on));
    var times = on ? TodakMed.summary(user) : "";
    $("#med-sub").textContent = on ? "켜져 있어요" + (times ? " (" + times + ")" : "") : "꺼져 있어요";
    $("#care-desc").textContent = on ? "밥·물·잠·약을 챙겨요" : "밥·물·잠을 챙겨요";
  }

  /* ---------- 프로필 메뉴 ---------- */
  var btn = $("#profile-btn"), menu = $("#profile-menu");
  function openMenu(v) {
    menu.hidden = !v;
    btn.setAttribute("aria-expanded", String(v));
    if (v) setTimeout(function () { var f = $(".pm-item", menu); f && f.focus(); }, 30);
  }
  btn.addEventListener("click", function () { openMenu(menu.hidden); });
  document.addEventListener("click", function (e) {
    if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) openMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menu.hidden) { openMenu(false); btn.focus(); }
  });
  $$("[data-open]").forEach(function (b) {
    b.addEventListener("click", function () { openMenu(false); modals[b.getAttribute("data-open")](); });
  });
  $("#sd-toggle").addEventListener("click", function () {
    var next = !TodakSmall.isOn();
    TodakSmall.set(next);
    toast(next ? "작은 하루 모드를 켰어요. 오늘은 조금만 해도 충분해요." : "보통 모드로 돌아왔어요.");
  });
  document.addEventListener("todak:smallday", paint);
  $("#rest-toggle").addEventListener("click", function () {
    var next = !TodakRest.isRest();
    TodakRest.set(next);
    toast(next ? "오늘은 쉬는 날이에요. 푹 쉬어도 괜찮아요." : "쉬는 날을 취소했어요.");
  });

  /* 오랜만에 돌아오면: 밀린 기록 대신 반가운 인사 (3일 이상 안 들어왔을 때) */
  (function welcomeBack() {
    var KEY = "todak-visit:" + user.email, today = TodakRest.dayKey(), last = null;
    try { last = localStorage.getItem(KEY); localStorage.setItem(KEY, today); } catch (e) {}
    if (!last || last === today) return;
    function d(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
    var gap = Math.round((d(today) - d(last)) / 86400000);
    if (gap < 3) return;
    var box = document.createElement("div");
    box.className = "welcome-back";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "다시 와 줘서 반가워요");
    box.innerHTML = '<img src="assets/icons/hand-heart-pink.svg" alt="">' +
      "<div><b>다시 와 줘서 반가워요, " + user.nickname.replace(/[<>&]/g, "") + "님</b>" +
      "<p>" + gap + "일 만이에요. 그동안의 빈 기록은 신경 쓰지 않아도 돼요. 오늘 하나만, 아주 작은 것부터 해 볼까요?</p>" +
      '<div class="wb-btns"><a class="btn btn-fill small" href="today.html">오늘의 나 기록하기</a>' +
      '<button type="button" class="btn btn-ghost small wb-close">고마워요</button></div></div>';
    document.body.appendChild(box);
    requestAnimationFrame(function () { box.classList.add("show"); });
    box.querySelector(".wb-close").addEventListener("click", function () {
      box.classList.remove("show"); setTimeout(function () { box.remove(); }, 300);
    });
  })();

  $("#med-toggle").addEventListener("click", function () {
    var on = !(user.medication && user.medication.enabled);
    var m = user.medication || {};
    m.enabled = on;
    if (on && !m.times) m.times = TodakMed.times(user);
    save({ medication: m });
    toast(on ? "복약 기능을 켰어요. 알림 시간은 바로 아래에서 바꿀 수 있어요." : "복약 기능을 껐어요. 언제든 다시 켤 수 있어요.");
  });
  $$("[data-logout]").forEach(function (b) {
    b.addEventListener("click", function () {
      TodakStore.logout();
      location.href = "index.html";
    });
  });

  /* ---------- 작은 창(모달) ---------- */
  var overlay = document.createElement("div");
  overlay.className = "auth-overlay";
  overlay.innerHTML = '<div class="auth-card" role="dialog" aria-modal="true" aria-labelledby="m-title">' +
    '<button type="button" class="auth-close" aria-label="창 닫기">×</button><div class="m-body"></div></div>';
  document.body.appendChild(overlay);
  var mbody = $(".m-body", overlay), lastFocus = null, onClose = null;

  function badge(icon) {
    return '<div class="auth-badge"><img src="' + ICON + icon + '" alt=""></div>';
  }
  function openModal(html, mount, closeCb) {
    lastFocus = document.activeElement;
    mbody.innerHTML = html;
    overlay.classList.add("is-open");
    document.body.classList.add("auth-locked");
    onClose = closeCb || null;
    if (mount) mount(mbody);
    setTimeout(function () {
      var f = mbody.querySelector("input, button, a[href]");
      (f || $(".auth-close", overlay)).focus();
    }, 60);
  }
  function closeModal() {
    if (!overlay.classList.contains("is-open")) return;
    overlay.classList.remove("is-open");
    overlay.querySelector(".auth-card").classList.remove("wide");
    document.body.classList.remove("auth-locked");
    var cb = onClose; onClose = null;
    if (cb) cb();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeModal(); });
  $(".auth-close", overlay).addEventListener("click", closeModal);
  document.addEventListener("keydown", function (e) {
    if (!overlay.classList.contains("is-open")) return;
    if (e.key === "Escape") return closeModal();
    if (e.key !== "Tab") return;
    var f = $$("button, a[href], input", overlay.querySelector(".auth-card")).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });

  var NICK_A = ["느긋한", "포근한", "말랑한", "반짝이는", "다정한", "산뜻한", "동글동글", "졸린", "씩씩한", "보송한"];
  var NICK_B = ["고래", "구름", "감자", "햇살", "고양이", "토끼", "펭귄", "별님", "모찌", "도토리"];

  var GUIDE = [
    { icons: ["hand-ok.svg", "hand-clasp-pink.svg", "hand-index-one.svg"], title: "노란 동그라미 세 개", desc: "<b>오늘의 나</b>에서 기분을 체크하고, <b>챙기기</b>에서 식사·복약을 기록하고,<br><b>할 일 쪼개기</b>에서 큰 일을 작게 나눠요." },
    { icon: "hand-thumbs-up.svg", title: "타이머는 3분만 해도 성공", desc: "아래로 내리면 타이머가 있어요.<br>버튼 하나만 누르면 바로 시작해요. 중간에 멈춰도 괜찮아요." },
    { icon: "hand-high-five-pink.svg", title: "한 주를 돌아보는 리포트", desc: "기록이 모이면 이번 주 리포트에 쌓여요.<br>잘한 점부터 먼저 보여 드릴게요." },
    { icon: "hand-gun.svg", title: "설정은 언제든 프로필에서", desc: "오른쪽 맨 위 내 프로필을 누르면<br>프로필 사진, 복약 기능, 이 설명을 다시 볼 수 있어요." }
  ];

  var modals = {
    guide: function () {
      // 위치별 안내 투어가 있으면 그걸로 보여 줘요
      if (window.TodakTour && TodakTour.start) {
        TodakTour.onEnd = function () { if (!user.seenGuide) save({ seenGuide: true }); TodakTour.onEnd = null; };
        TodakTour.start();
        return;
      }
      var i = 0;
      openModal('<div class="guide-slide"></div>', function (root) {
        function render() {
          var g = GUIDE[i];
          var top = g.icons
            ? '<div class="auth-badge" style="visibility:hidden;height:8px;margin:0"></div><div class="guide-icons">' +
              g.icons.map(function (ic) { return '<span><img src="' + ICON + ic + '" alt=""></span>'; }).join("") + "</div>"
            : badge(g.icon);
          $(".guide-slide", root).innerHTML = top +
            '<span class="auth-step-label">사용설명 ' + (i + 1) + " / " + GUIDE.length + "</span>" +
            '<h2 class="auth-title" id="m-title">' + g.title + "</h2>" +
            '<p class="auth-desc">' + g.desc + "</p>" +
            '<div class="guide-dots">' + GUIDE.map(function (_, k) { return '<span class="' + (k === i ? "now" : "") + '"></span>'; }).join("") + "</div>" +
            '<div class="guide-nav">' +
            (i > 0 ? '<button type="button" class="btn btn-outline" data-g="prev">이전</button>' : "") +
            '<button type="button" class="btn btn-fill" data-g="next">' + (i < GUIDE.length - 1 ? "다음" : "시작하기") + "</button></div>";
          $('[data-g="next"]', root).focus();
        }
        root.addEventListener("click", function (e) {
          var g = e.target.getAttribute && e.target.getAttribute("data-g");
          if (g === "prev") { i--; render(); }
          if (g === "next") { if (i < GUIDE.length - 1) { i++; render(); } else closeModal(); }
        });
        render();
      }, function () {
        if (!user.seenGuide) save({ seenGuide: true });
      });
    },

    profile: function () {
      var av = { icon: avatarOf(user).icon, bg: avatarOf(user).bg };
      openModal(
        '<h2 class="auth-title" id="m-title" style="margin-top:8px">프로필 변경</h2>' +
        '<p class="auth-desc" style="margin-bottom:16px">마음에 드는 손 친구와 색을 골라 보세요.</p>' +
        '<div class="avatar-preview" id="pf-preview"><img src="" alt=""></div>' +
        '<form novalidate>' +
        '<p class="pick-label">프로필 사진</p>' +
        '<div class="icon-grid" role="group" aria-label="프로필 아이콘 고르기">' +
        AVATAR_ICONS.map(function (ic) {
          return '<button type="button" class="icon-opt" data-icon="' + ic + '" aria-pressed="' + (ic === av.icon) + '" aria-label="아이콘"><img src="' + iconSrc(ic) + '" alt=""></button>';
        }).join("") + "</div>" +
        '<p class="pick-label">배경색</p>' +
        '<div class="color-row" role="group" aria-label="배경색 고르기">' +
        AVATAR_COLORS.map(function (c) {
          return '<button type="button" class="color-opt" data-color="' + c.v + '" aria-pressed="' + (c.v === av.bg) + '" aria-label="' + c.n + '" title="' + c.n + '" style="background:' + c.v + '"></button>';
        }).join("") + "</div>" +
        '<div class="field" style="margin-top:18px"><label for="pf-nick">닉네임 <small>10자까지</small></label>' +
        '<div class="nick-row"><input type="text" id="pf-nick" maxlength="10" value="' + esc(user.nickname) + '">' +
        '<button type="button" class="btn btn-outline" id="pf-pick">추천 받기</button></div><p class="hint"></p></div>' +
        '<button class="btn btn-fill auth-submit" type="submit">저장하기</button></form>',
        function (root) {
          overlay.querySelector(".auth-card").classList.add("wide");
          var preview = $("#pf-preview", root), inp = $("#pf-nick", root);
          function refresh() {
            applyAvatar(preview, av);
            $$(".icon-opt", root).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-icon") === av.icon)); });
            $$(".color-opt", root).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-color") === av.bg)); });
          }
          root.addEventListener("click", function (e) {
            var ic = e.target.closest && e.target.closest("[data-icon]");
            var co = e.target.closest && e.target.closest("[data-color]");
            if (ic) { av.icon = ic.getAttribute("data-icon"); refresh(); }
            if (co) { av.bg = co.getAttribute("data-color"); refresh(); }
          });
          $("#pf-pick", root).addEventListener("click", function () {
            inp.value = NICK_A[Math.floor(Math.random() * NICK_A.length)] + " " + NICK_B[Math.floor(Math.random() * NICK_B.length)];
            inp.focus();
          });
          $("form", root).addEventListener("submit", function (e) {
            e.preventDefault();
            var v = inp.value.trim();
            if (!v) {
              inp.closest(".field").classList.add("has-error");
              $(".hint", root).textContent = "한 글자 이상 적어 주세요.";
              return;
            }
            save({ nickname: v, avatar: av });
            closeModal();
            toast("프로필을 바꿨어요. 잘 어울려요!");
          });
          refresh();
        });
    },

    med: function () {
      var m = user.medication || {};
      openModal(badge("hand-clasp-pink.svg") +
        '<h2 class="auth-title" id="m-title">복약 알림 설정</h2>' +
        '<p class="auth-desc">약 먹는 시간은 사람마다 달라요.<br>내 시간에 맞게 이름과 시간을 정해 주세요.</p>' +
        '<form novalidate>' +
        '<button type="button" class="choice" id="md-on" aria-pressed="' + (!!m.enabled) + '"><img src="' + ICON + 'hand-thumbs-up.svg" alt=""><div><b>복약 기능 사용하기</b><span id="md-on-sub">' + (m.enabled ? "켜져 있어요" : "꺼져 있어요") + "</span></div></button>" +
        '<div id="md-times" style="margin-top:16px"' + (m.enabled ? "" : " hidden") + '>' + TodakMed.editorHTML(TodakMed.times(user)) + "</div>" +
        '<p class="reassure">복약 기록은 나만 볼 수 있어요. 한 번 놓쳐도 괜찮아요.</p>' +
        '<button class="btn btn-fill auth-submit" type="submit">저장하기</button></form>',
        function (root) {
          overlay.querySelector(".auth-card").classList.add("wide");
          var on = !!m.enabled, b = $("#md-on", root);
          var editor = TodakMed.bind($("#md-times", root));
          b.addEventListener("click", function () {
            on = !on;
            b.setAttribute("aria-pressed", String(on));
            $("#md-on-sub", root).textContent = on ? "켜져 있어요" : "꺼져 있어요";
            $("#md-times", root).hidden = !on;
          });
          $("form", root).addEventListener("submit", function (e) {
            e.preventDefault();
            save({ medication: { enabled: on, times: editor.read() } });
            closeModal();
            toast(on ? "복약 시간을 저장했어요." : "복약 기능을 껐어요. 언제든 다시 켤 수 있어요.");
          });
        });
    },

    help: function () {
      openModal(badge("hand-heart-pink.svg") +
        '<h2 class="auth-title" id="m-title">혼자 버티지 않아도 돼요</h2>' +
        '<p class="auth-desc">마음이 많이 힘들 때는 이야기를 들어 줄 사람이 있어요.<br>전화는 24시간 언제든 받아요.</p>' +
        '<ul class="help-list">' +
        '<li><a href="tel:109"><span class="num">109</span><span><b>자살예방 상담전화</b><small>24시간 · 카카오톡 채널 ‘마들랜’ 상담도 있어요</small></span></a></li>' +
        '<li><a href="tel:15770199"><span class="num" style="font-size:20px">1577-0199</span><span><b>정신건강 상담전화</b><small>24시간 · 우울·불안 등 마음 건강 상담</small></span></a></li>' +
        '<li><a href="tel:119"><span class="num">119</span><span><b>지금 위험한 상황이라면</b><small>응급 상황은 바로 119에 연락해 주세요</small></span></a></li>' +
        "</ul>", null);
    }
  };

  /* ---------- 주간 리포트 요약 ---------- */
  var DAYS = ["월", "화", "수", "목", "금", "토", "일"];
  /* ---------- 날짜 도우미 ---------- */
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function careKey(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function parseYmd(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function dow(d) { return (d.getDay() + 6) % 7; }
  function weekStart(d) { return addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -dow(d)); }

  /* ---------- 큰 이름 줄이 화면을 넘지 않게 ---------- */
  function fitName() {
    var el = $(".nx-l2");
    if (!el) return;
    el.style.fontSize = "";
    if (window.innerWidth < 900) { $(".nx-hero").classList.remove("name-short"); return; }
    var max = el.parentNode.parentNode.clientWidth * 0.86;
    var fs = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > max && fs > 40) { fs -= 4; el.style.fontSize = fs + "px"; }
    // 이름이 짧으면(예: 게스트) 하이파이브 캐릭터를 화면 가운데로
    var hero = $(".nx-hero"), hr = hero.getBoundingClientRect(), lr = el.getBoundingClientRect();
    var short = lr.left - hr.left > hr.width * 0.5, ch = $("#hero-char");
    hero.classList.toggle("name-short", short);
    ch.style.left = "";
    if (short) {
      // 가운데에 두되, 이름 글자와 겹치지 않게 이름 바로 왼쪽까지만
      var cw = ch.getBoundingClientRect().width, center = (hr.width - cw) / 2;
      ch.style.left = Math.max(0, Math.min(center, lr.left - hr.left - cw - 12)) + "px";
    }
  }
  window.addEventListener("resize", fitName);
  // 글꼴이 다 불러와진 뒤 한 번 더 맞추고 나서 캐릭터를 보여 줌
  function placeChar() { fitName(); $("#hero-char").classList.add("is-placed"); }
  if (document.fonts && document.fonts.ready) {
    var placed = false, once = function () { if (!placed) { placed = true; placeChar(); } };
    document.fonts.ready.then(once); setTimeout(once, 1200);
  } else placeChar();

  /* ---------- 할 일 쪼개기 저장소 (tasks.js와 같은 형식) ---------- */
  var TKEY = "todak-tasks:" + user.email;
  function loadTasks() {
    var db = null;
    try { db = JSON.parse(localStorage.getItem(TKEY)); } catch (e) {}
    db = db && db.items ? db : { items: [] };
    ["done", "moved", "steps", "dismiss", "carried"].forEach(function (k) { db[k] = db[k] || {}; });
    return db;
  }
  function saveTasks(db) { try { localStorage.setItem(TKEY, JSON.stringify(db)); } catch (e) {} }
  function occursOn(it, s) {
    if (!it.date || s < it.date) return false;
    var r = it.repeat || { kind: "none" };
    if (r.until && s > r.until) return false;
    var d = parseYmd(s), st = parseYmd(it.date);
    switch (r.kind) {
      case "daily": return true;
      case "weekdays": return dow(d) < 5;
      case "weekly": return (r.days && r.days.length ? r.days : [dow(st)]).indexOf(dow(d)) >= 0;
      case "monthly": return d.getDate() === st.getDate();
      default: return s === it.date;
    }
  }

  /* ---------- 이번 주 생활 리포트: 에너지 + 끝낸 할 일 (선 그래프) ---------- */
  function renderReport() {
    // 최근 7일 (오늘이 맨 오른쪽): 월요일에도 그래프가 비지 않아요
    var base = new Date(Date.now() - 5 * 3600 * 1000);
    base = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    var start = addDays(base, -6), todayI = 6;
    var slots = {};
    TodakStore.events("mood").forEach(function (e) { if (e.day && e.energy) (slots[e.day] = slots[e.day] || {})[e.slot] = e.energy; });
    var db = loadTasks(), doneBy = {};
    Object.keys(db.done).forEach(function (k) {
      var it = db.items.filter(function (x) { return x.id === k.split("@")[0]; })[0];
      if (it && it.type !== "event") doneBy[k.split("@")[1]] = (doneBy[k.split("@")[1]] || 0) + 1;
    });
    var energy = [], done = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i), sl = slots[careKey(d)];
      var v = sl ? Object.keys(sl).map(function (k) { return sl[k]; }) : [];
      energy.push(i > todayI ? null : v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null);
      done.push(i > todayI ? null : doneBy[ymd(d)] || 0);
    }
    var maxDone = Math.max(4, Math.max.apply(null, done.map(function (x) { return x || 0; })));
    var W = 336, L = 12, R = 12, T = 12, B = 104, col = (W - L - R) / 7;
    function x(i) { return L + col * (i + .5); }
    function yE(v) { return B - (v / 5) * (B - T); }
    function yD(v) { return B - (v / maxDone) * (B - T); }
    function line(arr, y, color) {
      var dd = "", pen = false, dots = "";
      arr.forEach(function (v, i) {
        if (v == null) { pen = false; return; }
        dd += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); pen = true;
        dots += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="4.5" fill="' + color + '" stroke="#fff" stroke-width="2"/>';
      });
      return (dd ? '<path d="' + dd + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' : "") + dots;
    }
    var hasE = energy.some(function (v) { return v != null; }), hasD = done.some(function (v) { return v; });
    var svg = '<svg viewBox="0 0 ' + W + ' 130" role="img" aria-label="최근 7일 에너지와 끝낸 할 일">' +
      '<g stroke="#e9eff5" stroke-width="1"><line x1="' + L + '" x2="' + (W - R) + '" y1="' + T + '" y2="' + T + '"/><line x1="' + L + '" x2="' + (W - R) + '" y1="' + ((T + B) / 2) + '" y2="' + ((T + B) / 2) + '"/></g>' +
      '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + B + '" y2="' + B + '" stroke="#cfd9e3" stroke-width="1.5"/>' +
      '<rect x="' + (L + col * todayI + 3) + '" y="4" width="' + (col - 6) + '" height="' + (B - 2) + '" rx="10" fill="#eaf4ff"/>' +
      (hasD ? line(done, yD, "#e0558a") : "") + (hasE ? line(energy, yE, "#0791fe") : "") +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        var n = DAYS[dow(addDays(start, i))];
        return '<text x="' + x(i).toFixed(1) + '" y="123" text-anchor="middle" font-size="12" font-weight="700" fill="' + (i === todayI ? "#0570c9" : "#5b6470") + '">' + (i === todayI ? "오늘" : n) + "</text>";
      }).join("") +
      (!hasE && !hasD ? '<text class="nx-week-empty" x="' + (W / 2) + '" y="' + ((T + B) / 2 + 4) + '" text-anchor="middle">기록이 쌓이면 여기에 선이 그려져요</text>' : "") +
      "</svg>";
    $("#week-line").innerHTML = svg;
  }

  /* ---------- 오늘의 할 일 ---------- */
  function renderTodos() {
    var db = loadTasks(), today = ymd(new Date());
    var list = db.items.filter(function (it) { return occursOn(it, today) && !db.moved[it.id + "@" + today]; })
      .map(function (it) { return { it: it, key: it.id + "@" + today, done: !!db.done[it.id + "@" + today] }; })
      .sort(function (a, b) {
        var ta = a.it.anytime ? "99" : a.it.time || "99", tb = b.it.anytime ? "99" : b.it.time || "99";
        return ta.localeCompare(tb);
      });
    var KIND = { event: "일정", task: "과제", daily: "일상" };
    var shown = list.slice(0, 4);
    $("#todo-count").textContent = list.filter(function (o) { return o.done; }).length + "/" + list.length;
    // 오늘 할 일을 모두 끝내면 손 캐릭터가 '오케이'로 바뀌어요
    var allDone = list.length > 0 && list.every(function (o) { return o.done; });
    var peek = $(".nx-todo .nx-peek");
    if (peek && peek.classList.contains("is-ok") !== allDone) {
      var first = !peek.hasAttribute("data-ready");
      peek.classList.toggle("is-ok", allDone);
      peek.src = "assets/chars/" + (allDone ? "char-ok.svg" : "char-one.svg");
      peek.classList.remove("is-pop");
      if (!first && allDone) { void peek.offsetWidth; peek.classList.add("is-pop"); }
    }
    if (peek) peek.setAttribute("data-ready", "");
    $("#todo-list").innerHTML = !list.length
      ? '<li class="nx-todo-empty">오늘은 아직 할 일이 없어요. 아주 작은 것 하나만 적어 볼까요?</li>'
      : shown.map(function (o, i) {
        var id = "td-" + i;
        return '<li class="' + (o.done ? "done" : "") + '"><input type="checkbox" id="' + id + '" data-key="' + esc(o.key) + '"' + (o.done ? " checked" : "") + ">" +
          '<label for="' + id + '">' + esc(o.it.title) + (o.it.time && !o.it.anytime ? ' <span class="time">' + esc(o.it.time) + "</span>" : "") + "</label>" +
          '<span class="nx-kind ' + (o.it.type || "task") + '">' + (KIND[o.it.type] || "과제") + "</span></li>";
      }).join("") + (list.length > 4 ? '<li class="nx-todo-more" style="background:none;padding:0 4px">그 밖에 ' + (list.length - 4) + "개 더 있어요</li>" : "");
  }
  $("#todo-list").addEventListener("change", function (e) {
    var cb = e.target.closest("input[data-key]");
    if (!cb) return;
    var db = loadTasks(), key = cb.getAttribute("data-key");
    var it = db.items.filter(function (x) { return x.id === key.split("@")[0]; })[0];
    if (cb.checked) {
      db.done[key] = 1;
      if (window.TodakCelebrate) {
        var today = ymd(new Date());
        var all = db.items.filter(function (x) { return occursOn(x, today) && !db.moved[x.id + "@" + today]; });
        if (all.length && all.every(function (x) { return db.done[x.id + "@" + today]; })) { TodakCelebrate.big(); var allDone = true; }
        else TodakCelebrate.small(cb);
      }
      if (it && it.type !== "event") TodakStore.log("taskDone", { title: it.title, type: it.type });
      toast(allDone ? "👏 모두 끝냈어요! 오늘 정말 잘했어요." : ["해냈어요! 잘했어요.", "하나 끝! 멋져요.", "체크 완료. 오늘도 한 걸음 나아갔어요."][Math.floor(Math.random() * 3)]);
    } else { delete db.done[key]; if (window.TodakCelebrate) TodakCelebrate.click("A1"); }
    saveTasks(db); renderTodos(); renderReport();
  });
  $("#todo-add-btn").addEventListener("click", function () {
    if (window.TodakTaskEditor) {
      TodakTaskEditor.open({
        date: ymd(new Date()),
        onSaved: function (it) {
          renderTodos(); renderReport();
          if (typeof renderFeatStatus === "function") renderFeatStatus();
          toast(it.date === ymd(new Date()) ? "‘" + it.title + "’ 오늘 할 일에 넣었어요." : "‘" + it.title + "’ 추가했어요. 그날 할 일에서 볼 수 있어요.");
        }
      });
      return;
    }
    var f = $("#todo-add"); f.hidden = !f.hidden;
    if (!f.hidden) $("#todo-input").focus();
  });
  $("#todo-add").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("#todo-input").value.trim();
    if (!t) { $("#todo-input").focus(); return; }
    var db = loadTasks();
    db.items.push({ id: "i" + Date.now().toString(36), type: "task", title: t, date: ymd(new Date()), time: "", anytime: true, repeat: { kind: "none" }, steps: [] });
    saveTasks(db);
    $("#todo-input").value = ""; $("#todo-add").hidden = true;
    renderTodos();
    toast("오늘 할 일에 넣었어요. 하나씩이면 충분해요.");
  });

  /* ---------- 다른 페이지에서 main.html#help / #guide / #profile 로 오면 그 창을 열어 줌 ---------- */
  (function () {
    var h = location.hash.replace("#", "");
    if (modals[h] && /^(help|guide|profile)$/.test(h)) setTimeout(function () { modals[h](); }, 300);
  })();

  /* ---------- 주요 기능 메뉴 ---------- */
  var fbtn = $("#feat-btn"), fmenu = $("#feat-menu");
  function openFeat(v) { fmenu.hidden = !v; fbtn.setAttribute("aria-expanded", String(v)); }
  fbtn.addEventListener("click", function (e) { e.stopPropagation(); openFeat(fmenu.hidden); });
  document.addEventListener("click", function (e) { if (!fmenu.hidden && !e.target.closest(".nx-drop")) openFeat(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !fmenu.hidden) { openFeat(false); fbtn.focus(); } });

  /* ---------- 시작해 볼까요 → 세 가지 기능 ---------- */
  var cheer = 0;
  $("#go-btn").addEventListener("click", function () {
    var c = $("#hero-char"); cheer++;
    c.classList.remove("cheer-a", "cheer-b"); void c.offsetWidth;
    c.classList.add(cheer % 2 ? "cheer-a" : "cheer-b");
    try { sessionStorage.setItem("todak-flow", "1"); } catch (e) {}
    setTimeout(function () { location.href = "today.html?flow=1"; }, 250);
  });

  /* ---------- 눈 창: 마우스를 따라보고, 가까이 오면 시간과 날짜 ---------- */
  (function eyes() {
    var win = $("#eye-win"), pupils = $$(".nx-pupil");
    var d = new Date(), DN = ["일", "월", "화", "수", "목", "금", "토"];
    $("#today-date").textContent = (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + DN[d.getDay()] + "요일";
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function look(cx, cy) {
      var r = win.getBoundingClientRect();
      var dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      var dist = Math.hypot(dx, dy) || 1, k = Math.min(1, dist / 260), s = r.height / 136;
      if (!reduce) pupils.forEach(function (p) { p.style.transform = "translate(" + (dx / dist * 9 * k * s).toFixed(1) + "px," + (dy / dist * 12 * k * s).toFixed(1) + "px)"; });
      var near = Math.abs(dx) < r.width / 2 + 70 && Math.abs(dy) < r.height / 2 + 60;
      win.classList.toggle("is-near", near);
    }
    document.addEventListener("pointermove", function (e) { if (e.pointerType !== "touch") look(e.clientX, e.clientY); });
    document.addEventListener("pointerleave", function () { win.classList.remove("is-near"); });
    // 터치 화면: 눈 창을 누르면 시계와 눈이 바뀌어요
    win.addEventListener("click", function () { win.classList.toggle("is-near"); });
  })();

  /* ---------- 서로 토닥토닥: 게스트에게는 예시를 보여 줘요 ---------- */
  function paintStars(el, v) {
    $$("#" + el + " i").forEach(function (i, n) { i.className = v >= n + .75 ? "on" : v >= n + .25 ? "half" : ""; });
  }
  function appRating() {          // 최근 7일: 기분 기록 · 두 끼 이상 · 물 4잔 이상 · 6시간 이상 잠 (쉬는 날은 만점)
    var map = {}, now = new Date(Date.now() - 5 * 3600 * 1000), tot = 0, n = 0;
    ["mood", "meal", "water", "sleep", "rest"].forEach(function (t) {
      TodakStore.events(t).forEach(function (e) { if (e.day) (map[e.day] = map[e.day] || []).push(e); });
    });
    for (var i = 1; i <= 7; i++) {
      var k = careKey(addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), -i)), list = map[k] || [];
      if (list.some(function (e) { return e.type === "rest" && e.on; })) { tot += 1; n++; continue; }
      if (!list.length) continue;
      var meals = {}, water = 0, sleep = 0, mood = false;
      list.forEach(function (e) {
        if (e.type === "meal") meals[e.slot] = e.done;
        if (e.type === "water") water = e.cups;
        if (e.type === "sleep") sleep = e.hours;
        if (e.type === "mood") mood = true;
      });
      var m = Object.keys(meals).filter(function (s) { return meals[s]; }).length;
      tot += ((mood ? 1 : 0) + (m >= 2 ? 1 : 0) + (water >= 4 ? 1 : 0) + (sleep >= 6 ? 1 : 0)) / 4; n++;
    }
    return n >= 3 ? Math.round(tot / 7 * 50) / 10 : null;
  }
  function renderCheer() {
    var guest = TodakStore.isGuestId && TodakStore.isGuestId(user.email) && window.TodakGuestDemo;
    if (!guest) return;
    var G = TodakGuestDemo;
    $("#cheer-chip").textContent = "체험용 예시";
    $("#rate-other").textContent = G.rating.score.toFixed(1);
    paintStars("stars-other", G.rating.score);
    $("#note-other").textContent = G.rating.count + "명이 남긴 평가";
    var a = appRating();
    if (a != null) {
      $("#rate-app").textContent = a.toFixed(1);
      paintStars("stars-app", a);
      $("#note-app").textContent = "지난 7일 기록을 바탕으로 매겼어요";
    }
    $("#cheer-list").innerHTML = G.cheers.map(function (c) {
      return '<li class="nx-cheer-msg"><span class="nx-cheer-av"><img src="assets/chars/' + c.char + '.svg" alt="" /></span>' +
        '<span class="nx-cheer-txt">“' + esc(c.text) + '”</span><span class="nx-cheer-nick">' + esc(c.nick) + "</span></li>";
    }).join("");
  }

  /* ---------- 서로 토닥토닥: 평가 숨기기 / 보기 (내 브라우저에 기억) ---------- */
  var RATE_KEY = "todak-hide-rates:" + user.email;
  function setRatesHidden(h) {
    $("#rates").hidden = h;
    var b = $("#rate-toggle");
    b.setAttribute("aria-pressed", String(h));
    b.textContent = h ? "평가 보기" : "평가 숨기기";
    try { h ? localStorage.setItem(RATE_KEY, "1") : localStorage.removeItem(RATE_KEY); } catch (e) {}
  }
  $("#rate-toggle").addEventListener("click", function () { setRatesHidden(!$("#rates").hidden); });
  setRatesHidden((function () { try { return localStorage.getItem(RATE_KEY) === "1"; } catch (e) { return false; } })());

  /* ---------- 주요 기능 버튼: 오늘 기록 상태 ---------- */
  function renderFeatStatus() {
    var d = new Date(Date.now() - 5 * 3600 * 1000), day = careKey(d);   // 토닥 하루는 새벽 5시에 시작
    function setStat(id, text, done) {
      var el = $("#" + id); if (!el) return;
      el.textContent = text; el.classList.toggle("done", !!done);
    }
    var mood = TodakStore.events("mood").filter(function (e) { return e.day === day; });
    setStat("fs-today", mood.length ? "✓ 기록했어요" : "아직이에요", mood.length);
    var meals = {}, cups = 0;
    TodakStore.events("meal").forEach(function (e) { if (e.day === day) meals[e.slot] = e.done; });
    TodakStore.events("water").forEach(function (e) { if (e.day === day) cups = e.cups; });
    var m = Object.keys(meals).filter(function (k) { return meals[k]; }).length;
    setStat("fs-care", m || cups ? m + "끼 · 물 " + cups + "잔" : "아직이에요", m || cups);
    var db = loadTasks(), today = ymd(new Date());
    var list = db.items.filter(function (it) { return occursOn(it, today) && !db.moved[it.id + "@" + today]; });
    var n = list.filter(function (it) { return db.done[it.id + "@" + today]; }).length;
    setStat("fs-tasks", list.length ? n + " / " + list.length + "개 완료" : "할 일 없음", list.length && n === list.length);
  }
  $("#todo-list").addEventListener("change", function () { setTimeout(renderFeatStatus, 0); });

  paint();
  renderReport();
  renderTodos();
  renderFeatStatus();
  renderCheer();
  if (!user.seenGuide) setTimeout(function () { modals.guide(); }, 700);

  window.TodakMain = { toast: toast, renderReport: renderReport };
})();
