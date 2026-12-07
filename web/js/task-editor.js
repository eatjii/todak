/* =========================================================
   할 일 추가 창 (메인 페이지용)
   - 할 일 쪼개기의 '무엇을 추가할까요?' 창과 같은 모양·같은 저장 방식
   - TodakTaskEditor.open({ date: "YYYY-MM-DD", onSaved: function (item) {} })
   ========================================================= */
(function () {
  var user = TodakStore.currentUser();
  if (!user) return;
  var KEY = "todak-tasks:" + user.email;
  var ICON = "assets/icons/";
  var DOW = ["월", "화", "수", "목", "금", "토", "일"];
  var TYPES = {
    event: { n: "일정", icon: "hand-point-right.svg", hint: "수업, 일, 알바, 병원" },
    task: { n: "과제·할 일", icon: "hand-index-one.svg", hint: "해야 할 일" },
    daily: { n: "일상", icon: "hand-high-five-pink.svg", hint: "빨래, 장보기 등" }
  };
  var CATS = [
    { k: "class", n: "📚 수업" }, { k: "work", n: "💼 일" }, { k: "parttime", n: "🧾 알바" },
    { k: "hospital", n: "🏥 병원" }, { k: "etc", n: "📌 기타" }
  ];
  var REPEATS = [
    { k: "none", n: "안 함" }, { k: "daily", n: "매일" }, { k: "weekdays", n: "평일" },
    { k: "weekly", n: "매주" }, { k: "monthly", n: "매월" }
  ];
  var PH = { event: "예) 디자인사고 수업", task: "예) 리포트 서론 쓰기", daily: "예) 빨래 돌리기" };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dow(d) { return (d.getDay() + 6) % 7; }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.items) return d; } catch (e) {}
    return { items: [], done: {}, moved: {}, steps: {}, dismiss: {}, carried: {} };
  }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

  var overlay = document.createElement("div");
  overlay.className = "auth-overlay";
  overlay.innerHTML = '<div class="auth-card task-card" role="dialog" aria-modal="true" aria-labelledby="t-title">' +
    '<button type="button" class="auth-close" aria-label="창 닫기">×</button><div class="t-body"></div></div>';
  document.body.appendChild(overlay);
  var lastFocus = null;
  function close() {
    overlay.classList.remove("is-open");
    document.body.classList.remove("auth-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  $(".auth-close", overlay).addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overlay.classList.contains("is-open")) close(); });

  function open(opts) {
    opts = opts || {};
    var sel = opts.date || ymd(new Date());
    var f = { type: "task", cat: "class", title: "", date: sel, time: "", end: "", anytime: true, repeat: { kind: "none", days: [], until: "" }, steps: [] };
    var body = $(".t-body", overlay);
    body.innerHTML =
      '<h2 class="auth-title" id="t-title" style="margin-bottom:18px">무엇을 추가할까요?</h2>' +
      '<form class="t-form" novalidate>' +
      '<span class="row-label">종류</span><div class="types">' +
      Object.keys(TYPES).map(function (k) {
        return '<button type="button" data-type="' + k + '" aria-pressed="' + (f.type === k) + '"><span class="ti"><img src="' + ICON + TYPES[k].icon + '" alt=""></span>' + TYPES[k].n + "<small>" + TYPES[k].hint + "</small></button>";
      }).join("") + "</div>" +
      '<div id="f-cat-wrap"><span class="row-label">어떤 일정인가요?</span><div class="seg" id="f-cat">' +
      CATS.map(function (c) { return '<button type="button" data-cat="' + c.k + '" aria-pressed="' + (f.cat === c.k) + '">' + c.n + "</button>"; }).join("") + "</div></div>" +
      '<label class="row-label" for="f-title">제목</label><input type="text" id="f-title" maxlength="40" value="">' +
      '<label class="row-label" for="f-date">날짜 <small>(반복하면 시작하는 날)</small></label><input type="date" id="f-date" value="' + f.date + '">' +
      '<span class="row-label">시간</span><div class="seg" id="f-when">' +
      '<button type="button" data-when="any" aria-pressed="true">하루 중 아무 때나</button>' +
      '<button type="button" data-when="time" aria-pressed="false">시간 정하기</button></div>' +
      '<div class="two" id="f-times"><label>시작<input type="time" id="f-time" value=""></label>' +
      '<label id="f-end-wrap">끝 <small>(선택)</small><input type="time" id="f-end" value=""></label></div>' +
      '<span class="row-label">반복</span><div class="seg" id="f-rep">' +
      REPEATS.map(function (r) { return '<button type="button" data-rep="' + r.k + '" aria-pressed="' + (f.repeat.kind === r.k) + '">' + r.n + "</button>"; }).join("") + "</div>" +
      '<div id="f-days-wrap"><span class="row-label">무슨 요일마다?</span><div class="seg days" id="f-days">' +
      DOW.map(function (d, i) { return '<button type="button" data-d="' + i + '" aria-pressed="false">' + d + "</button>"; }).join("") + "</div></div>" +
      '<div id="f-until-wrap"><label class="row-label" for="f-until">언제까지 <small>(비워 두면 계속)</small></label><input type="date" id="f-until" value=""></div>' +
      '<div id="f-steps-wrap"><span class="row-label">작게 쪼개기 <small>(선택 · 큰 일을 작은 단계로)</small></span><div class="step-edit" id="f-steps"></div>' +
      '<button type="button" class="add-step" id="f-add-step">+ 단계 추가</button></div>' +
      '<p class="t-note" id="f-note" role="status"></p>' +
      '<div class="t-actions"><button type="submit" class="btn btn-fill">추가하기</button></div></form>';

    function sync() {
      $$("[data-type]", body).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-type") === f.type)); });
      $("#f-cat-wrap", body).hidden = f.type !== "event";
      $$("[data-cat]", body).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === f.cat)); });
      $("#f-title", body).placeholder = PH[f.type];
      $$("[data-when]", body).forEach(function (b) { b.setAttribute("aria-pressed", String((b.getAttribute("data-when") === "any") === !!f.anytime)); });
      $("#f-times", body).hidden = !!f.anytime;
      $("#f-end-wrap", body).hidden = f.type !== "event";
      $$("[data-rep]", body).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-rep") === f.repeat.kind)); });
      $("#f-days-wrap", body).hidden = f.repeat.kind !== "weekly";
      $$("[data-d]", body).forEach(function (b) { b.setAttribute("aria-pressed", String(f.repeat.days.indexOf(+b.getAttribute("data-d")) >= 0)); });
      $("#f-until-wrap", body).hidden = f.repeat.kind === "none";
      $("#f-steps-wrap", body).hidden = f.type === "event";
    }
    function stepRow(v) { return '<div class="srow"><input type="text" maxlength="40" value="' + esc(v) + '" placeholder="예) 자료 하나 찾기"><button type="button" aria-label="단계 지우기">×</button></div>'; }

    body.onclick = function (e) {
      var t = e.target.closest("button");
      if (!t) return;
      if (t.hasAttribute("data-type")) { f.type = t.getAttribute("data-type"); f.anytime = f.type !== "event"; }
      if (t.hasAttribute("data-cat")) f.cat = t.getAttribute("data-cat");
      if (t.hasAttribute("data-when")) f.anytime = t.getAttribute("data-when") === "any";
      if (t.hasAttribute("data-rep")) {
        f.repeat.kind = t.getAttribute("data-rep");
        if (f.repeat.kind === "weekly" && !f.repeat.days.length) f.repeat.days = [dow(parse($("#f-date", body).value || sel))];
      }
      if (t.hasAttribute("data-d")) {
        var d = +t.getAttribute("data-d"), i = f.repeat.days.indexOf(d);
        if (i >= 0) f.repeat.days.splice(i, 1); else f.repeat.days.push(d);
      }
      if (t.id === "f-add-step") { $("#f-steps", body).insertAdjacentHTML("beforeend", stepRow("")); $("#f-steps .srow:last-child input", body).focus(); }
      if (t.closest(".srow") && t.tagName === "BUTTON") t.closest(".srow").remove();
      sync();
    };
    $("form", body).onsubmit = function (e) {
      e.preventDefault();
      var title = $("#f-title", body).value.trim();
      var note = $("#f-note", body);
      if (!title) { note.textContent = "제목만 적어 주면 돼요."; $("#f-title", body).focus(); return; }
      f.title = title;
      f.date = $("#f-date", body).value || sel;
      f.time = f.anytime ? "" : $("#f-time", body).value;
      f.end = f.anytime || f.type !== "event" ? "" : $("#f-end", body).value;
      if (!f.anytime && !f.time) { note.textContent = "시작 시간을 골라 주세요. 아니면 ‘하루 중 아무 때나’로 해도 돼요."; return; }
      if (f.repeat.kind === "weekly" && !f.repeat.days.length) { note.textContent = "반복할 요일을 하나 이상 골라 주세요."; return; }
      f.repeat.until = f.repeat.kind === "none" ? "" : $("#f-until", body).value;
      if (f.type !== "event") f.cat = "";
      f.steps = f.type === "event" ? [] : $$("#f-steps input", body).map(function (i) { return i.value.trim(); }).filter(Boolean);
      f.id = "i" + Date.now().toString(36);
      var db = load(); db.items.push(f); save(db);
      close();
      if (opts.onSaved) opts.onSaved(f);
    };
    sync();
    lastFocus = document.activeElement;
    overlay.classList.add("is-open");
    document.body.classList.add("auth-locked");
    setTimeout(function () { $("#f-title", body).focus(); }, 60);
  }

  window.TodakTaskEditor = { open: open };
})();
