/* 토닥토닥 — 토닥 타임 (비슷한 목표를 가진 친구와 하루 한 번 15분)
   지금은 서버가 없어서 '친구'는 화면 확인용 예시 상대(새벽 산책러)예요.
   - 대화를 시작하는 순간 15분 타이머가 흐르고, 토닥이 탭으로 가도 계속 흘러요 (sessionStorage).
   - 2분 남으면 연장 안내, 둘 다 원하면 10분 한 번 연장.
   - 연락처·SNS·이메일로 보이는 내용은 자동으로 가려요. */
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
    var t = $("#toast"); t.textContent = m; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  var T = window.TodakTalkTabs;
  var Q = function (k) { return (location.search.match(new RegExp("[?&]" + k + "=(\\w+)")) || [])[1]; };

  /* ---------- 이름·프로필·상단 메뉴 ---------- */
  var av = user.avatar || { icon: "hand-palm.svg", bg: "#ffd400" };
  $$("[data-nick]").forEach(function (el) { el.textContent = user.nickname; });
  $$("[data-avatar]").forEach(function (el) {
    el.style.backgroundColor = av.bg;
    var img = el.querySelector("img");
    if (img) img.src = av.icon === "symbol" ? "assets/symbol-heart.png" : "assets/icons/" + av.icon;
  });
  var fbtn = $("#feat-btn"), fmenu = $("#feat-menu");
  function openFeat(v) { fmenu.hidden = !v; fbtn.setAttribute("aria-expanded", String(v)); }
  fbtn.addEventListener("click", function (e) { e.stopPropagation(); openFeat(fmenu.hidden); });
  document.addEventListener("click", function (e) { if (!fmenu.hidden && !e.target.closest(".nx-drop")) openFeat(false); });
  $$("[data-logout]").forEach(function (b) {
    b.addEventListener("click", function () { T.stop(); TodakStore.logout(); location.href = "index.html"; });
  });

  /* ---------- 날짜 · 열리는 조건 ---------- */
  function careKey(d) { d = new Date((d || new Date()).getTime() - 5 * 3600 * 1000); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function isoKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  var now = new Date(), DAY = careKey(now);
  var USED_KEY = "todak-tt-used:" + user.email;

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
  var done = {};
  try { done = (JSON.parse(localStorage.getItem("todak-tasks:" + user.email)) || {}).done || {}; } catch (e) {}
  var weekDone = 0, dow = (now.getDay() + 6) % 7;
  for (var j = 0; j <= dow; j++) {
    var t = "@" + isoKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - j));
    weekDone += Object.keys(done).filter(function (k) { return k.slice(-t.length) === t; }).length;
  }
  if (Q("tt") === "lock") { days = 5; weekDone = 2; }           // 미리 보기
  var okDays = days >= 7, okTask = weekDone >= 3;
  function setCond(id, val, max, unit, ok) {
    $("#" + id).textContent = Math.min(val, max) + " / " + max + unit;
    $("#" + id + "-bar").style.width = Math.round(Math.min(val, max) / max * 100) + "%";
    $("#" + id + "-li").classList.toggle("ok", ok);
    if (ok) $(".ic", $("#" + id + "-li")).textContent = "✓";
  }
  setCond("c-days", days, 7, "일", okDays);
  setCond("c-task", weekDone, 3, "개", okTask);
  var lockLeft = !okDays ? (7 - days) + "일 남음" : !okTask ? "할 일 " + (3 - weekDone) + "개 남음" : "";
  var H = now.getHours(), night = H >= 23 || H < 5;
  var usedToday = (function () { try { return localStorage.getItem(USED_KEY) === DAY; } catch (e) { return false; } })();
  if (Q("tt") === "open") usedToday = false;

  function tabState() {
    if (lockLeft) return { kind: "lock", left: lockLeft };
    if (usedToday || night) return { kind: "done" };
    return { kind: "open" };
  }
  T.paint(tabState());

  /* ---------- 화면 전환 ---------- */
  function show(id) {
    ["st-lock", "st-wait", "st-chat", "st-end"].forEach(function (s) { $("#" + s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  /* ---------- ② 목표 고르기 · 친구 찾기 ---------- */
  var goal = "⏰ 아침 9시 전에 일어나기";
  $(".goals").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    $$(".goals button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    goal = b.textContent.trim();
  });
  function promiseOk() { return $$("#promise input").every(function (c) { return c.checked; }); }
  function syncFind() { $("#find-btn").disabled = !promiseOk(); }
  $("#promise").addEventListener("change", syncFind); syncFind();
  var findT;
  $("#find-btn").addEventListener("click", function () {
    $("#find-btn").hidden = true; $("#finding").hidden = false; $("#matched").hidden = true;
    findT = setTimeout(function () {
      $("#finding").hidden = true; $("#matched").hidden = false;
      $("#m-goal").textContent = goal;
      $("#start-btn").focus();
    }, 2200);
  });
  $("#stop-find").addEventListener("click", function () {
    clearTimeout(findT); $("#finding").hidden = true; $("#find-btn").hidden = false;
  });

  /* ---------- ③ 15분 대화 ---------- */
  var MIN = 60 * 1000, LOG_KEY = "todak-tt-log", META_KEY = "todak-tt-meta";
  var meta = (function () { try { return JSON.parse(sessionStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } })();
  var msgs = (function () { try { return JSON.parse(sessionStorage.getItem(LOG_KEY)) || []; } catch (e) { return []; } })();
  function saveMeta() { try { sessionStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }
  function saveLog() { try { sessionStorage.setItem(LOG_KEY, JSON.stringify(msgs)); } catch (e) {} }
  var TOPICS = ["오늘 한 일 중 제일 작은 성공은?", "이번 주에 미루고 있는 거 하나만 말해 볼까요?", "요즘 나를 웃게 한 작은 것은?", "내일 아침의 나에게 한마디 한다면?", "오늘 나를 칭찬한다면?"];
  var PEER = "새벽 산책러", PEER_ICON = "assets/icons/hand-high-five.svg";

  /* 연락처·SNS·이메일·학교 이름으로 보이는 부분을 가려요 */
  var MASKS = [
    /[\w.+-]+@[\w-]+\.[\w.]+/g,                                   // 이메일
    /0\d{1,2}[-\s.]?\d{3,4}[-\s.]?\d{4}/g,                         // 전화번호
    /@[A-Za-z0-9_.]{2,}/g,                                         // @아이디
    /(인스타|insta|instagram|카톡|카카오톡|오픈채팅|디엠|DM|트위터|틱톡)\s*(아이디|id)?\s*[:：]?\s*[A-Za-z0-9_.]{3,}/gi,
    /[가-힣]{2,10}(대학교|대학|고등학교)/g
  ];
  function mask(text) {
    var hit = false, out = esc(text);
    MASKS.forEach(function (re) {
      out = out.replace(re, function (m) { hit = true; return '<span class="masked" aria-label="가린 내용">' + m.replace(/./g, "●") + "</span>"; });
    });
    return { html: out, hit: hit };
  }
  function hhmm() { var d = new Date(); return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function render(m) {
    var el;
    if (m.who === "sys") {
      el = document.createElement("span"); el.className = "sys"; el.textContent = m.text;
    } else {
      el = document.createElement("div");
      el.className = "msg " + (m.who === "me" ? "me" : "peer");
      el.innerHTML = m.who === "me"
        ? '<div class="bub">' + m.html + "</div><time>" + m.time + "</time>"
        : '<span class="av" style="background:#e6f3ff"><img src="' + PEER_ICON + '" alt="" /></span><div><span class="nick">' + PEER + '</span><div class="bub">' + m.html + "</div></div><time>" + m.time + "</time>";
    }
    $("#tt-log").appendChild(el);
    var body = $("#tt-body"); body.scrollTop = body.scrollHeight;
  }
  function add(who, text, raw) {
    var m = { who: who, time: hhmm() };
    if (who === "sys") m.text = text;
    else if (raw) m.html = text;
    else {
      var r = mask(text); m.html = r.html;
      if (r.hit) setTimeout(function () { add("sys", "🔒 개인 정보로 보이는 내용은 가렸어요"); }, 50);
    }
    msgs.push(m); saveLog(); render(m);
  }
  var peerScript = [
    "저도 맞장구 칠게요 ㅎㅎ 저는 오늘 알람 한 번에 일어났어요. 3일 만에!",
    "작은 거라도 해낸 거 진짜 대단해요 👏",
    "내일 아침에도 서로 성공하면 좋겠네요!"
  ];
  function peerSay(txt, delay) {
    setTimeout(function () { if (T.endAt()) add("peer", esc(txt), true); }, delay || 1400);
  }

  $("#topic-btn").addEventListener("click", function () {
    meta.topic = ((meta.topic || 0) + 1) % TOPICS.length; saveMeta();
    $("#topic").textContent = TOPICS[meta.topic];
  });
  $("#tt-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = $("#tt-input").value.trim(); if (!v) return;
    add("me", v); $("#tt-input").value = "";
    if (meta.peerIdx < peerScript.length) { peerSay(peerScript[meta.peerIdx]); meta.peerIdx++; saveMeta(); }
  });

  function startChat(fresh) {
    if (fresh) {
      T.start(Q("left") ? +Q("left") * 1000 : 15 * MIN);
      meta = { goal: goal, topic: 0, startAt: Date.now(), extended: false, warnOff: false, peerIdx: 0 };
      msgs = []; saveMeta(); saveLog();
    }
    $("#c-goal").textContent = meta.goal || goal;
    $("#topic").textContent = TOPICS[meta.topic || 0];
    $("#tt-log").innerHTML = ""; msgs.forEach(render);
    show("st-chat");
    if (fresh) {
      add("sys", "대화가 시작됐어요 · 15분 동안 이야기할 수 있어요");
      if (!Q("left")) peerSay("안녕하세요! 저도 같은 목표예요 🙂 오늘 주제부터 이야기해 볼까요?", 1500);
      else {                                            // 미리 보기: 2분 남은 장면
        add("peer", "저는 알람 한 번에 일어났어요 ㅎㅎ 3일 만에!", true);
        add("me", "오 대박… 저는 아직 2번은 끄는데 ㅋㅋ 오늘은 9시 5분에 일어났어요");
        add("me", "혹시 인스타 abcd1234 맞팔해요?");
        meta.peerIdx = 1; saveMeta();
      }
    }
    T.paint(tabState());
    tick(); clearInterval(timerT); timerT = setInterval(tick, 500);
    $("#tt-input").focus();
  }
  var timerT;
  function tick() {
    var left = T.left();
    if (!left) { clearInterval(timerT); finish("time"); return; }
    $("#t-left").textContent = T.fmt(left);
    var total = (meta.extended ? 25 : 15) * MIN;
    $("#ring").style.setProperty("--p", Math.max(0, Math.min(100, left / total * 100)) + "%");
    $("#timer").classList.toggle("low", left <= MIN);
    $("#warn2").hidden = !(left <= 2 * MIN && !meta.extended && !meta.warnOff);
    $("#timer").setAttribute("aria-label", "남은 시간 " + T.fmt(left));
  }
  $("#start-btn").addEventListener("click", function () { startChat(true); });
  $("#ext-btn").addEventListener("click", function () {
    $("#warn-text").innerHTML = "⏳ " + PEER + "님에게 물어보는 중이에요…";
    $("#ext-btn").disabled = true;
    setTimeout(function () {
      T.extend(10 * MIN); meta.extended = true; saveMeta();
      $("#ext-btn").disabled = false; $("#warn2").hidden = true;
      add("sys", "둘 다 원해서 10분 더 이야기해요 (연장은 한 번만 돼요)");
      T.paint(tabState());
    }, 1200);
  });
  $("#no-ext").addEventListener("click", function () { meta.warnOff = true; saveMeta(); $("#warn2").hidden = true; });

  var leaveArmed = false;
  $("#leave-btn").addEventListener("click", function () {
    if (!leaveArmed) { leaveArmed = true; this.textContent = "정말 나갈까요?"; var b = this; setTimeout(function () { leaveArmed = false; b.textContent = "나가기"; }, 3000); return; }
    finish("leave");
  });
  $("#block-btn").addEventListener("click", function () { toast("차단했어요. " + PEER + "님과는 다시 만나지 않아요."); finish("block"); });
  $("#report-btn").addEventListener("click", function () { toast("신고했어요. 관리자가 대화를 확인할게요."); finish("report"); });

  /* ---------- ④ 끝 ---------- */
  function finish(why) {
    var mins = meta.startAt ? Math.max(1, Math.round((Date.now() - meta.startAt) / MIN)) : 15;
    if (why === "time") mins = meta.extended ? 25 : 15;
    T.stop(); clearInterval(timerT);
    try { localStorage.setItem(USED_KEY, DAY); sessionStorage.removeItem(LOG_KEY); } catch (e) {}
    usedToday = true;
    (function () { var l = loadFr(), f = l.filter(function (x) { return x.nick === PEER; })[0]; if (f) { f.lastMet = Date.now(); f.meet = false; saveFr(l); renderFr(); } })();
    $("#e-min").textContent = mins + "분";
    var safe = why === "block" || why === "report";
    $(".friend").hidden = safe;
    $("#stickers").hidden = safe; $("#stickers").previousElementSibling.hidden = safe;
    $(".end-hero p").textContent = safe ? "불편한 대화는 여기서 끝냈어요. 알려 줘서 고마워요." : PEER + "님과 '" + (meta.goal || goal) + "' 이야기를 나눴어요.";
    show("st-end");
    T.paint(tabState());
  }
  $("#stickers").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    $$("#stickers button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    toast("'" + b.textContent.trim() + "' 스티커를 보냈어요");
  });
  $("#friend-acts").addEventListener("click", function (e) {
    var b = e.target.closest("[data-f]"); if (!b) return;
    if (b.getAttribute("data-f") !== "yes") { toast("이번만 만난 걸로 할게요"); return; }
    var r = addFriend();
    toast(r === "full" ? "토닥 친구는 10명까지예요. 쉬는 중인 친구를 정리해 주세요." : r === "already" ? PEER + "님은 이미 토닥 친구예요. 만난 날을 새로 적었어요." : PEER + "님과 토닥 친구가 됐어요! 오른쪽 목록에서 볼 수 있어요.");
  });

  /* =========================================================
     토닥 친구 목록 (최대 10명, 30일 넘게 못 만나면 '쉬는 중')
     저장: localStorage 'todak-tt-friends:이메일'
     [{ id, nick, icon, bg, goal, lastMet(ms), meet(bool), stickerDay, sharesToday(bool) }]
     ========================================================= */
  var FR_KEY = "todak-tt-friends:" + user.email, FR_MAX = 10, DAY_MS = 86400000;
  function loadFr() {
    var list = null;
    try { list = JSON.parse(localStorage.getItem(FR_KEY)); } catch (e) {}
    if (!list && TodakStore.isGuestId && TodakStore.isGuestId(user.email)) {   // 게스트 체험용 예시 친구
      var n = Date.now();
      list = [
        { id: "f1", nick: "새벽 산책러", icon: "hand-high-five.svg", bg: "#e6f3ff", goal: "⏰ 9시 전 기상", lastMet: n - DAY_MS, meet: false, sharesToday: true },
        { id: "f2", nick: "느긋한 수달", icon: "hand-ok.svg", bg: "#e3f4da", goal: "📚 과제 미루지 않기", lastMet: n - 3 * DAY_MS, meet: true },
        { id: "f3", nick: "말랑한 감자", icon: "hand-thumbs-up.svg", bg: "#fde3ec", goal: "🍚 하루 두 끼", lastMet: n - 32 * DAY_MS, meet: false }
      ];
      saveFr(list);
    }
    return list || [];
  }
  function saveFr(list) { try { localStorage.setItem(FR_KEY, JSON.stringify(list)); } catch (e) {} }
  function metText(ms) {
    var d = Math.floor((Date.now() - ms) / DAY_MS);
    return d <= 0 ? "오늘 만났어요" : d === 1 ? "어제 만났어요" : d + "일 전에 만났어요";
  }
  var openMenuId = null;
  function renderFr() {
    var list = loadFr(), box = $("#fr-list");
    $("#fr-count").textContent = list.length + " / " + FR_MAX + "명";
    if (!list.length) {
      box.innerHTML = '<li class="fr-empty cell">아직 토닥 친구가 없어요. 토닥 타임이 끝난 뒤 둘 다 \'저장할래요\'를 누르면 여기에 생겨요.</li>';
      return;
    }
    list.sort(function (a, b) { return b.lastMet - a.lastMet; });
    box.innerHTML = list.map(function (f) {
      var rest = Date.now() - f.lastMet > 30 * DAY_MS;
      var sent = f.stickerDay === DAY;
      return '<li class="fr cell' + (rest ? " rest" : "") + '" data-id="' + f.id + '">' +
        '<span class="fr-av" style="background:' + f.bg + '"><img src="assets/icons/' + f.icon + '" alt="" /></span>' +
        '<span class="fr-info"><b>' + esc(f.nick) + '</b><span class="fr-goal">' + esc(f.goal) + "</span>" +
        "<small>" + (rest ? "쉬는 중 · " : "") + metText(f.lastMet) + (f.sharesToday && !rest ? ' · <span class="fr-today">오늘 기록했어요</span>' : "") + "</small></span>" +
        '<span class="fr-acts">' +
        '<button type="button" class="fr-meet' + (f.meet ? " on" : "") + '" data-act="meet" aria-pressed="' + !!f.meet + '">' + (f.meet ? "신청했어요 ✓" : "다시 만나기") + "</button>" +
        (rest ? "" : '<button type="button" class="fr-stk' + (sent ? " sent" : "") + '" data-act="stk"' + (sent ? " disabled" : "") + ' aria-label="' + esc(f.nick) + "님에게 스티커 보내기" + (sent ? " (오늘 보냄)" : "") + '" title="' + (sent ? "오늘 보냈어요" : "토닥토닥 스티커 보내기") + '"><img src="assets/icons/hand-heart-pink.svg" alt="" /></button>') +
        '<button type="button" class="fr-more" data-act="more" aria-label="더 보기" aria-haspopup="true" aria-expanded="' + (openMenuId === f.id) + '">⋯</button>' +
        "</span>" +
        '<span class="fr-menu" role="menu"' + (openMenuId === f.id ? "" : " hidden") + '><button type="button" role="menuitem" data-act="unfriend">친구 끊기</button><button type="button" role="menuitem" class="danger" data-act="block">차단하기</button></span>' +
        "</li>";
    }).join("");
  }
  $("#fr-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var li = b.closest("[data-id]"), id = li.getAttribute("data-id"), act = b.getAttribute("data-act");
    var list = loadFr(), f = list.filter(function (x) { return x.id === id; })[0]; if (!f) return;
    if (act === "meet") {
      f.meet = !f.meet;
      toast(f.meet ? f.nick + "님과 다음 토닥 타임에 먼저 연결해 드릴게요" : "다시 만나기 신청을 취소했어요");
    } else if (act === "stk") {
      f.stickerDay = DAY; toast(f.nick + "님에게 토닥토닥 스티커를 보냈어요");
    } else if (act === "more") {
      openMenuId = openMenuId === id ? null : id; renderFr(); return;
    } else if (act === "unfriend" || act === "block") {
      list = list.filter(function (x) { return x.id !== id; });
      toast(act === "block" ? f.nick + "님을 차단했어요. 다시 만나지 않아요." : f.nick + "님과 친구를 끊었어요. 상대에게는 알리지 않아요.");
    }
    openMenuId = null; saveFr(list); renderFr();
  });
  document.addEventListener("click", function (e) {
    if (openMenuId && !e.target.closest(".fr")) { openMenuId = null; renderFr(); }
  });
  /* 대화 끝 화면의 '저장할래요' → 친구 목록에 추가 */
  function addFriend() {
    var list = loadFr(), exist = list.filter(function (x) { return x.nick === PEER; })[0];
    if (exist) { exist.lastMet = Date.now(); exist.goal = meta.goal || goal; saveFr(list); renderFr(); return "already"; }
    if (list.length >= FR_MAX) return "full";
    list.push({ id: "f" + Date.now(), nick: PEER, icon: "hand-high-five.svg", bg: "#e6f3ff", goal: meta.goal || goal, lastMet: Date.now(), meet: false });
    saveFr(list); renderFr(); return "added";
  }
  renderFr();

  /* ---------- 처음 화면 ---------- */
  if (T.endAt()) startChat(false);                         // 대화 중이면 이어서
  else if (Q("left") && !lockLeft) startChat(true);         // 미리 보기
  else if (lockLeft) show("st-lock");
  else if (usedToday || night) {
    show("st-lock");
    $(".s-lock .tt-badge").textContent = night ? "🌙 밤에는 쉬어요" : "✓ 오늘 토닥 타임 끝";
  } else show("st-wait");
})();
