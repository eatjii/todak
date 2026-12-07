/* =========================================================
   할 일 완료 축하 효과
   - TodakCelebrate.small(el|rect) : 하나 끝냈을 때 → 체크한 자리에서 작은 폭죽 + '띵' 소리
   - TodakCelebrate.big()      : 그날 할 일을 모두 끝냈을 때 → 화면 가득 폭죽 + 박수 소리
   - 소리는 파일 없이 브라우저(Web Audio)로 직접 만들어요
   - '움직임 줄이기'를 켠 사람에게는 폭죽을 보여 주지 않아요 (소리만)
   ========================================================= */
(function () {
  var COLORS = ["#0791fe", "#ffd400", "#e0558a", "#7bc96f", "#9fd2ff", "#ffb3cb"];
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 소리 ---------- */
  var SKEY = "todak-sound";
  function muted() { try { return localStorage.getItem(SKEY) === "off"; } catch (e) { return false; } }
  var ac = null, master = null;
  function out(a) {
    if (!master || master.context !== a) {
      master = a.createGain(); master.gain.value = 2.2;
      var comp = a.createDynamicsCompressor(); master.connect(comp); comp.connect(a.destination);
    }
    return master;
  }
  function audio() {
    if (muted()) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function tone(a, freq, t, dur, vol, type) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out(a));
    o.start(t); o.stop(t + dur + 0.02);
  }
  var noiseBuf = null;
  function noise(a) {
    if (noiseBuf) return noiseBuf;
    noiseBuf = a.createBuffer(1, a.sampleRate * 0.25, a.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function burst(a, t, dur, vol, freq, q) {
    var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise(a);
    f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out(a));
    s.start(t, Math.random() * 0.1); s.stop(t + dur + 0.02);
  }
  function soundSmall() {
    var a = audio(); if (!a) return;
    var t = a.currentTime + 0.01;
    burst(a, t, 0.06, 0.25, 2400, 0.8);               // 톡 (작은 폭죽)
    tone(a, 1046.5, t + 0.02, 0.18, 0.16);            // 도
    tone(a, 1318.5, t + 0.10, 0.32, 0.14);            // 미 — 띵동
  }
  /* 손뼉 한 번: 아주 짧은 '탁' 3겹 + 짧은 울림 (실제 손뼉 소리 구조) */
  function clap(a, t, vol, freq) {
    var f = freq || 1200;
    for (var i = 0; i < 3; i++) burst(a, t + i * 0.009 + Math.random() * 0.003, 0.012, vol * 0.8, f, 0.9);
    burst(a, t + 0.028, 0.09 + Math.random() * 0.04, vol, f * 0.9, 0.8);
  }
  function fanfare(a, t) {
    [523.3, 659.3, 784, 1046.5].forEach(function (f, i) { tone(a, f, t + i * 0.09, 0.45, 0.13, "triangle"); });
  }
  // A: 짝 짝 짝짝짝 (응원 박수 리듬, 두 사람이 같이)
  function clapRhythm(a, t, vol) {
    [0, 0.32, 0.64, 0.8, 0.96].forEach(function (d) {
      clap(a, t + d, vol, 1250);
      clap(a, t + d + 0.012 + Math.random() * 0.01, vol * 0.7, 980);
    });
  }
  // B: 여러 사람이 각자 박수 (관객 박수)
  function crowd(a, t, len, vol) {
    for (var p = 0; p < 16; p++) {
      var rate = 3.6 + Math.random() * 2, at = t + Math.random() * 0.25, f = 900 + Math.random() * 900, v = vol * (0.5 + Math.random() * 0.5);
      while (at < t + len) {
        var k = (at - t) / len, env = Math.min(1, k * 5) * (k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1);
        if (env > 0.03) clap(a, at, v * env, f * (0.94 + Math.random() * 0.12));
        at += 1 / rate * (0.85 + Math.random() * 0.3);
      }
    }
  }
  /* 함성 '와아~': 여러 사람 목소리('아' 모음 울림)를 겹쳐요 */
  function voice(a, t, len, f0, vol, dest) {
    var o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f0 * 0.82, t);                       // '와' : 낮게 시작해서
    o.frequency.exponentialRampToValueAtTime(f0 * 1.25, t + 0.3);    // 확 올라가고
    o.frequency.exponentialRampToValueAtTime(f0 * 1.05, t + len);    // 높이를 유지하다 살짝 내려와요
    lfo.frequency.value = 4.5 + Math.random() * 2; lg.gain.value = f0 * 0.025;
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.25);
    g.gain.setValueAtTime(vol, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(dest);
    o.start(t); lfo.start(t); o.stop(t + len + 0.05); lfo.stop(t + len + 0.05);
  }
  function cheer(a, t, len, vol) {
    // '아' 모음 울림(포먼트) 세 개를 같이 통과시켜 사람 목소리처럼
    var bus = a.createGain(), mix = a.createGain();
    mix.gain.value = 1;
    [[1050, 6, 1], [1700, 7, 0.6], [3300, 8, 0.3]].forEach(function (fm) {
      var bp = a.createBiquadFilter(), gg = a.createGain();
      bp.type = "bandpass"; bp.frequency.value = fm[0]; bp.Q.value = fm[1]; gg.gain.value = fm[2] * 3;
      bus.connect(bp); bp.connect(gg); gg.connect(mix);
    });
    mix.connect(out(a));
    for (var i = 0; i < 18; i++) {
      var f0 = i % 3 ? 400 + Math.random() * 200 : 290 + Math.random() * 100;   // 밝고 높은 목소리 위주
      var st = t + Math.random() * 0.22;
      voice(a, st, len * (0.8 + Math.random() * 0.25), f0, vol * (0.5 + Math.random() * 0.5), bus);
    }
    // 숨소리 섞인 웅성거림
    for (var k = 0; k < Math.ceil(len / 0.2); k++) {
      var at = t + k * 0.2, kk = k * 0.2 / len, env = Math.min(1, kk * 5) * (kk > 0.6 ? Math.max(0, 1 - (kk - 0.6) / 0.4) : 1);
      if (env > 0.03) { burst(a, at, 0.24, vol * 0.4 * env, 1300, 1.5); burst(a, at + 0.1, 0.24, vol * 0.3 * env, 2200, 2); }
    }
  }
  /* 폭죽 한 발: '펑'(낮은 울림) + 뒤따르는 '타다닥'(불꽃 튀는 소리) */
  function firework(a, t, vol) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.9, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + 0.35);
    burst(a, t, 0.22, vol * 0.7, 500, 0.6);                 // 펑
    for (var i = 0; i < 16; i++) {                          // 타다닥
      var at = t + 0.12 + Math.random() * 0.55;
      burst(a, at, 0.015 + Math.random() * 0.02, vol * (0.15 + Math.random() * 0.2), 3500 + Math.random() * 3000, 2);
    }
  }
  var FIRE_AT = [0, 0.32, 0.62, 0.95, 1.25, 1.55];          // 화면 폭죽이 터지는 시간과 같아요
  var VARIANT = "G";   // 폭죽 + 함성
  function soundBig(v) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + 0.02;
    v = v || VARIANT;
    fanfare(a, t);
    if (v === "A") clapRhythm(a, t + 0.5, 0.5);
    else if (v === "B") crowd(a, t + 0.45, 2.6, 0.32);
    else if (v === "C") { clapRhythm(a, t + 0.5, 0.45); crowd(a, t + 1.55, 2.2, 0.28); }
    else if (v === "D") cheer(a, t + 0.4, 2.2, 0.055);
    else if (v === "E") { cheer(a, t + 0.4, 2.2, 0.045); crowd(a, t + 0.55, 2.6, 0.2); }
    else if (v === "F") { clapRhythm(a, t + 0.45, 0.42); cheer(a, t + 1.45, 2.0, 0.045); crowd(a, t + 1.5, 2.2, 0.18); }
    else { FIRE_AT.forEach(function (d, i) { firework(a, t + d, i ? 0.45 : 0.55); }); cheer(a, t + 0.35, 2.4, 0.05); }
  }

  /* 짧게 울리는 음 (딸깍 소리의 '몸통') */
  function ring(a, t, f, dur, vol) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.85, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + dur + 0.02);
  }
  function blip(a, t, f1, f2, dur, vol, type) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.75);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + dur + 0.02);
  }
  /* 클릭 소리 */
  function soundClick(v, at) {
    var a = audio(); if (!a) return;
    var t = at != null ? at : a.currentTime + 0.005;
    v = v || "A";
    if (v === "A") {                                   // 톡: 말랑한 버튼
      var o = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); g.connect(out(a)); o.start(t); o.stop(t + 0.1);
    } else if (/^A[1-4]$/.test(v)) {                   // 톡 계열
      var P = {
        A1: [1300, 750, 0.05, 0.2, "sine"],              // 톡 (조금 더 높고 짧게)
        A2: [620, 360, 0.09, 0.26, "sine"],              // 통 (낮고 둥글게)
        A3: [1100, 700, 0.06, 0.16, "triangle"],         // 톡 + 반짝 (끝에 작은 고음)
        A4: [800, 480, 0.07, 0.2, "sine"]                // 토독 (두 번 튀기기)
      }[v];
      blip(a, t, P[0], P[1], P[2], P[3], P[4]);
      if (v === "A3") blip(a, t + 0.03, 2400, 2100, 0.06, 0.05, "sine");
      if (v === "A4") blip(a, t + 0.07, 1000, 600, 0.05, 0.12, "sine");
      if (v === "A2") burst(a, t, 0.01, 0.08, 1200, 1);
    } else if (v === "B") {                            // 딸깍: 스위치
      burst(a, t, 0.012, 0.35, 3800, 2.5);
      burst(a, t + 0.035, 0.01, 0.2, 2600, 2.5);
    } else if (v === "B1") {                           // 마우스 딸깍: 아주 짧고 단단하게
      burst(a, t, 0.006, 0.5, 5000, 3);
      ring(a, t, 2200, 0.025, 0.08);
      burst(a, t + 0.022, 0.005, 0.22, 4200, 3);
    } else if (v === "B2") {                           // 볼펜 딸깍: 조금 낮고 통통하게
      burst(a, t, 0.01, 0.45, 2400, 2);
      ring(a, t, 1100, 0.05, 0.12);
      burst(a, t + 0.05, 0.008, 0.25, 3000, 2.5);
      ring(a, t + 0.05, 1400, 0.03, 0.06);
    } else if (v === "B3") {                           // 똑딱: 가볍고 높게 한 번
      burst(a, t, 0.007, 0.4, 6500, 3);
      ring(a, t, 3200, 0.02, 0.07);
    } else if (v === "B4") {                           // 키보드 딸깍: 딸깍 + 바닥에 닿는 '톡'
      burst(a, t, 0.008, 0.4, 4200, 2.5);
      ring(a, t + 0.012, 520, 0.05, 0.14);
      burst(a, t + 0.012, 0.03, 0.18, 700, 1.2);
    } else {                                           // 뽁: 물방울
      var o2 = a.createOscillator(), g2 = a.createGain();
      o2.type = "sine"; o2.frequency.setValueAtTime(600, t); o2.frequency.exponentialRampToValueAtTime(1500, t + 0.05);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.2, t + 0.006); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o2.connect(g2); g2.connect(out(a)); o2.start(t); o2.stop(t + 0.11);
    }
  }

  /* 다이얼 '틱' 소리 (슬라이더를 한 칸 움직일 때). ratio 0~1 이면 높을수록 살짝 높은 소리 */
  var lastTick = 0;
  function soundTick(ratio, at) {
    var a = audio(); if (!a) return;
    var now = performance.now();
    if (at == null && now - lastTick < 28) return;   // 아주 빠르게 밀 때 소리가 뭉치지 않게
    lastTick = now;
    var t = at != null ? at : a.currentTime + 0.003;
    var r = Math.max(0, Math.min(1, ratio || 0));
    burst(a, t, 0.006, 0.28, 4800 + r * 1200, 3);    // 딱
    blip(a, t, 1900 + r * 900, 1700 + r * 800, 0.03, 0.07, "sine");   // 띡
  }

  /* ---------- 폭죽 (캔버스) ---------- */
  var cv = null, ctx = null, parts = [], running = false;
  function canvas() {
    if (cv) return;
    cv = document.createElement("canvas");
    cv.className = "todak-confetti";
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300";
    document.body.appendChild(cv);
    ctx = cv.getContext("2d");
    resize(); window.addEventListener("resize", resize);
  }
  function resize() {
    var r = window.devicePixelRatio || 1;
    cv.width = innerWidth * r; cv.height = innerHeight * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  }
  function spawn(x, y, n, speed, life, gravity) {
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2, sp = speed * (0.45 + Math.random() * 0.55);
      parts.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - speed * 0.25,
        g: gravity, life: life * (0.7 + Math.random() * 0.5), age: 0,
        size: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: Math.random() < 0.55 ? "rect" : Math.random() < 0.5 ? "dot" : "star"
      });
    }
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function star(c, r) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var rr = i % 2 ? r * 0.45 : r, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      c[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  var last = 0;
  function loop(now) {
    var dt = last ? Math.min(32, now - last) / 16.67 : 1; last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) {
      p.age += dt;
      if (p.age > p.life) return false;
      p.vx *= Math.pow(0.97, dt); p.vy = p.vy * Math.pow(0.97, dt) + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.life - p.age) / 18);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      if (p.shape === "rect") ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      else if (p.shape === "dot") { ctx.beginPath(); ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2); ctx.fill(); }
      else star(ctx, p.size / 1.6);
      ctx.restore();
      return true;
    });
    if (parts.length) requestAnimationFrame(loop);
    else { running = false; last = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function small(el) {
    soundSmall();
    if (reduce) return;
    canvas();
    var x = innerWidth / 2, y = innerHeight / 2;
    var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : el;
    if (r && r.width != null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    spawn(x, y, 26, 7, 46, 0.22);
  }
  function big(v) {
    soundBig(v);
    if (reduce) return;
    canvas();
    var W = innerWidth, H = innerHeight;
    [[0.5, 0.35, 0], [0.22, 0.3, 320], [0.78, 0.3, 620], [0.35, 0.2, 950], [0.65, 0.22, 1250], [0.5, 0.28, 1550]].forEach(function (b) {
      setTimeout(function () { spawn(W * b[0], H * b[1], 70, 11, 80, 0.16); }, b[2]);
    });
    // 위에서 꽃가루처럼 내려오는 종이
    for (var i = 0; i < 8; i++) setTimeout(function () {
      for (var k = 0; k < 10; k++) parts.push({
        x: Math.random() * W, y: -10, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 2, g: 0.08,
        life: 260, age: 0, size: 6 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)], shape: "rect"
      });
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, 200 + i * 220);
  }

  /* ---------- 클릭할 수 있는 곳을 누르면 '톡'(A1) ---------- */
  var CLICKABLE = 'button, a[href], [role="button"], [role="tab"], [role="switch"], summary, select, label, ' +
    'input[type="checkbox"], input[type="radio"], input[type="submit"], input[type="button"], input[type="date"], input[type="time"]';
  // 할 일 완료 체크는 축하 소리('띵동')가 따로 나와서 여기서는 빼요
  var SKIP = '[data-act="check"], #todo-list input, #todo-list label, [data-no-click-sound]';
  var lastAt = 0;
  function clickTarget(e) {
    var el = e.target && e.target.closest ? e.target.closest(CLICKABLE) : null;
    if (!el || el.closest(SKIP)) return null;
    if (el.disabled || el.getAttribute("aria-disabled") === "true") return null;
    return el;
  }
  // 마우스는 누르는 순간 바로 (링크로 넘어가기 전에 소리가 나도록), 터치·키보드는 click 때
  document.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch" || e.button !== 0 || !clickTarget(e)) return;
    lastAt = Date.now(); soundClick("A1");
  }, true);
  document.addEventListener("click", function (e) {
    if (Date.now() - lastAt < 700 || !clickTarget(e)) return;
    soundClick("A1");
  }, true);

  /* ---------- 소리 끄기 · 켜기 버튼 (모든 페이지 왼쪽 아래) ---------- */
  var ICON_ON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var ICON_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  function soundButton() {
    if (document.getElementById("sound-toggle")) return;
    var css = document.createElement("style");
    css.textContent =
      ".sound-toggle{position:fixed;left:18px;bottom:18px;z-index:160;display:grid;place-items:center;width:48px;height:48px;padding:0;" +
      "border:2px solid var(--blue,#0791fe);border-radius:99px;background:rgba(255,255,255,.92);color:var(--blue,#0791fe);" +
      "font:800 13px var(--font-body,inherit);box-shadow:0 6px 20px rgba(7,80,160,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);cursor:pointer;transition:transform .15s}" +
      ".sound-toggle:hover{transform:translateY(-2px)}" +
      ".sound-toggle[aria-pressed=\"false\"]{border-color:#c9d3de;color:#8a96a3}" +
      ".sound-toggle .st-txt{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
      "body.auth-locked .sound-toggle,body.sheet-locked .sound-toggle{display:none}" +
      "@media (max-width:760px){.sound-toggle{left:12px;bottom:12px;width:44px;height:44px}" +
      "body.flow-on .sound-toggle{bottom:142px}}";
    document.head.appendChild(css);
    var b = document.createElement("button");
    b.type = "button"; b.id = "sound-toggle"; b.className = "sound-toggle";
    b.setAttribute("data-no-click-sound", "");
    function paint() {
      var on = !muted();
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "소리 끄기" : "소리 켜기");
      b.title = on ? "소리 끄기" : "소리 켜기";
      b.innerHTML = (on ? ICON_ON : ICON_OFF) + '<span class="st-txt">' + (on ? "소리 켜짐" : "소리 꺼짐") + "</span>";
    }
    b.addEventListener("click", function () {
      try { localStorage.setItem(SKEY, muted() ? "on" : "off"); } catch (e) {}
      paint();
      if (!muted()) soundClick("A1");
    });
    paint();
    document.body.appendChild(b);
  }
  if (document.body) soundButton(); else document.addEventListener("DOMContentLoaded", soundButton);

  window.TodakCelebrate = { small: small, big: big, click: soundClick, tick: soundTick, muted: muted };
})();
