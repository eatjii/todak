/* =========================================================
   작은 하루 모드 (TodakSmall) + 쉬는 날 (TodakRest)
   - 오늘 '오늘의 나'에 남긴 마지막 에너지가 1~2단계면 저절로 켜져요
   - 직접 켜고 끌 수도 있어요 (그날 하루만, 직접 고른 게 우선)
   - 켜지면: 할 일은 3개만, 챙기기 목표는 한 끼·물 1잔으로 낮아져요
   ========================================================= */
(function () {
  var user = window.TodakStore && TodakStore.currentUser();
  var KEY = user ? "todak-small:" + user.email : null;

  /* 토닥 하루는 새벽 5시에 시작해요 */
  function dayKey(d) {
    d = new Date((d || new Date()).getTime() - 5 * 3600 * 1000);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function readOverride() {
    if (!KEY) return null;
    try {
      var o = JSON.parse(localStorage.getItem(KEY));
      return o && o.day === dayKey() ? o : null;
    } catch (e) { return null; }
  }
  /* 오늘 마지막으로 남긴 에너지 (없으면 0) */
  function energyToday() {
    if (!user) return 0;
    var day = dayKey(), last = 0;
    TodakStore.events("mood").forEach(function (ev) { if (ev.day === day && ev.energy) last = ev.energy; });
    return last;
  }

  var S = {
    LOW: 2,
    energy: energyToday,
    auto: function () { var e = energyToday(); return e > 0 && e <= S.LOW; },
    manual: function () { var o = readOverride(); return o ? o.on : null; },
    isOn: function () { var m = S.manual(); return m != null ? m : S.auto(); },
    set: function (on) {
      if (!KEY) return;
      try { localStorage.setItem(KEY, JSON.stringify({ day: dayKey(), on: !!on })); } catch (e) {}
      document.documentElement.classList.toggle("small-day", !!on);
      document.dispatchEvent(new CustomEvent("todak:smallday", { detail: { on: !!on } }));
    },

    /* 새 기록이 생겼을 때 다시 계산해서 알려요 */
    refresh: function () {
      var on = S.isOn();
      document.documentElement.classList.toggle("small-day", on);
      document.dispatchEvent(new CustomEvent("todak:smallday", { detail: { on: on } }));
      return on;
    },

    /* 다른 페이지 위쪽에 붙는 안내 띠
       el: 넣을 자리, text: 이 페이지에서 바뀌는 점 */
    banner: function (el, text, restText) {
      if (!el) return;
      function paint() {
        if (window.TodakRest && TodakRest.isRest()) {
          el.hidden = false;
          el.className = "sd-banner is-rest";
          el.innerHTML =
            '<span class="sd-leaf" aria-hidden="true">💤</span>' +
            '<div class="sd-text"><b>오늘은 쉬는 날이에요</b><p>' + (restText || "아무것도 하지 않아도 괜찮아요. 기록이 비어도 실패가 아니에요.") + "</p></div>" +
            '<button type="button" class="sd-off">쉬는 날 취소</button>';
          el.querySelector(".sd-off").addEventListener("click", function () { TodakRest.set(false); });
          return;
        }
        el.className = "sd-banner";
        if (!S.isOn()) { el.hidden = true; el.innerHTML = ""; return; }
        el.hidden = false;
        el.innerHTML =
          '<span class="sd-leaf" aria-hidden="true">🌱</span>' +
          '<div class="sd-text"><b>오늘은 작은 하루 모드예요</b><p>' + text + "</p></div>" +
          '<button type="button" class="sd-off">보통 모드로 보기</button>';
        el.querySelector(".sd-off").addEventListener("click", function () { S.set(false); });
      }
      paint();
      document.addEventListener("todak:smallday", paint);
    }
  };

  /* ---------- 쉬는 날 ----------
     기록은 'rest' 이벤트로 남겨서 리포트에서도 읽어요 ({ day, on }) */
  var R = {
    dayKey: dayKey,
    map: function () {                                   // { '2026-11-23': true, … }
      var m = {};
      if (!user) return m;
      TodakStore.events("rest").forEach(function (ev) { if (ev.day) m[ev.day] = !!ev.on; });
      return m;
    },
    isRest: function (day) { return !!R.map()[day || dayKey()]; },
    set: function (on) {
      if (!user) return;
      TodakStore.log("rest", { day: dayKey(), on: !!on });
      document.documentElement.classList.toggle("rest-day", !!on);
      document.dispatchEvent(new CustomEvent("todak:smallday", { detail: { rest: !!on } }));
    }
  };

  document.documentElement.classList.toggle("small-day", S.isOn());
  document.documentElement.classList.toggle("rest-day", R.isRest());
  window.TodakSmall = S;
  window.TodakRest = R;
})();
