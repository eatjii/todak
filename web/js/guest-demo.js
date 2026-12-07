/* =========================================================
   게스트(체험용) 계정 예시 기록 — TodakGuestDemo
   게스트로 로그인할 때마다, 로그인한 날 기준 지난 30일 기록을 새로 만들어요.
   - 오늘은 비워 둬요 (체험하는 사람이 직접 기록해 볼 수 있게)
   - 이전 게스트 기록은 지워지고 다시 만들어져요
   - 리포트·회복 패턴이 보이도록 일부러 경향을 넣었어요
     (7시간 이상 잔 날, 창문을 연 다음 날 에너지가 조금 높아요)
   ========================================================= */
(function () {
  var DAYS = 30;

  function careKey(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function at(d, h, m) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m || 0).toISOString(); }
  function dow(d) { return (d.getDay() + 6) % 7; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function seed(email) {
    // 날짜로 정해지는 난수: 같은 날 로그인하면 같은 기록이 나와요
    var today = new Date(Date.now() - 5 * 3600 * 1000);
    today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    var s = today.getFullYear() * 400 + today.getMonth() * 31 + today.getDate();
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }

    var ev = [], start = new Date(today); start.setDate(start.getDate() - DAYS);
    var FOODS = { breakfast: ["토스트", "바나나", "시리얼", "삼각김밥", "요거트"], lunch: ["학식 비빔밥", "편의점 도시락", "김밥", "제육덮밥", "샌드위치"], dinner: ["라면", "닭가슴살 샐러드", "김치볶음밥", "떡볶이", "된장찌개"] };
    var ACT = [
      { id: "window", t: "창문 열고 환기하기", sec: 60 }, { id: "curtain", t: "커튼 열기", sec: 10 },
      { id: "stretch-bed", t: "누운 채로 기지개", sec: 10 }, { id: "water-cup", t: "물 한 잔 마시기", sec: 30 },
      { id: "desk-one", t: "책상 위 하나 치우기", sec: 60 }, { id: "breath3", t: "숨 크게 세 번", sec: 20 }
    ];
    var rest = {}, skip = {};
    rest[9] = true; rest[22] = true;                    // 쉬는 날 두 번
    skip[4] = true; skip[15] = true; skip[16] = true;   // 기록 못 한 날 (빈 날도 괜찮아요)

    var prevWindow = false, done = {}, items = [];
    for (var i = 0; i < DAYS; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      var k = careKey(d), trend = i / DAYS;             // 한 달 동안 천천히 나아져요
      if (rest[i]) { ev.push({ type: "rest", at: at(d, 11), day: k, on: true }); prevWindow = false; continue; }
      if (skip[i]) { prevWindow = false; continue; }

      var sleep = Math.round((5 + rnd() * 3.2 + trend * .6) * 2) / 2;
      ev.push({ type: "sleep", at: at(d, 9, 10), day: k, hours: sleep, quality: sleep >= 7 ? "good" : sleep >= 6 ? "ok" : "bad" });

      var e = 1.6 + trend * 1.4 + (sleep >= 7 ? .9 : 0) + (prevWindow ? .8 : 0) + (rnd() - .5) * .8;
      e = clamp(Math.round(e), 1, 5);
      var f = clamp(Math.round(e - .5 + (rnd() - .5)), 1, 5);
      var w = clamp(Math.round(e + (rnd() - .5) * 1.2), 1, 5);
      if (rnd() < .45) ev.push({ type: "mood", at: at(d, 9, 30), day: k, slot: "morning", weather: clamp(w - 1, 1, 5), energy: clamp(e - 1, 1, 5), focus: clamp(f - 1, 1, 5), memo: "" });
      ev.push({ type: "mood", at: at(d, 21, 0), day: k, slot: "evening", weather: w, energy: e, focus: f, memo: "" });

      var mealN = clamp(Math.round(1 + trend * 1.2 + rnd() * 1.3), 0, 3);
      ["breakfast", "lunch", "dinner"].forEach(function (slot, j) {
        var ok = slot === "breakfast" ? mealN >= 3 : slot === "lunch" ? mealN >= 1 : mealN >= 2;
        ev.push({ type: "meal", at: at(d, 8 + j * 5, 30), day: k, slot: slot, done: ok, food: ok && rnd() < .7 ? pick(FOODS[slot]) : "" });
      });
      ev.push({ type: "water", at: at(d, 22, 0), day: k, cups: clamp(Math.round(2 + trend * 2.5 + rnd() * 2.5), 0, 8), ml: 0 });

      var didWindow = rnd() < .4;
      if (didWindow) ev.push({ type: "action", at: at(d, 10, 5), id: "window", title: "창문 열고 환기하기", sec: 60, done: true, partial: false });
      if (rnd() < .5) { var a = pick(ACT.slice(1)); ev.push({ type: "action", at: at(d, 15, 20), id: a.id, title: a.t, sec: a.sec, done: rnd() < .8, partial: false }); }
      if (rnd() < .45) { var mins = pick([3, 5, 10, 10, 30]); ev.push({ type: "focus", at: at(d, 16, 0), minutes: mins, planned: mins, completed: rnd() < .8 }); }
      prevWindow = didWindow;
    }
    ev.forEach(function (x) { if (x.type === "water") x.ml = x.cups * 200; });

    /* ---------- 할 일 쪼개기 ---------- */
    var first = ymd(start);
    items.push({ id: "g-class", type: "event", title: "전공 수업", date: first, time: "10:00", anytime: false, repeat: { kind: "weekdays" }, steps: [] });
    items.push({ id: "g-water", type: "daily", title: "물 한 잔 마시기", date: first, time: "", anytime: true, repeat: { kind: "daily" }, steps: [] });
    items.push({ id: "g-room", type: "daily", title: "방 정리 5분", date: first, time: "", anytime: true, repeat: { kind: "weekly", days: [0, 3] }, steps: [] });
    var TASKS = ["레포트 자료 찾기", "조별과제 회의 준비", "도서관 책 반납", "장보기", "교양 과제 제출", "빨래 개기", "발표 자료 한 장 만들기", "이메일 답장하기"];
    var titles = {};
    for (i = 0; i < DAYS; i++) {
      d = new Date(start); d.setDate(d.getDate() + i);
      var key = ymd(d), id;
      if (i % 3 === 1) {
        id = "g-t" + i; items.push({ id: id, type: "task", title: TASKS[(i / 3 | 0) % TASKS.length], date: key, time: "", anytime: true, repeat: { kind: "none" }, steps: [] });
        titles[id] = TASKS[(i / 3 | 0) % TASKS.length];
      }
      if (rest[i] || skip[i]) continue;
      var good = .55 + i / DAYS * .3;
      if (rnd() < good) { done["g-water@" + key] = 1; ev.push({ type: "taskDone", at: at(d, 13, 0), title: "물 한 잔 마시기", type2: "daily" }); }
      if ([0, 3].indexOf(dow(d)) >= 0 && rnd() < good) { done["g-room@" + key] = 1; ev.push({ type: "taskDone", at: at(d, 19, 0), title: "방 정리 5분" }); }
      if (titles["g-t" + i] && rnd() < good + .1) { done["g-t" + i + "@" + key] = 1; ev.push({ type: "taskDone", at: at(d, 18, 0), title: titles["g-t" + i] }); }
    }
    ev.forEach(function (x) { if (x.type2) delete x.type2; });
    var tk = ymd(today);
    items.push({ id: "g-today1", type: "task", title: "레포트 서론 세 줄 쓰기", date: tk, time: "", anytime: true, repeat: { kind: "none" }, steps: [] });
    items.push({ id: "g-today2", type: "daily", title: "빨래 돌리기", date: tk, time: "", anytime: true, repeat: { kind: "none" }, steps: [] });

    ev.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    try {
      localStorage.setItem("todak-data:" + email, JSON.stringify(ev));
      localStorage.setItem("todak-tasks:" + email, JSON.stringify({ items: items, done: done, moved: {}, steps: {}, dismiss: {}, carried: {} }));
      localStorage.setItem("todak-visit:" + email, careKey(today));        // '오랜만이에요' 인사는 띄우지 않아요
      localStorage.removeItem("todak-small:" + email);
      /* 게스트는 여러 사람이 같이 쓰니까, 다시 로그인하면 체험 기능을 모두 처음 상태로 되돌려요
         (토닥 타임 '오늘 1번', 토닥 친구, 공개 설정, 보낸 응원, 타이머, 대화 방식, 평가 숨기기 등) */
      ["todak-tt-used:", "todak-tt-friends:", "todak-share:", "todak-cheer-sent:", "todak-timer:", "todak-hide-rates:", "todak-tour:"]
        .forEach(function (k) { localStorage.removeItem(k + email); });
      localStorage.removeItem("todak-chat-mode");
    try { TodakStore.updateUser(email, { seenGuide: false }); } catch (e) {}   // 새로 온 게스트도 사용 방법을 처음부터 볼 수 있게
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf("todak-water-draft:" + email + ":") === 0) localStorage.removeItem(k);
      });
      ["todak-tt-end", "todak-tt-log", "todak-tt-meta", "todak-flow"].forEach(function (k) { sessionStorage.removeItem(k); });
    } catch (err) {}
  }

  /* 응원 보드 예시 (게스트에게만 보여요) */
  var CHEERS = [
    { nick: "느긋한 수달", char: "char-ok", text: "이번 주 물 마신 날이 늘었네요! 오늘도 한 잔 같이 마셔요." },
    { nick: "새벽 산책러", char: "char-calm", text: "쉬는 날도 잘 챙겼어요. 쉬는 것도 나를 돌보는 일이에요." },
    { nick: "말랑한 감자", char: "char-thumbs", text: "할 일 하나씩 끝낸 거 다 보여요. 정말 잘하고 있어요." }
  ];

  window.TodakGuestDemo = { seed: seed, cheers: CHEERS, rating: { score: 4.6, count: 128 } };
})();
