/* 토닥토닥 — 생활 리포트 '서로 토닥' 탭
   - 내 리포트 공개 설정(기본 비공개)과 보여 줄 항목·'작은 성공' 한 줄 → localStorage에 저장
   - 목표별 보기, 정해진 문구로만 응원 (한 사람에게 하루 한 번)
   - 다른 사람의 리포트와 토닥 이야기는 서버 연결 전까지 체험용 예시예요 */
(function () {
  var user = TodakStore.currentUser();
  if (!user) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var toastT;
  function toast(m) {
    var t = $("#toast"); t.textContent = m; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* 이번 주(월~일) */
  var now = new Date(), dow = (now.getDay() + 6) % 7;
  var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow), sun = new Date(mon.getTime() + 6 * 86400000);
  function md(d) { return (d.getMonth() + 1) + "월 " + d.getDate() + "일"; }
  $("#week-range").textContent = md(mon) + " ~ " + md(sun);
  var DAY = now.getFullYear() + "-" + (now.getMonth() + 1) + "-" + now.getDate();

  /* 내 프로필 아이콘 */
  var av = user.avatar || { icon: "hand-palm.svg", bg: "#ffd400" };
  $$("[data-avatar]").forEach(function (el) {
    el.style.backgroundColor = av.bg;
    var img = el.querySelector("img"); if (img) img.src = av.icon === "symbol" ? "assets/symbol-heart.png" : "assets/icons/" + av.icon;
  });

  /* ---------- 내 공개 설정 ---------- */
  var SKEY = "todak-share:" + user.email;
  var share = load(SKEY, { on: false, items: { days: true, water: true, tasks: true, win: true }, win: "" });
  function paintShare() {
    var sw = $("#pub-sw");
    sw.setAttribute("aria-checked", String(share.on));
    sw.firstChild.nodeValue = share.on ? "공개 중 " : "공개하기 ";
    $("#my-share").classList.toggle("on", share.on);
    var shown = [["days", "기록한 날 수"], ["water", "물"], ["tasks", "끝낸 할 일"], ["win", "'작은 성공' 한 줄"]]
      .filter(function (x) { return share.items[x[0]]; }).map(function (x) { return x[1]; });
    $("#pub-title").textContent = share.on ? "내 리포트를 공개하고 있어요" : "내 리포트는 지금 비공개예요";
    $("#pub-title").nextElementSibling.textContent = share.on
      ? (shown.length ? shown.join(" · ") + "만 보여요. 기분과 메모는 보이지 않아요." : "보여 줄 항목을 하나 이상 골라 주세요.")
      : "공개하면 기록한 날 수·물·끝낸 할 일과 '작은 성공' 한 줄만 보여요. 기분과 메모는 보이지 않아요.";
    $$("#share-set [data-k]").forEach(function (c) { c.checked = !!share.items[c.getAttribute("data-k")]; });
    $("#win-input").value = share.win || "";
  }
  function toggleShare() {
    share.on = !share.on; save(SKEY, share); paintShare();
    toast(share.on ? "내 리포트를 공개했어요. 언제든 다시 끌 수 있어요." : "내 리포트를 비공개로 바꿨어요.");
  }
  $("#pub-sw").addEventListener("click", toggleShare);
  $("#pub-sw").addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggleShare(); } });
  $("#set-btn").addEventListener("click", function (e) {
    e.preventDefault();
    var p = $("#share-set"); p.hidden = !p.hidden;
    this.setAttribute("aria-expanded", String(!p.hidden));
  });
  $("#share-set").addEventListener("change", function (e) {
    var c = e.target.closest("[data-k]"); if (!c) return;
    share.items[c.getAttribute("data-k")] = c.checked; save(SKEY, share); paintShare();
  });
  $("#win-form").addEventListener("submit", function (e) {
    e.preventDefault();
    share.win = $("#win-input").value.trim(); save(SKEY, share);
    toast(share.win ? "이번 주 작은 성공을 적었어요" : "작은 성공 한 줄을 지웠어요");
  });
  paintShare();

  /* ---------- 목표별 보기 ---------- */
  $("#filters").addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b) return;
    var g = b.getAttribute("data-g"), n = 0;
    $$("#filters [data-g]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    $$("#peers .peer").forEach(function (c) {
      var show = g === "all" || c.getAttribute("data-g") === g;
      c.hidden = !show; if (show) n++;
    });
    $("#peers-empty").hidden = n > 0;
  });

  /* ---------- 응원 (한 사람에게 하루 한 번, 정해진 문구만) ---------- */
  var CKEY = "todak-cheer-sent:" + user.email;
  var sent = load(CKEY, {});
  Object.keys(sent).forEach(function (k) { if (sent[k].day !== DAY) delete sent[k]; });
  function paintCheers() {
    $$("#peers .peer").forEach(function (c) {
      var id = c.getAttribute("data-id"), s = sent[id], got = $("[data-got]", c);
      $$("[data-cheers] button", c).forEach(function (b, i) {
        var on = s && s.i === i;
        b.classList.toggle("sent", !!on);
        b.setAttribute("aria-pressed", String(!!on));
      });
      got.textContent = +got.getAttribute("data-got") + (s ? 1 : 0);
    });
    $$("[data-story]").forEach(function (b, i) {
      var on = !!sent["story-" + i], n = +b.getAttribute("data-n") + (on ? 1 : 0);
      b.classList.toggle("sent", on); b.setAttribute("aria-pressed", String(on));
      b.textContent = "👏 응원 " + n;
    });
  }
  $("#peers").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cheers] button"); if (!b) return;
    var c = b.closest(".peer"), id = c.getAttribute("data-id"), i = $$("[data-cheers] button", c).indexOf(b);
    var nick = $(".who b", c).textContent;
    if (sent[id] && sent[id].i === i) { delete sent[id]; toast("응원을 거뒀어요"); }
    else {
      var had = !!sent[id];
      sent[id] = { i: i, day: DAY };
      toast(had ? nick + "님에게 보낼 응원을 바꿨어요" : nick + "님에게 '" + b.textContent.replace(/^\S+\s/, "") + "' 응원을 보냈어요");
    }
    save(CKEY, sent); paintCheers();
  });
  $$("[data-story]").forEach(function (b, i) {
    b.addEventListener("click", function () {
      var k = "story-" + i;
      if (sent[k]) delete sent[k]; else sent[k] = { day: DAY };
      save(CKEY, sent); paintCheers();
    });
  });
  paintCheers();
})();
