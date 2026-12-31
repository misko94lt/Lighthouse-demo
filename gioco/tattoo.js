// Il tavolo da tatuatore: segue il dito, stende l'inchiostro, calcola quanto manca.
const Tattoo = (() => {
  const W = 630, H = 735, CELL = 15, GW = W / CELL, GH = H / CELL;
  const TIP = [.1935, .1967];                       // dove sta la punta dell'ago nella foto della mano
  const $ = id => document.getElementById(id);
  const mk = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const view = $("v-tattoo"), stage = $("stage"), hand = $("hand"), out = $("ink").getContext("2d");
  const cArt = mk(), cSten = mk(), cRed = mk(), cMask = mk(), cTmp = mk();
  const mask = cMask.getContext("2d"), tmp = cTmp.getContext("2d");
  let cells, covered, total, got, state = "idle", part, client, brush = 26, box = { x: 0, y: 0, w: 1 }, pos = null, down = false, last = null, dirty = false, fill = 0;
  let flow = 0, flowSum = 0, flowW = 0, handXY = [0, 0], idle = 0, dry = 9, token = 0, onDone = () => {}, getHelper = () => 0;
  const images = {};
  const img = src => images[src] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete images[src]; no(new Error(src)); }; i.src = src; });

  function layout() {
    if (!part) return; const vw = view.clientWidth, vh = view.clientHeight; if (!vw || !vh) return;
    const w = Math.max(vw, vh * 6 / 7), h = w * 7 / 6, P = PARTS[part];
    const x = Math.min(0, Math.max(vw - w, vw / 2 - P.c[0] * w)), y = Math.min(0, Math.max(vh - h, vh * .49 - P.c[1] * h));
    box = { x, y, w }; Object.assign(stage.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
  }
  // disegna il tatuaggio curvato attorno al braccio o alla gamba
  function wrap(ctx, im, P, s) {
    ctx.clearRect(0, 0, W, H); const dw = W * s, dh = H * s, x0 = P.c[0] * W - dw / 2, y0 = P.c[1] * H - dh / 2, xi = Math.round(x0), b = P.bend, k = Math.asin(b), step = 2;
    for (let x = 0; x < dw; x += step) { const f = v => .5 + Math.asin(b * (v / dw * 2 - 1)) / k / 2, a = f(x), z = f(Math.min(dw, x + step)); ctx.drawImage(im, a * im.width, 0, Math.max(.5, (z - a) * im.width), im.height, xi + x, y0, step, dh); }
  }
  const tint = (ctx, col) => { ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; };

  async function load(c, slide) {
    const my = ++token; client = c; state = "loading"; if (!slide) stage.classList.remove("fin"); down = false; Sound.buzz(false);
    if (slide) { stage.classList.add("out"); await new Promise(r => setTimeout(r, 380)); }
    let art, sten; try { [art, sten] = await Promise.all([img(`img/ink/${c.design}.webp`), img(`img/ink/${c.design}-s.webp`), img(`img/skin-${c.part}.webp`)]); } catch { if (my === token) setTimeout(() => my === token && load(c), 2500); return; }
    if (my !== token) return;
    part = c.part; const P = PARTS[part]; $("skin").src = `img/skin-${part}.webp`; layout();
    const s = Math.min(P.s, view.clientWidth ? view.clientWidth * .94 / box.w : 1), dark = P.dark;
    $("ink").style.mixBlendMode = dark ? "normal" : "multiply"; $("ink").style.opacity = dark ? .9 : 1;
    wrap(cArt.getContext("2d"), art, P, s); wrap(cSten.getContext("2d"), sten, P, s); if (dark) tint(cSten.getContext("2d"), "#d9ccff");
    const sm = mk(W / 14 | 0, H / 14 | 0), r = cRed.getContext("2d"); sm.getContext("2d").drawImage(cArt, 0, 0, sm.width, sm.height); r.clearRect(0, 0, W, H); r.imageSmoothingQuality = "high"; r.drawImage(sm, 0, 0, W, H); tint(r, dark ? "#7a1e14" : "#ff9a86");
    const g = mk(GW, GH).getContext("2d", { willReadFrequently: true }); g.drawImage(cArt, 0, 0, GW, GH); const d = g.getImageData(0, 0, GW, GH).data;
    cells = new Float32Array(GW * GH); covered = new Uint8Array(GW * GH); total = 0; for (let i = 0; i < cells.length; i++) { const a = d[i * 4 + 3]; if (a > 14) { cells[i] = .35 + a / 255; total += cells[i]; } }
    got = flow = flowSum = flowW = fill = 0; last = null; mask.clearRect(0, 0, W, H); draw();
    if (slide) { stage.classList.add("in"); stage.classList.remove("out", "fin"); stage.offsetWidth; stage.classList.remove("in"); }
    state = "ink"; idle = 0; handXY = home();
  }
  function draw() {
    out.clearRect(0, 0, W, H);
    tmp.globalCompositeOperation = "source-over"; tmp.clearRect(0, 0, W, H); tmp.drawImage(cSten, 0, 0); tmp.globalCompositeOperation = "destination-out"; tmp.drawImage(cMask, 0, 0); out.drawImage(cTmp, 0, 0);
    for (const [c, a] of [[cRed, .55], [cArt, 1]]) { tmp.globalCompositeOperation = "source-over"; tmp.clearRect(0, 0, W, H); tmp.drawImage(cMask, 0, 0); tmp.globalCompositeOperation = "source-in"; tmp.drawImage(c, 0, 0); out.globalAlpha = a; out.drawImage(cTmp, 0, 0); } out.globalAlpha = 1;
  }
  const home = () => [box.w * .60 - Math.max(0, -box.x) * 0, view.clientHeight * .58].map((v, i) => i ? v : Math.min(view.clientWidth * .55, v));
  function stroke(a, b) {
    mask.strokeStyle = mask.fillStyle = "#000"; mask.lineCap = "round"; mask.lineWidth = brush * 2; mask.shadowColor = "#000"; mask.shadowBlur = 5; mask.beginPath(); mask.moveTo(...a); mask.lineTo(b[0] + .01, b[1]); mask.stroke(); mask.shadowBlur = 0;
    const R = brush + 5, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (R * .5))); let add = 0;
    for (let q = 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, y = a[1] + (b[1] - a[1]) * q / n;
      for (let j = Math.max(0, (y - R) / CELL | 0); j <= Math.min(GH - 1, (y + R) / CELL | 0); j++) for (let i = Math.max(0, (x - R) / CELL | 0); i <= Math.min(GW - 1, (x + R) / CELL | 0); i++) { const k = j * GW + i; if (!covered[k] && (i * CELL + 7.5 - x) ** 2 + (j * CELL + 7.5 - y) ** 2 < R * R) { covered[k] = 1; add += cells[k]; } } }
    got += add; flowSum += flow * add; flowW += add; dirty = true; return add;
  }
  function helperTarget() { const p = last || [W / 2, H / 3]; let best = null, bd = 1e9; for (let k = 0; k < cells.length; k++) if (cells[k] && !covered[k]) { const x = (k % GW) * CELL + 7.5, y = (k / GW | 0) * CELL + 7.5, d = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d < bd) { bd = d; best = [x, y]; } } return best; }
  function tick(dt) {
    if (state === "loading" || state === "idle" || !cells) return; const k = box.w / W; let buzzing = false, target = home();
    if (state === "ink") {
      if (down && pos) { idle = 0; const p = [(pos[0] - box.x) / k, (pos[1] - box.y) / k], add = stroke(last || p, p); last = p; buzzing = true; target = pos; dry = add > 0 ? 0 : dry + dt; flow = Math.min(1, Math.max(0, flow + (dry < .45 ? .28 : -.3) * dt)); }
      else { flow = Math.max(0, flow - .3 * dt); idle += dt; const h = getHelper(); if (h && idle > 1.2) { const t = helperTarget(); if (t) { const l = last || t, d = Math.hypot(t[0] - l[0], t[1] - l[1]), m = Math.min(d, (26 + h * 22) * dt), n = d ? [l[0] + (t[0] - l[0]) * m / d, l[1] + (t[1] - l[1]) * m / d] : t; stroke(l, n); last = n; target = [n[0] * k + box.x, n[1] * k + box.y]; buzzing = true; } } else if (!h) last = null; }
      if (total && got / total >= .93) { state = "fill"; fill = 0; down = false; }
    }
    if (state === "fill") { fill += dt; mask.globalAlpha = .12; mask.fillStyle = "#000"; mask.fillRect(0, 0, W, H); mask.globalAlpha = 1; dirty = true; if (fill > .55) { mask.fillRect(0, 0, W, H); state = "done"; const c = client, my = token; setTimeout(() => { if (my !== token) return; stage.classList.add("fin"); onDone(c, flowW ? flowSum / flowW : 0); }, 800); } }
    if (state === "done") target = [view.clientWidth * .8, view.clientHeight * 1.2];
    const e = down ? 1 : 1 - Math.exp(-dt * (buzzing ? 14 : 6)); handXY = handXY.map((v, i) => v + (target[i] - v) * e); const j = buzzing ? 1.1 : 0, w = hand.clientWidth;
    hand.style.transform = `translate(${handXY[0] - TIP[0] * w + (Math.random() - .5) * j}px,${handXY[1] - TIP[1] * w + (Math.random() - .5) * j}px)`;
    Sound.buzz(buzzing && !document.hidden && !view.hidden); if (dirty) { draw(); dirty = false; }
  }
  const at = e => { const r = view.getBoundingClientRect(), t = e.pointerType === "touch"; pos = [e.clientX - r.left - (t ? 6 : 0), e.clientY - r.top - (t ? 42 : 0)]; };
  view.addEventListener("pointerdown", e => { if (state !== "ink" || e.target.closest("button")) return; Sound.start(); at(e); last = null; down = true; try { view.setPointerCapture(e.pointerId); } catch {} });
  view.addEventListener("pointermove", e => { if (down) at(e); });
  for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, () => { down = false; last = null; });
  new ResizeObserver(layout).observe(view);
  return { load, tick, img, get state() { return state; }, get flow() { return flow; }, get progress() { return total ? Math.min(1, state === "ink" ? got / total / .93 : 1) : 0; },
    setBrush(v) { brush = v; }, stop() { down = false; Sound.buzz(false); }, set onDone(f) { onDone = f; }, set helper(f) { getHelper = f; }, setHand(m) { hand.src = `img/hand-${m}.webp`; } };
})();
