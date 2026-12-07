/* 토닥토닥 — 토닥이와 이야기
   - 버튼으로만: 지금 바로 쓸 수 있어요. 고른 답이 오늘의 나·챙기기 기록으로 저장돼요.
   - 편하게 말하기: 토닥이(AI)가 연결되기 전이라 예시 대화로 미리 보여 줘요.
   오른쪽 칸(오늘 채운 기록, 토닥 타임까지)은 실제 기록으로 채워요. */
(function () {
  var user = TodakStore.currentUser();
  if (!user) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var toastT;
  function toast(m) {
    var t = $("#toast"); if (!t) return;
    t.textContent = m; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  /* ---------- 이름·프로필 ---------- */
  var ICON = "assets/icons/";
  var av = user.avatar || { icon: "hand-palm.svg", bg: "#ffd400" };
  $$("[data-nick]").forEach(function (el) { el.textContent = user.nickname; });
  $$("[data-avatar]").forEach(function (el) {
    el.style.backgroundColor = av.bg;
    var img = el.querySelector("img");
    if (img) img.src = av.icon === "symbol" ? "assets/symbol-heart.png" : ICON + av.icon;
  });

  /* ---------- 상단 메뉴 ---------- */
  var fbtn = $("#feat-btn"), fmenu = $("#feat-menu");
  function openFeat(v) { fmenu.hidden = !v; fbtn.setAttribute("aria-expanded", String(v)); }
  fbtn.addEventListener("click", function (e) { e.stopPropagation(); openFeat(fmenu.hidden); });
  document.addEventListener("click", function (e) { if (!fmenu.hidden && !e.target.closest(".nx-drop")) openFeat(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !fmenu.hidden) { openFeat(false); fbtn.focus(); } });
  $$("[data-logout]").forEach(function (b) {
    b.addEventListener("click", function () { TodakStore.logout(); location.href = "index.html"; });
  });

  /* ---------- 날짜 (토닥 하루는 새벽 5시에 시작) ---------- */
  function careDate(d) { return new Date((d || new Date()).getTime() - 5 * 3600 * 1000); }
  function careKey(d) { d = careDate(d); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function isoKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  var now = new Date(), cd = careDate(now), DAY = careKey(now);
  var WD = ["일", "월", "화", "수", "목", "금", "토"];
  var H = now.getHours() < 5 ? now.getHours() + 24 : now.getHours();
  var SLOT = H < 11 ? { k: "morning", n: "아침" } : H < 16 ? { k: "lunch", n: "점심" } : H < 21 ? { k: "evening", n: "저녁" } : { k: "night", n: "밤" };
  $("#ch-date").textContent = (cd.getMonth() + 1) + "월 " + cd.getDate() + "일 " + WD[cd.getDay()] + "요일 · " + SLOT.n + " 체크";
  $("#rec-date").textContent = (cd.getMonth() + 1) + "/" + cd.getDate();

  /* ---------- 기록 읽기 ---------- */
  function latestToday(type) {
    var r = null;
    TodakStore.events(type).forEach(function (e) { if (e.day === DAY) r = e; });
    return r;
  }
  function mealsToday() {
    var m = {};
    TodakStore.events("meal").forEach(function (e) { if (e.day === DAY) m[e.slot] = e; });
    return m;
  }
  function cupsToday() { var w = latestToday("water"); return w ? w.cups : 0; }
  function tasksDb() {
    var db = { done: {} };
    try { db = JSON.parse(localStorage.getItem("todak-tasks:" + user.email)) || db; } catch (e) {}
    return db.done || {};
  }
  function doneOn(done, iso) { var t = "@" + iso; return Object.keys(done).filter(function (k) { return k.slice(-t.length) === t; }).length; }

  /* ---------- 오른쪽: 오늘 채운 기록 + 토닥 타임까지 ---------- */
  function setRec(id, text) {
    var li = $("#" + id), b = $("b", li);
    if (text) { b.textContent = text; li.classList.remove("todo"); }
    else { b.textContent = "아직이에요"; li.classList.add("todo"); }
  }
  function moodName(v) { var m = window.TodakWeather && TodakWeather.MOODS[v - 1]; return m ? m.name : ""; }
  function paintSide() {
    var mood = latestToday("mood");
    setRec("rec-mood", mood ? (moodName(mood.weather) ? moodName(mood.weather) + " · " : "") + "에너지 " + mood.energy + "/5" : "");
    var sleep = latestToday("sleep");
    setRec("rec-sleep", sleep ? sleep.hours + "시간" : "");
    var ms = mealsToday(), meals = Object.keys(ms).filter(function (k) { return ms[k].done; }).length, cups = cupsToday();
    setRec("rec-meal", meals || cups ? meals + "끼 · 물 " + cups + "잔" : "");
    var done = tasksDb(), todayDone = doneOn(done, isoKey(now));
    setRec("rec-task", todayDone ? todayDone + "개" : "");

    var recDays = {};
    ["mood", "meal", "water", "sleep", "med", "rest"].forEach(function (t) {
      TodakStore.events(t).forEach(function (e) {
        if (!e.day) return;
        if (t === "meal" && !e.done) return;
        if (t === "water" && !(e.cups > 0)) return;
        if (t === "rest" && !e.on) return;
        recDays[e.day] = 1;
      });
    });
    var days = 0;
    for (var i = 0; i < 14; i++) if (recDays[careKey(new Date(now.getTime() - i * 86400000))]) days++;
    var weekDone = 0, dow = (now.getDay() + 6) % 7;
    for (var j = 0; j <= dow; j++) weekDone += doneOn(done, isoKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - j)));
    var need = Math.max(0, 7 - days), shown = Math.min(days, 7), tasksOk = weekDone >= 3;
    var meter = $("#tt-meter");
    meter.setAttribute("aria-valuenow", String(shown));
    $("i", meter).style.width = Math.round(shown / 7 * 100) + "%";
    $("#tt-text").innerHTML = "최근 14일 중 <b>" + days + "일</b> 기록했어요. " +
      (need ? "<b>" + need + "일</b>만 더 기록하면" : "기록 조건은 채웠어요!") +
      (need || !tasksOk ? " 비슷한 목표를 가진 친구와 15분 이야기할 수 있어요." : " 토닥 타임이 열리면 알려 드릴게요.");
    $("#tt-task").textContent = (tasksOk ? "✓" : "🔒") + " 할 일 이번 주 " + Math.min(weekDone, 3) + "/3개 완료";
    paintTab(need ? need + "일 남음" : !tasksOk ? "할 일 " + (3 - weekDone) + "개 남음" : "");
  }
  /* 위쪽 '토닥 타임' 탭 (미리 보기용으로 ?tt=lock|open|live 도 받아요) */
  function paintTab(lockLeft) {
    if (!window.TodakTalkTabs) return;
    var force = (location.search.match(/[?&]tt=(\w+)/) || [])[1];
    if (force === "live" && !TodakTalkTabs.endAt()) TodakTalkTabs.start(12 * 60 * 1000 + 30 * 1000);
    if (force === "lock") return TodakTalkTabs.paint({ kind: "lock", left: "2일 남음" });
    if (force === "open") return TodakTalkTabs.paint({ kind: "open" });
    TodakTalkTabs.paint(lockLeft ? { kind: "lock", left: lockLeft } : { kind: "open" });
  }
  paintSide();

  /* =========================================================
     대화 방식: 버튼으로만 ↔ 편하게 말하기(미리 보기)
     ========================================================= */
  var MODE_KEY = "todak-chat-mode";
  function setMode(m) {
    $$(".ch-mode [data-mode]").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-mode") === m)); });
    $("#btn-log").hidden = m !== "button";
    $("#choices").hidden = m !== "button";
    $("#talk-log").hidden = m !== "talk";
    $("#talk-foot").hidden = m !== "talk";
    $("#ch-sub").textContent = m === "button"
      ? "버튼만 눌러도 오늘 기록이 바로 채워져요."
      : "토닥이(AI)가 연결되면 말로 편하게 기록할 수 있어요.";
    try { localStorage.setItem(MODE_KEY, m); } catch (e) {}
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-mode]");
    if (b) setMode(b.getAttribute("data-mode"));
  });
  // 미리 보기 속 버튼은 아직 동작하지 않아요
  $$("#talk-log .acts button, #talk-foot button").forEach(function (b) {
    b.setAttribute("aria-disabled", "true"); b.title = "토닥이(AI)가 연결되면 쓸 수 있어요";
    b.addEventListener("click", function () { toast("편하게 말하기는 준비 중이에요. 지금은 '버튼으로만'으로 기록할 수 있어요."); });
  });
  setMode("talk");

  /* =========================================================
     버튼으로만: 토닥이가 묻고, 버튼으로 답해요
     ========================================================= */
  var log = $("#btn-log"), box = $("#choices");
  var ENERGY = ["방전 직전", "누워 있고 싶음", "시동 거는 중", "제법 여유", "활력 넘침"];
  var FOCUS = ["멍해요", "흐릿해요", "보통이에요", "잘 돼요", "아주 맑아요"];
  var MEALS = [{ k: "breakfast", n: "아침" }, { k: "lunch", n: "점심" }, { k: "dinner", n: "저녁" }];
  var QUAL = { good: "푹 잤어요", ok: "그럭저럭", bad: "뒤척였어요" };
  var st = {};

  function hhmm() { var d = new Date(); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function scrollDown() {
    var inner = getComputedStyle(log).overflowY === "auto";
    if (inner) log.scrollTo({ top: log.scrollHeight, behavior: "smooth" });
    else { var last = log.lastElementChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  }
  function ai(html) {
    var d = document.createElement("div");
    d.className = "msg ai";
    d.innerHTML = '<span class="av"><img src="assets/symbol-heart.png" alt="토닥이" /></span><div class="bub">' + html + "</div><time>" + hhmm() + "</time>";
    log.appendChild(d); scrollDown();
  }
  function me(text) {
    var d = document.createElement("div");
    d.className = "msg me";
    d.innerHTML = '<div class="bub">' + esc(text) + "</div><time>" + hhmm() + "</time>";
    log.appendChild(d);
  }
  function saved(title, chips, link) {
    var d = document.createElement("div");
    d.className = "saved cell";
    d.innerHTML = '<div class="saved-t"><i>✓</i>' + esc(title) + "</div>" +
      '<div class="chips">' + chips.map(function (c) { return "<b>" + esc(c) + "</b>"; }).join("") + "</div>" +
      (link ? '<a class="go-link" href="' + link.href + '">' + esc(link.text) + "</a>" : "");
    log.appendChild(d); scrollDown();
    paintSide();
  }
  /* 고를 버튼: [{ t: "글자", e: "이모지", cls: "pri|ghost", go: fn, href }] */
  function ask(q, opts) {
    box.innerHTML = (q ? '<p class="choices-q">' + esc(q) + "</p>" : "") + opts.map(function (o, i) {
      var inner = (o.e ? '<span class="e" aria-hidden="true">' + o.e + "</span>" : "") + esc(o.t);
      return o.href
        ? '<a class="go ' + (o.cls || "") + '" href="' + o.href + '">' + inner + "</a>"
        : '<button type="button" data-i="' + i + '" class="' + (o.cls || "") + '"' + (o.pressed != null ? ' aria-pressed="' + o.pressed + '"' : "") + ">" + inner + "</button>";
    }).join("");
    box._opts = opts;
    scrollDown();
    var f = box.querySelector("button[data-i]"); if (f && document.activeElement && box.contains(document.activeElement)) f.focus();
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-i]");
    if (!b || !box._opts) return;
    var o = box._opts[+b.getAttribute("data-i")];
    if (o.keep) { o.go(b); return; }          // 여러 개 고르기(끼니)
    box.innerHTML = "";
    if (o.say !== false) me((o.e ? o.e + " " : "") + o.t);
    setTimeout(o.go, 380);
  });

  /* ---------- 대화 흐름 ---------- */
  function start() {
    var hi = SLOT.k === "morning" ? "좋은 아침이에요" : SLOT.k === "night" ? "오늘 하루도 수고 많았어요" : "안녕하세요";
    ai(hi + ", <b>" + esc(user.nickname) + "</b>님!<br />버튼만 눌러서 오늘을 같이 기록해 볼까요?");
    ask("", [
      { t: "좋아, 시작할게", e: "👋", cls: "pri", go: askMood },
      { t: "오늘은 쉬고 싶어", e: "🛌", go: restDay }
    ]);
  }

  function askMood() {
    ai("지금 기분은 어느 날씨에 가까워요?");
    ask("기분 날씨", TodakWeather.MOODS.map(function (m) {
      return { t: m.name, e: m.emoji, go: function () { st.weather = m.v; afterMood(m.v); } };
    }));
  }
  function afterMood(v) {
    var reply = v <= 1 ? "많이 지친 날이네요. 그런 날도 있어요. 오늘은 할 것을 아주 작게 줄여 봐요."
      : v === 2 ? "조금 가라앉는 날이군요. 천천히 가도 괜찮아요."
      : v === 3 ? "무난한 날이네요. 그것만으로도 충분해요."
      : "좋아요! 그 기운을 조금 아껴서 써 봐요.";
    ai(reply + "<br />몸의 에너지는 어느 정도예요?");
    ask("몸의 에너지", ENERGY.map(function (n, i) {
      return { t: (i + 1) + " · " + n, go: function () { st.energy = i + 1; askFocus(); } };
    }));
  }
  function askFocus() {
    ai("머릿속은 얼마나 맑아요?");
    ask("집중력", FOCUS.map(function (n, i) {
      return { t: (i + 1) + " · " + n, go: function () { st.focus = i + 1; saveMood(); } };
    }));
  }
  function saveMood() {
    TodakStore.log("mood", { day: DAY, slot: SLOT.k, weather: st.weather, energy: st.energy, focus: st.focus, memo: "" });
    var m = TodakWeather.MOODS[st.weather - 1];
    saved("오늘의 나에 넣었어요 · " + SLOT.n, [m.emoji + " " + m.name, "⚡ 에너지 " + st.energy + "/5", "🔎 집중 " + st.focus + "/5"]);
    if (st.weather <= 1) {
      ai("오늘은 <b>작은 하루 모드</b>로 바꿔 둘까요? 목표가 한 끼, 물 4잔처럼 작아져요.");
      ask("", [
        { t: "응, 작게 할래", e: "🌱", cls: "pri", go: function () { if (window.TodakSmall) TodakSmall.set(true); ai("작은 하루 모드를 켰어요. 오늘은 이것만 해도 충분해요."); setTimeout(nextAfterMood, 500); } },
        { t: "괜찮아, 그대로 할래", go: nextAfterMood }
      ]);
    } else nextAfterMood();
  }
  function nextAfterMood() {
    if (!latestToday("sleep")) setTimeout(askSleep, 450);
    else setTimeout(askMeals, 450);
  }

  function askSleep() {
    ai("어젯밤에는 몇 시간쯤 잤어요?");
    ask("수면 시간", [
      { t: "4시간 이하", go: function () { st.hours = 4; askQuality(); } },
      { t: "5시간", go: function () { st.hours = 5; askQuality(); } },
      { t: "6시간", go: function () { st.hours = 6; askQuality(); } },
      { t: "7시간", go: function () { st.hours = 7; askQuality(); } },
      { t: "8시간 이상", go: function () { st.hours = 8; askQuality(); } },
      { t: "건너뛸래", cls: "ghost", go: askMeals }
    ]);
  }
  function askQuality() {
    ai(st.hours <= 5 ? "짧게 잤네요. 잠은 어땠어요?" : "잠은 어땠어요?");
    ask("잠의 질", [
      { t: QUAL.good, e: "😴", go: function () { saveSleep("good"); } },
      { t: QUAL.ok, e: "🙂", go: function () { saveSleep("ok"); } },
      { t: QUAL.bad, e: "🌀", go: function () { saveSleep("bad"); } }
    ]);
  }
  function saveSleep(q) {
    TodakStore.log("sleep", { day: DAY, hours: st.hours, quality: q });
    saved("챙기기에 넣었어요 · 수면", ["🌙 " + (st.hours === 8 ? "8시간 이상" : st.hours === 4 ? "4시간 이하" : st.hours + "시간"), QUAL[q]]);
    setTimeout(askMeals, 450);
  }

  function askMeals() {
    var ms = mealsToday();
    st.meals = {};
    MEALS.forEach(function (m) { st.meals[m.k] = !!(ms[m.k] && ms[m.k].done); });
    ai("오늘 챙겨 먹은 끼니를 모두 골라 주세요. 한 끼도 괜찮아요.");
    function opts() {
      return MEALS.map(function (m) {
        return { t: m.n, e: st.meals[m.k] ? "✅" : "🍚", pressed: st.meals[m.k], keep: true, go: function () { st.meals[m.k] = !st.meals[m.k]; ask("끼니 (여러 개 고를 수 있어요)", opts()); } };
      }).concat([{ t: "다 골랐어", cls: "pri", go: saveMeals }]);
    }
    ask("끼니 (여러 개 고를 수 있어요)", opts());
  }
  function saveMeals() {
    var ms = mealsToday(), picked = [];
    MEALS.forEach(function (m) {
      var was = !!(ms[m.k] && ms[m.k].done), want = !!st.meals[m.k];
      if (want) picked.push(m.n);
      if (was !== want) TodakStore.log("meal", { day: DAY, slot: m.k, done: want, food: ms[m.k] ? ms[m.k].food || "" : "" });
    });
    if (!picked.length) ai("아직 못 먹었군요. 우유 한 팩, 바나나 하나도 한 끼예요. 이따 꼭 챙겨 봐요.");
    else saved("챙기기에 넣었어요 · 식사", picked.map(function (n) { return "🍚 " + n; }));
    setTimeout(askWater, 450);
  }

  function askWater() {
    var c = cupsToday();
    ai("물은 지금까지 몇 잔 마셨어요?" + (c ? "<br />(지금 기록은 " + c + "잔이에요)" : ""));
    var o = [];
    for (var n = 0; n <= 6; n++) (function (n) { o.push({ t: n === 6 ? "6잔 이상" : n + "잔", e: n ? "💧" : "", go: function () { saveWater(n); } }); })(n);
    ask("물 (한 잔 = 200ml)", o);
  }
  function saveWater(n) {
    if (n !== cupsToday()) TodakStore.log("water", { day: DAY, cups: n, ml: n * 200 });
    if (n) saved("챙기기에 넣었어요 · 물", ["💧 " + n + "잔 · " + n * 200 + "ml"]);
    else ai("괜찮아요. 지금 물 한 잔 마셔 볼까요? 마시고 나서 '물 한 잔 더'를 눌러 주세요.");
    setTimeout(finish, 450);
  }

  function finish() {
    ai("오늘 기록은 여기까지예요. 잘했어요! 🙌<br />필요할 때 아래 버튼으로 더 기록할 수 있어요.");
    menu();
  }
  function menu() {
    ask("더 기록하기", [
      { t: "물 한 잔 더", e: "💧", go: function () {
        var n = cupsToday() + 1; TodakStore.log("water", { day: DAY, cups: n, ml: n * 200 });
        saved("챙기기에 넣었어요 · 물", ["💧 " + n + "잔 · " + n * 200 + "ml"]); setTimeout(menu, 300);
      } },
      { t: "밥 먹었어", e: "🍚", go: askMeals },
      { t: "기분 다시 기록", e: "⛅", go: askMood },
      { t: "할 일 보러 가기", e: "✂️", href: "tasks.html" }
    ]);
  }

  function restDay() {
    if (window.TodakRest) TodakRest.set(true);
    ai("오늘은 <b>쉬어 가는 날</b>로 기록했어요. 쉬는 것도 나를 챙기는 일이에요.<br />그래도 물 한 잔은 같이 마셔요. 💧");
    paintSide();
    ask("", [
      { t: "물 마셨어", e: "💧", go: function () {
        var n = cupsToday() + 1; TodakStore.log("water", { day: DAY, cups: n, ml: n * 200 });
        saved("챙기기에 넣었어요 · 물", ["💧 " + n + "잔"]); setTimeout(menu, 300);
      } },
      { t: "그래도 기분은 기록할래", go: askMood }
    ]);
  }

  start();
})();
