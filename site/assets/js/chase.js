/* The hero chase: the visitor steers the chasing burger (pointer or horizontal drag);
   a catch takes a bite out of the runner, three bites and a fresh one drops in.
   Units are SVG user units: the scene is 400 tall and W wide (W follows the stage's shape). */
(function () {
  'use strict';
  const stage = document.getElementById('stage');
  if (!stage) return;
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = $('scene'), runEl = $('runner'), chEl = $('chaser'), rBody = $('rBody'), holes = $('holes');
  const pop = $('pop'), scoreEl = $('score'), pauseBtn = $('pause'), shC = $('shC'), shR = $('shR');
  const legs = { c: [$('cLB'), $('cLF')], r: [$('rLB'), $('rLF')] };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const st = { W: 1200, G: 352, M: 90 };
  const VC = 300, VR = 240, GRAV = 1600;
  const ch = { x: 300, v: 0, y: 0, vy: 0, dir: 1, ph: 0, S: 1, pt: 0 };
  const rn = { x: 760, v: 0, y: 0, vy: 0, dir: 1, ph: 0, S: 0.78, pt: 0, air: false, gone: false, corner: false, dodge: false };
  let ptr = null, score = 0, bites = 0, cool = 0, popT = -1, popX = 0, time = 0;
  let running = true, visible = true, raf = 0, last = 0;

  const puffs = [];
  for (let i = 0; i < 12; i++) {
    const e = document.createElementNS(NS, 'circle');
    e.setAttribute('class', 'ink');
    e.setAttribute('opacity', '0');
    $('puffs').appendChild(e);
    puffs.push({ e, t: 1 });
  }
  function puff(x, y) {
    const p = puffs.find((q) => q.t >= 0.5) || puffs[0];
    p.t = 0;
    p.e.setAttribute('cx', x.toFixed(1));
    p.e.setAttribute('cy', y.toFixed(1));
  }

  function addBite(n) {
    const cx = -300 + (n - 1) * 65, cy = 244 + (n % 2 ? 0 : 16), r = 120;
    let h = `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
    for (let a = -60; a <= 60; a += 15) {
      const q = a * Math.PI / 180;
      h += `<circle cx="${(cx + r * Math.cos(q)).toFixed(1)}" cy="${(cy + r * Math.sin(q)).toFixed(1)}" r="14"/>`;
    }
    holes.insertAdjacentHTML('beforeend', h);
    rBody.setAttribute('mask', 'url(#runBite)');
  }
  function clearBites() { bites = 0; holes.innerHTML = ''; rBody.removeAttribute('mask'); }

  function leap() {
    const side = ch.x > rn.x ? 1 : -1;
    const tx = clamp(ch.x + side * 270, st.M, st.W - st.M);
    rn.air = true; rn.corner = false; rn.vy = 720; rn.y = 0.01;
    rn.v = (tx - rn.x) / (2 * 720 / GRAV);
    rn.dir = Math.sign(rn.v) || 1;
  }
  function respawn() {
    clearBites();
    rn.gone = false; runEl.classList.remove('gone');
    rn.x = ch.x < st.W / 2 ? st.W - st.M : st.M;
    rn.y = 460; rn.vy = 0; rn.v = 0; rn.air = true;
    rn.dir = ch.x < rn.x ? 1 : -1;
  }
  function catchIt() {
    score++; bites++;
    scoreEl.textContent = String(score);
    addBite(bites);
    ch.vy = 420; ch.y = 0.01;
    popX = (rn.x + ch.x) / 2; popT = 0; cool = 1.1;
    if (bites >= 3) {
      rn.gone = true;
      for (let i = 0; i < 6; i++) puff(rn.x + (i - 2.5) * 18, st.G - 30 - (i % 2) * 30);
      setTimeout(() => runEl.classList.add('gone'), 120);
      setTimeout(respawn, 900);
    } else {
      leap();
    }
  }

  function step(dt) {
    const { W, M, G } = st;
    time += dt; cool -= dt;
    const target = ptr != null ? ptr : rn.gone ? ch.x : rn.x;
    let want = clamp((target - ch.x) * 3.2, -VC, VC);
    if (Math.abs(target - ch.x) < 8) want = 0;
    ch.v += (want - ch.v) * Math.min(1, dt * 5);
    ch.x = clamp(ch.x + ch.v * dt, M, W - M);
    if (ch.y > 0) { ch.vy -= GRAV * dt; ch.y += ch.vy * dt; if (ch.y <= 0) { ch.y = 0; ch.vy = 0; } }

    const d = rn.x - ch.x;
    if (rn.air) {
      rn.x = clamp(rn.x + rn.v * dt, M, W - M);
      rn.vy -= GRAV * dt; rn.y += rn.vy * dt;
      if (rn.y <= 0) { rn.y = 0; rn.vy = 0; rn.air = false; rn.v *= 0.3; }
    } else if (!rn.gone) {
      const w = Math.abs(d) < 380 ? Math.sign(d || 1) * VR : 0;
      rn.v += (w - rn.v) * Math.min(1, dt * 4);
      rn.x += rn.v * dt;
      if (rn.x < M || rn.x > W - M) {
        rn.x = clamp(rn.x, M, W - M); rn.v = 0;
        if (!rn.corner) { rn.corner = true; rn.dodge = Math.random() < 0.35; }
      } else if (Math.abs(rn.v) > 60) {
        rn.corner = false;
      }
      if (rn.corner && rn.dodge && Math.abs(d) < 210 && cool <= 0) leap();
      if (Math.abs(d) < 110 && cool <= 0 && !rn.air) catchIt();
    }

    for (const k of [ch, rn]) {
      if (k.y === 0) k.ph += Math.abs(k.v) * dt * 0.045;
      k.pt -= dt;
      if (k.y === 0 && Math.abs(k.v) > 170 && k.pt <= 0 && !(k === rn && rn.gone)) {
        puff(k.x - k.dir * 30 * k.S, G - 6);
        k.pt = 0.08;
      }
    }
    for (const p of puffs) {
      if (p.t < 0.5) {
        p.t += dt;
        p.e.setAttribute('r', (5 + p.t * 32).toFixed(1));
        p.e.setAttribute('opacity', (0.26 * (1 - p.t / 0.5)).toFixed(3));
      } else {
        p.e.setAttribute('opacity', '0');
      }
    }
    if (popT >= 0) {
      popT += dt;
      pop.setAttribute('x', popX.toFixed(1));
      pop.setAttribute('y', (G - 160 - popT * 50).toFixed(1));
      pop.setAttribute('opacity', (popT < 0.1 ? popT * 10 : Math.max(0, 1 - (popT - 0.1) / 0.8)).toFixed(2));
      if (popT > 0.9) { popT = -1; pop.setAttribute('opacity', '0'); }
    }
  }

  function drawChar(k, el, lg, sh) {
    const f = Math.min(1, Math.abs(k.v) / 120);
    if (k.v > 25) k.dir = 1; else if (k.v < -25) k.dir = -1;
    const a = k.y > 0 ? 32 : Math.sin(k.ph) * 38 * f;
    const bob = k.y > 0 ? 0 : Math.abs(Math.sin(k.ph)) * 5 * f;
    const jitter = k === rn && rn.corner && !rn.air ? Math.sin(time * 70) * 1.5 : 0;
    el.setAttribute('transform', `translate(${(k.x + jitter).toFixed(1)},${(st.G - k.y - bob).toFixed(1)}) scale(${k.dir * k.S},${k.S})`);
    lg[0].setAttribute('transform', `translate(-20,-36) rotate(${(-a).toFixed(1)})`);
    lg[1].setAttribute('transform', `translate(20,-36) rotate(${a.toFixed(1)})`);
    sh.setAttribute('cx', k.x.toFixed(1));
    sh.setAttribute('rx', (78 * k.S * Math.max(0.3, 1 - k.y / 260)).toFixed(1));
  }
  function draw() {
    drawChar(rn, runEl, legs.r, shR);
    drawChar(ch, chEl, legs.c, shC);
    shR.setAttribute('opacity', rn.gone ? '0' : '1');
  }

  function frame(ts) {
    raf = 0;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    step(dt); draw();
    if (running && visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && running && visible) { last = 0; raf = requestAnimationFrame(frame); } }

  function bottle(cx, h, G, mustard) {
    const bw = mustard ? 28 : 36, bh = 130 * h, sh = 34 * h, top = G - bh - sh;
    return `M${cx - bw} ${G}V${G - bh}Q${cx - bw} ${top} ${cx - 12} ${top - 8}V${top - 26}H${cx + 12}V${top - 8}` +
      `Q${cx + bw} ${top} ${cx + bw} ${G - bh}V${G}ZM${cx - 7} ${top - 26}L${cx - 2} ${top - (mustard ? 58 : 44)}H${cx + 2}L${cx + 7} ${top - 26}Z`;
  }
  function layout() {
    const r = stage.getBoundingClientRect();
    if (!r.height) return;
    const W = Math.max(480, Math.round(400 * r.width / r.height));
    st.W = W; st.M = W < 760 ? 56 : 90;
    svg.setAttribute('viewBox', `0 0 ${W} 400`);
    $('floor').setAttribute('width', W);
    $('floorLine').setAttribute('x2', W);
    $('sun').setAttribute('transform', `translate(${W - (W < 760 ? 90 : 160)} ${W < 760 ? 96 : 110})`);
    $('bottles').innerHTML = [[0.06, 1, 0], [0.15, 0.72, 1], [0.72, 0.9, 1], [0.86, 1.15, 0]]
      .map(([fx, h, m]) => `<path class="bottle" d="${bottle(Math.round(W * fx), h, st.G, m)}"/>`).join('');
    ch.x = clamp(ch.x, st.M, W - st.M);
    rn.x = clamp(rn.x, st.M, W - st.M);
    draw();
  }

  const resizeWatch = new ResizeObserver(layout);
  resizeWatch.observe(stage);
  const viewWatch = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; kick(); });
  viewWatch.observe(stage);

  function setPtr(e) { const r = stage.getBoundingClientRect(); ptr = (e.clientX - r.left) / r.width * st.W; }
  stage.addEventListener('pointermove', (e) => { setPtr(e); kick(); });
  stage.addEventListener('pointerdown', (e) => { setPtr(e); kick(); });
  stage.addEventListener('pointerleave', () => { ptr = null; });
  stage.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') ptr = null; });
  stage.addEventListener('pointercancel', () => { ptr = null; });
  pauseBtn.addEventListener('click', () => {
    running = !running;
    if (!running && raf) { cancelAnimationFrame(raf); raf = 0; }
    pauseBtn.textContent = running ? '暂停追逐' : '接着追';
    pauseBtn.setAttribute('aria-pressed', String(!running));
    kick();
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    running = false;
    pauseBtn.textContent = '开始追';
    pauseBtn.setAttribute('aria-pressed', 'true');
    layout();
    ch.x = st.W * 0.36; ch.v = 200; ch.ph = 1.3;
    rn.x = st.W * 0.6; rn.v = 180; rn.ph = 2.6;
    draw();
  } else {
    layout();
    kick();
  }
})();
