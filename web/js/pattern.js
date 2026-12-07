/* =========================================================
   나만의 회복 패턴 찾기 (TodakPattern)
   최근 기록에서 "이걸 한 날(또는 다음 날) 에너지가 더 높았다"를 찾아요.
   - 비교: 그 행동을 한 날 vs 안 한 날의 에너지 평균 (오늘의 나 기록)
   - 양쪽 모두 3일 이상 있고, 차이가 0.5단계 이상일 때만 알려 줘요
   - 함께 나타난 경향일 뿐, 원인이라고 단정하지 않아요
   ========================================================= */
(function () {
  var MIN_DAYS = 3, MIN_DIFF = 0.5, NEED_MOOD_DAYS = 7, WINDOW = 60;

  /* 작은 행동 분류 → 사람이 읽는 말 */
  var CAT = {
    "몸": { label: "몸을 움직인", icon: "🙆", tip: "기지개나 스트레칭처럼 몸을 조금 움직여 볼까요?" },
    "바깥": { label: "바깥에 나간", icon: "🚶", tip: "현관 앞이라도 잠깐 나가 볼까요?" },
    "환기·빛": { label: "창문을 열거나 햇빛을 들인", icon: "🌤️", tip: "커튼을 열거나 창문을 잠깐 열어 볼까요?" },
    "정리": { label: "주변을 조금 정리한", icon: "🧺", tip: "책상 위 하나만 치워 볼까요?" },
    "물·씻기": { label: "물을 마시거나 씻은", icon: "💧", tip: "물 한 잔이나 세수부터 해 볼까요?" },
    "마음": { label: "숨을 고르며 마음을 돌본", icon: "🌬️", tip: "숨을 크게 세 번 쉬어 볼까요?" },
    "내가 만든": { label: "내가 정한 행동을 한", icon: "✏️", tip: "내가 정한 작은 행동을 해 볼까요?" }
  };

  /* 토닥 하루는 새벽 5시에 시작해요 */
  function dayKey(d) {
    d = new Date(new Date(d).getTime() - 5 * 3600 * 1000);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function parse(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function nextKey(k) { var d = parse(k); d.setDate(d.getDate() + 1); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function r1(v) { return Math.round(v * 10) / 10; }

  function collect(now) {
    var since = new Date(now); since.setDate(since.getDate() - WINDOW);
    function recent(ev) { return new Date(ev.at) >= since; }

    // 날짜별 에너지 (칸마다 마지막 기록의 평균)
    var slots = {};
    TodakStore.events("mood").filter(recent).forEach(function (e) {
      if (!e.day || !e.energy) return;
      (slots[e.day] = slots[e.day] || {})[e.slot] = e.energy;
    });
    var energy = {};
    Object.keys(slots).forEach(function (d) {
      var v = Object.keys(slots[d]).map(function (s) { return slots[d][s]; });
      energy[d] = avg(v);
    });

    var sleep = {}, water = {}, mealMap = {}, acts = {}, focus = {}, tasks = {};
    TodakStore.events("sleep").filter(recent).forEach(function (e) { if (e.day && e.hours > 0) sleep[e.day] = e.hours; });
    TodakStore.events("water").filter(recent).forEach(function (e) { if (e.day) water[e.day] = e.cups || 0; });
    TodakStore.events("meal").filter(recent).forEach(function (e) { if (e.day) (mealMap[e.day] = mealMap[e.day] || {})[e.slot] = !!e.done; });
    var meals = {};
    Object.keys(mealMap).forEach(function (d) { meals[d] = Object.keys(mealMap[d]).filter(function (s) { return mealMap[d][s]; }).length; });
    TodakStore.events("action").filter(recent).forEach(function (e) {
      if (!e.done && !e.partial) return;
      var a = window.TodakActions && TodakActions.find(e.id);
      var cat = a ? a.cat : "내가 만든", d = dayKey(e.at);
      (acts[d] = acts[d] || {})[cat] = true;
    });
    TodakStore.events("focus").filter(recent).forEach(function (e) { focus[dayKey(e.at)] = true; });
    TodakStore.events("taskDone").filter(recent).forEach(function (e) { tasks[dayKey(e.at)] = true; });
    return { energy: energy, sleep: sleep, water: water, meals: meals, acts: acts, focus: focus, tasks: tasks };
  }

  /* days: 비교할 날짜들, test(d): 그 날 했는지, next: 다음 날 에너지와 비교할지 */
  function compare(D, days, test, next) {
    var withE = [], withoutE = [];
    days.forEach(function (d) {
      var e = D.energy[next ? nextKey(d) : d];
      if (e == null) return;
      (test(d) ? withE : withoutE).push(e);
    });
    if (withE.length < MIN_DAYS || withoutE.length < MIN_DAYS) return null;
    var a = avg(withE), b = avg(withoutE);
    return { diff: r1(a - b), withAvg: r1(a), withoutAvg: r1(b), nWith: withE.length, nWithout: withoutE.length };
  }

  function find(now) {
    now = now || new Date();
    var D = collect(now);
    var moodDays = Object.keys(D.energy);
    var out = { moodDays: moodDays.length, need: NEED_MOOD_DAYS, findings: [] };
    if (moodDays.length < NEED_MOOD_DAYS) return out;

    function push(key, r, o) {
      if (!r || r.diff < MIN_DIFF) return;
      o.key = key; for (var k in r) o[k] = r[k];
      out.findings.push(o);
    }
    var sleepDays = Object.keys(D.sleep);
    push("sleep", compare(D, sleepDays, function (d) { return D.sleep[d] >= 7; }, false),
      { icon: "😴", what: "7시간 이상 잔 날", when: "그날", tip: "오늘은 평소보다 30분 일찍 누워 볼까요?", page: "care.html" });
    push("meals", compare(D, Object.keys(D.meals), function (d) { return D.meals[d] >= 2; }, false),
      { icon: "🍚", what: "두 끼 이상 챙겨 먹은 날", when: "그날", tip: "간단한 한 끼를 하나 더 챙겨 볼까요?", page: "care.html" });
    push("water", compare(D, Object.keys(D.water), function (d) { return D.water[d] >= 4; }, false),
      { icon: "💧", what: "물을 4잔 이상 마신 날", when: "그날", tip: "머리맡에 물 한 잔을 두어 볼까요?", page: "care.html" });

    // 작은 행동·타이머·할 일은 '다음 날' 에너지와 비교 (기록을 남긴 날끼리)
    var active = moodDays;
    Object.keys(CAT).forEach(function (c) {
      push("act:" + c, compare(D, active, function (d) { return !!(D.acts[d] && D.acts[d][c]); }, true),
        { icon: CAT[c].icon, what: "‘" + c + "’ 작은 행동을 한 날", label: CAT[c].label + " 날", when: "다음 날", cat: c, tip: CAT[c].tip, page: "today.html" });
    });
    push("focus", compare(D, active, function (d) { return !!D.focus[d]; }, true),
      { icon: "⏱", what: "집중 타이머를 쓴 날", when: "다음 날", tip: "3분 타이머로 가볍게 시작해 볼까요?", page: "main.html#timer" });
    push("tasks", compare(D, active, function (d) { return !!D.tasks[d]; }, true),
      { icon: "✅", what: "할 일을 하나라도 끝낸 날", when: "다음 날", tip: "아주 작은 할 일 하나만 끝내 볼까요?", page: "tasks.html" });

    out.findings.sort(function (x, y) { return y.diff - x.diff; });
    return out;
  }

  /* 한 문장으로 */
  function sentence(f) {
    var subj = f.label || f.what;
    return f.when === "다음 날"
      ? subj + "의 다음 날, 에너지가 평균 " + f.diff + "단계 높았어요."
      : subj + "은 에너지가 평균 " + f.diff + "단계 높았어요.";
  }

  window.TodakPattern = { find: find, sentence: sentence, CAT: CAT, NEED: NEED_MOOD_DAYS, WINDOW: WINDOW };
})();
