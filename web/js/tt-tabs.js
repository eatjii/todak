/* 토닥토닥 — '토닥이와 이야기' 위쪽 탭 (토닥이 | 토닥 타임)
   토닥 타임 탭 상태: lock(잠김·남은 조건) / open(열림) / live(대화 중·남은 시간) / done(오늘 끝)
   대화 중 남은 시간은 sessionStorage 'todak-tt-end'(끝나는 시각, ms)로 두 페이지가 같이 읽어요. */
(function () {
  var END_KEY = "todak-tt-end";
  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  var Tabs = {
    endAt: function () { var v = +get(END_KEY); return v > Date.now() ? v : 0; },
    start: function (ms) { try { sessionStorage.setItem(END_KEY, String(Date.now() + ms)); } catch (e) {} },
    extend: function (ms) { var e = Tabs.endAt(); if (e) try { sessionStorage.setItem(END_KEY, String(e + ms)); } catch (er) {} },
    stop: function () { try { sessionStorage.removeItem(END_KEY); } catch (e) {} },
    left: function () { var e = Tabs.endAt(); return e ? Math.max(0, e - Date.now()) : 0; },
    fmt: function (ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); },
    /* state: { kind: "lock", left: "2일 남음" } | { kind: "open" } | { kind: "done" } */
    paint: function (state) {
      var chip = document.querySelector("[data-tt-chip]");
      if (!chip) return;
      var tab = chip.closest(".ch-tab");
      function draw() {
        var live = Tabs.left();
        tab.classList.remove("is-lock", "is-open", "is-live", "is-done");
        if (live) {
          tab.classList.add("is-live");
          chip.innerHTML = '<i class="dot"></i>' + Tabs.fmt(live) + " 남음";
          tab.setAttribute("aria-label", "토닥 타임, 대화 중, " + Tabs.fmt(live) + " 남음");
        } else if (state.kind === "lock") {
          tab.classList.add("is-lock");
          chip.textContent = "🔒 " + state.left;
          tab.setAttribute("aria-label", "토닥 타임, 아직 잠김, " + state.left);
        } else if (state.kind === "done") {
          tab.classList.add("is-done");
          chip.textContent = "내일 다시 열려요";
          tab.setAttribute("aria-label", "토닥 타임, 오늘은 끝났어요");
        } else {
          tab.classList.add("is-open");
          chip.innerHTML = '<i class="dot"></i>열렸어요';
          tab.setAttribute("aria-label", "토닥 타임, 오늘 열렸어요");
        }
      }
      draw();
      clearInterval(Tabs._t);
      Tabs._t = setInterval(draw, 1000);
    }
  };
  window.TodakTalkTabs = Tabs;
})();
