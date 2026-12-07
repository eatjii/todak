/* 토닥토닥 — '시작해 볼까요' 흐름: 오늘의 나 → 챙기기 → 할 일 쪼개기 */
(function () {
  var KEY = "todak-flow";
  var STEPS = [
    { page: "today", href: "today.html", name: "오늘의 나" },
    { page: "care", href: "care.html", name: "챙기기" },
    { page: "tasks", href: "tasks.html", name: "할 일 쪼개기" }
  ];

  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} }

  var Flow = {
    start: function () { set(KEY, "1"); location.href = STEPS[0].href + "?flow=1"; },
    /* 주소의 ?flow=1 로도 이어지게 (저장소가 막힌 브라우저 대비) */
    active: function () {
      if (/[?&]flow=1/.test(location.search)) { set(KEY, "1"); return true; }
      return get(KEY) === "1";
    },
    end: function () { set(KEY, null); },
    index: function (page) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i].page === page) return i; return -1; },
    /* 다음 단계로. 마지막 단계면 흐름을 끝내고 홈으로 */
    next: function (page, delay) {
      var i = Flow.index(page), to;
      if (i < 0 || i >= STEPS.length - 1) { Flow.end(); to = "main.html"; }
      else to = STEPS[i + 1].href + "?flow=1";
      setTimeout(function () { location.href = to; }, delay || 0);
    }
  };
  window.TodakFlow = Flow;

  /* 오늘 실제로 기록했는지 — 기록한 단계에만 체크 */
  function careDay() {
    var d = new Date(Date.now() - 5 * 3600 * 1000);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function isoDay() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function latestBy(type, key, day) {
    var m = {};
    TodakStore.events(type).forEach(function (e) { if (e.day === day) m[e[key] || "_"] = e; });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  function recorded(page) {
    if (!window.TodakStore) return false;
    var day = careDay();
    try {
      if (page === "today") return TodakStore.events("mood").some(function (e) { return e.day === day; });
      if (page === "care") {
        return latestBy("meal", "slot", day).some(function (e) { return e.done; }) ||
          latestBy("water", "", day).some(function (e) { return e.cups > 0; }) ||
          TodakStore.events("sleep").some(function (e) { return e.day === day; }) ||
          latestBy("med", "slot", day).some(function (e) { return !!e.status; });
      }
      if (page === "tasks") {
        var u = TodakStore.currentUser(), db = JSON.parse(localStorage.getItem("todak-tasks:" + u.email) || "{}");
        var tail = "@" + isoDay();
        return Object.keys((db && db.done) || {}).some(function (k) { return k.slice(-tail.length) === tail; });
      }
    } catch (e) {}
    return false;
  }
  Flow.recorded = recorded;

  /* 흐름 중이면 단계 표시와 아래 이동 바를 그림 */
  function paint() {
    if (!Flow.active()) return;
    var page = document.body.getAttribute("data-flow");
    var i = Flow.index(page);
    if (i < 0) return;
    document.body.classList.add("flow-on");

    var steps = document.createElement("ol");
    steps.className = "flow-steps";
    steps.setAttribute("aria-label", "오늘의 순서");
    steps.innerHTML = STEPS.map(function (s, k) {
      var ok = k !== i && recorded(s.page);
      var st = k === i ? "now" : ok ? "done" : "";
      var inner = "<b>" + (ok ? "✓" : k + 1) + "</b>" + s.name;
      return '<li class="' + st + '">' + (k === i
        ? '<span class="flow-step" aria-current="step">' + inner + "</span>"
        : '<a class="flow-step" href="' + s.href + '?flow=1">' + inner + "</a>") + "</li>";
    }).join('<li class="flow-line" aria-hidden="true"></li>');
    var main = document.querySelector("main");
    if (main) main.insertBefore(steps, main.firstChild);

    var bar = document.createElement("div");
    bar.className = "flow-bar";
    var last = i === STEPS.length - 1;
    var msg = page === "today" ? "기분·에너지·집중력을 기록하면 챙기기로 넘어가요."
      : page === "care" ? "챙길 만큼 챙겼다면 다음으로 넘어가요."
      : "큰 일을 작게 나눴다면 오늘의 순서는 끝이에요.";
    bar.innerHTML =
      '<p class="flow-msg">' + msg + "</p>" +
      '<div class="flow-acts">' +
      (page === "today" ? '<button type="button" class="flow-skip" data-flow-act="next">건너뛰기</button>' : "") +
      (last ? "" : '<button type="button" class="flow-quit" data-flow-act="quit">그만하기</button>') +
      (page !== "today" ? '<button type="button" class="flow-next" data-flow-act="next">' +
        (last ? "다 했어요 · 홈으로" : page === "care" ? "챙기기 완료 · " + STEPS[i + 1].name + " →" : "다음 →") + "</button>" : "") +
      "</div>";
    bar.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-flow-act");
      if (a === "next") Flow.next(page);
      if (a === "quit") { Flow.end(); location.href = "main.html"; }
    });
    document.body.appendChild(bar);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint);
  else paint();
})();
