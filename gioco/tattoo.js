// Il tavolo da tatuatore. Ogni tatuaggio passa per tre fasi: linee, riempimento (ombre e colore), pulizia.
// Linee: il dito guida, l'ago si aggancia al tratto più vicino (i tratti stanno in strokes.js).
// Ombre: il colore si scurisce a ogni passata. Ogni tratto o zona completata paga subito.
const Tattoo = (() => {
  const W = 630, H = 735, CELL = 15, GW = W / CELL, GH = H / CELL;
  const TIP = [.1935, .1967];                       // dove sta la punta dell'ago nella foto della mano
  const $ = id => document.getElementById(id);
  const mk = (w = W, h = H) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const view = $("v-tattoo"), stage = $("stage"), hand = $("hand"), towel = $("towel"), out = $("ink").getContext("2d"), wet = $("wet").getContext("2d"), fx = $("fx").getContext("2d");
  const cArt = mk(), cLine = mk(), cSten = mk(), cRed = mk(), cA = mk(), cB = mk(), cTmp = mk(), tmp = cTmp.getContext("2d"), mA = cA.getContext("2d"), mB = cB.getContext("2d");
  const dab = (r, a, rgb = "0,0,0") => { const c = mk(r * 2, r * 2), g = c.getContext("2d"), f = g.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(.55, `rgba(${rgb},${a * .8})`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, r * 2, r * 2); return c; };
  const INK = dab(24, 1), GLOW = dab(20, .5, "255,226,160"), SPOT = dab(20, .5, "255,190,60");
  let state = "idle", phases = [], ph = 0, sec = null, part, client, size = 1, needle = 25, box = { x: 0, y: 0, w: 1 }, pos = null, down = false, last = null, rect = null, pause = 0;
  let combo = 0, comboT = 0, comboSum = 0, closed = 0, all = 1, handXY = [0, 0], idle = 0, token = 0, cb = {}, getHelper = () => 0, blooms = [], parts = [], cur = null, ci = 0, near = null, buzzT = 0, rot = 0, clock = 0, speed = 0;
  const images = {};
  const img = src => images[src] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete images[src]; no(new Error(src)); }; i.src = src; });

  function layout() {
    if (!part) return; const vw = view.clientWidth, vh = view.clientHeight; if (!vw || !vh) return;
    const w = Math.max(vw, vh * 6 / 7), h = w * 7 / 6, P = PARTS[part];
    const x = Math.min(0, Math.max(vw - w, vw / 2 - P.c[0] * w)), y = Math.min(0, Math.max(vh - h, vh * .5 - P.c[1] * h));
    box = { x, y, w }; Object.assign(stage.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" }); fx.canvas.width = vw; fx.canvas.height = vh;
  }
  // disegna il tatuaggio curvato attorno al braccio o alla gamba
  function wrap(ctx, im, P, s) {
    ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, W, H); ctx.imageSmoothingQuality = "high"; const dw = W * s, dh = H * s, x0 = P.c[0] * W - dw / 2, y0 = P.c[1] * H - dh / 2, xi = Math.round(x0), b = P.bend, k = Math.asin(b), step = 2;
    for (let x = 0; x < dw; x += step) { const f = v => .5 + Math.asin(b * (v / dw * 2 - 1)) / k / 2, a = f(x), z = f(Math.min(dw, x + step)); ctx.drawImage(im, a * im.width, 0, Math.max(.5, (z - a) * im.width), im.height, xi + x, y0, step, dh); }
  }
  const tint = (ctx, col) => { ctx.globalCompositeOperation = "source-in"; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; };
  const copy = (to, from) => { to.globalCompositeOperation = "source-over"; to.clearRect(0, 0, W, H); to.drawImage(from, 0, 0); };

  // divide il disegno in zone vicine tra loro (k-means sulle caselle che contengono inchiostro)
  function split(src, K) {
    const g = mk(GW, GH).getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, GW, GH); const d = g.getImageData(0, 0, GW, GH).data, cells = [], w = new Float32Array(GW * GH);
    for (let i = 0; i < w.length; i++) { const a = d[i * 4 + 3]; if (a > 12) { w[i] = .35 + a / 255; cells.push(i); } }
    const X = i => i % GW, Y = i => i / GW | 0, C = [[X(cells[cells.length >> 1]), Y(cells[cells.length >> 1])]], near = (i, n = C.length) => { let b = 0, m = 1e9; for (let q = 0; q < n; q++) { const v = (X(i) - C[q][0]) ** 2 + (Y(i) - C[q][1]) ** 2; if (v < m) { m = v; b = q; } } return [b, m]; };
    while (C.length < Math.min(K, cells.length)) { let b = cells[0], m = -1; for (const i of cells) { const v = near(i)[1]; if (v > m) { m = v; b = i; } } C.push([X(b), Y(b)]); }
    const lab = new Int8Array(GW * GH).fill(-1); for (let t = 0; t < 7; t++) { const s = C.map(() => [0, 0, 0]); for (const i of cells) { const q = lab[i] = near(i)[0]; s[q][0] += X(i) * w[i]; s[q][1] += Y(i) * w[i]; s[q][2] += w[i]; } s.forEach((v, q) => { if (v[2]) C[q] = [v[0] / v[2], v[1] / v[2]]; }); }
    const list = C.map(c => ({ c: [c[0] * CELL + 7.5, c[1] * CELL + 7.5], cells: [], got: 0, tot: 0, ok: false })); for (const i of cells) { list[lab[i]].cells.push(i); list[lab[i]].tot += w[i]; }
    return { lab, w, list: list, hit: new Uint8Array(GW * GH), cov: new Float32Array(GW * GH), left: list.filter(s => s.cells.length).length, n: list.filter(s => s.cells.length).length, gold: -1 };
  }

  // i tratti da seguire, portati sulla pelle e divisi in punti ogni 6 px; il resto del disegno va al tratto più vicino
  const STEP = 6;
  function strokes(id, P, s, K) {
    const dw = W * s, dh = H * s, x0 = P.c[0] * W - dw / 2, y0 = P.c[1] * H - dh / 2, k = Math.asin(P.bend), base = split(cLine, 1);
    const list = STROKES[id].slice(0, K).map(a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([Math.round(x0) + dw * (Math.sin((a[i] / 600 - .5) * 2 * k) / P.bend + 1) / 2, y0 + a[i + 1] / 700 * dh]);
      const pts = [r[0]]; for (let i = 1; i < r.length; i++) { const [ax, ay] = r[i - 1], [bx, by] = r[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / STEP)); for (let q = 1; q <= n; q++) pts.push([ax + (bx - ax) * q / n, ay + (by - ay) * q / n]); }
      return { pts, hit: new Uint8Array(pts.length), got: 0, tot: pts.length, off: 0, offN: 0, cells: [], ok: false, c: pts[pts.length >> 1] }; });
    for (const q of base.list[0].cells) { const x = (q % GW) * CELL + 7.5, y = (q / GW | 0) * CELL + 7.5; let b = list[0], m = 1e9; for (const t of list) for (let i = 0; i < t.pts.length; i += 3) { const d = (t.pts[i][0] - x) ** 2 + (t.pts[i][1] - y) ** 2; if (d < m) { m = d; b = t; } } b.cells.push(q); }
    return { list, left: list.length, n: list.length, gold: -1, trace: true };
  }

  async function load(c, slide) {
    const my = ++token; client = c; state = "loading"; stage.classList.remove("shine"); if (!slide) stage.classList.remove("fin"); down = false; Sound.buzz(false); parts = []; blooms = [];
    if (slide) { stage.classList.add("out"); await new Promise(r => setTimeout(r, 340)); }
    const one = DESIGNS[c.design].one; let art, line; try { [art, line] = await Promise.all([img(`img/ink/${c.design}.webp`), one ? null : img(`img/ink/${c.design}-l.webp`), img(`img/skin-${c.part}.webp`)]); } catch { if (my === token) setTimeout(() => my === token && load(c), 2500); return; }
    if (my !== token) return;
    part = c.part; size = c.size; const P = PARTS[part]; $("skin").src = `img/skin-${part}.webp`; layout();
    const s = Math.min(P.s, view.clientWidth ? view.clientWidth * .94 / box.w : 1), dark = P.dark;
    $("ink").style.mixBlendMode = dark ? "normal" : "multiply"; $("ink").style.opacity = dark ? .92 : 1;
    wrap(cArt.getContext("2d"), art, P, s); if (one) copy(cLine.getContext("2d"), cArt); else wrap(cLine.getContext("2d"), line, P, s);
    copy(cSten.getContext("2d"), cLine); tint(cSten.getContext("2d"), dark ? "#d9ccff" : "#6a4fc4");
    const sm = mk(W / 14 | 0, H / 14 | 0), r = cRed.getContext("2d"); sm.getContext("2d").drawImage(cArt, 0, 0, sm.width, sm.height); r.globalCompositeOperation = "source-over"; r.clearRect(0, 0, W, H); r.imageSmoothingQuality = "high"; r.drawImage(sm, 0, 0, W, H); tint(r, dark ? "#7a1e14" : "#ff9a86");
    for (const g of [mA, mB]) { g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H); } wet.clearRect(0, 0, W, H);
    phases = [...(one ? ["line"] : ["line", "fill"]), "wipe"].map(k => ({ k, s: k === "line" ? strokes(c.design, P, s, SECTIONS.line[size]) : split(cArt, SECTIONS[k][size]) })); all = phases.reduce((a, p) => a + p.s.n, 0); closed = combo = comboT = comboSum = 0; ph = -1; next();
    rect = [0, 0, W, H]; draw();
    if (slide) { stage.classList.add("in"); stage.classList.remove("out", "fin"); stage.offsetWidth; stage.classList.remove("in"); }
    state = "ink"; idle = 0; handXY = home();
  }
  function next() {
    ph++; last = cur = null; const p = phases[ph]; if (!p) { state = "done"; hand.style.opacity = towel.style.opacity = 0; const c = client, my = token; stage.classList.add("shine"); Sound.shine(); setTimeout(() => { if (my === token) { stage.classList.add("fin"); cb.done?.(c, all ? Math.min(1, comboSum / (all * (all + 1) / 2)) : 0); } }, 900); return; }
    sec = p.s; const big = sec.list.map((s, i) => i).filter(i => sec.list[i].cells.length > 3); if (p.k !== "wipe" && big.length) sec.gold = big[Math.random() * big.length | 0];
    hand.style.opacity = p.k === "wipe" ? 0 : 1; towel.style.opacity = p.k === "wipe" ? 1 : 0; if (p.k === "wipe") smear(); rect = [0, 0, W, H]; cb.phase?.(p.k, ph, phases.map(q => q.k));
  }
  // inchiostro in eccesso e schiuma prima della pulizia
  function smear() {
    wet.globalCompositeOperation = "source-over"; const cells = sec.list.flatMap(s => s.cells), R = (a, b) => a + Math.random() * (b - a);
    for (let q = 0; q < 46; q++) { const i = cells[Math.random() * cells.length | 0]; wet.save(); wet.translate((i % GW) * CELL + R(-20, 35), (i / GW | 0) * CELL + R(-20, 35)); wet.rotate(R(-.5, .5)); wet.scale(R(1.4, 3.6), R(.5, 1.3)); wet.globalAlpha = R(.14, .42); wet.drawImage(INK, -24, -24); wet.restore(); }
    for (let q = 0; q < 190; q++) { const i = cells[Math.random() * cells.length | 0], x = (i % GW) * CELL + R(-22, 36), y = (i / GW | 0) * CELL + R(-22, 36), r = R(1, 6) ** 1.25; wet.globalAlpha = R(.18, .5); wet.fillStyle = "#eef3ea"; wet.beginPath(); wet.arc(x, y, r, 0, 7); wet.fill(); wet.globalAlpha = .55; wet.fillStyle = "#fff"; wet.beginPath(); wet.arc(x - r * .3, y - r * .35, r * .28, 0, 7); wet.fill(); } wet.globalAlpha = 1;
  }
  // ridisegna solo il pezzo di pelle che è cambiato
  function draw() {
    if (!rect) return; const x = Math.max(0, rect[0] | 0), y = Math.max(0, rect[1] | 0), w = Math.min(W, Math.ceil(rect[2])) - x, h = Math.min(H, Math.ceil(rect[3])) - y; rect = null; if (w <= 0 || h <= 0) return;
    const A = [x, y, w, h, x, y, w, h], put = (base, ops, a) => { tmp.globalCompositeOperation = "source-over"; tmp.clearRect(x, y, w, h); tmp.drawImage(base, ...A); for (const [c, op] of ops) { tmp.globalCompositeOperation = op; tmp.drawImage(c, ...A); } out.globalAlpha = a; out.drawImage(cTmp, ...A); };
    out.clearRect(x, y, w, h); const k = phases[ph]?.k, one = DESIGNS[client.design].one;
    if (k === "line") put(cSten, [[cA, "destination-out"]], .8);
    if (k === "fill") { out.globalAlpha = .17; out.drawImage(cArt, ...A); }
    if (k !== undefined) put(cRed, [[cA, "destination-in"]], k === "wipe" ? .35 : .5);
    if (!one && k) put(cLine, [[cA, "destination-in"], [cB, "destination-out"]], 1); put(cArt, [[one ? cA : cB, "destination-in"]], 1); out.globalAlpha = 1;
  }
  const grow = (x, y, r) => { rect = rect ? [Math.min(rect[0], x - r), Math.min(rect[1], y - r), Math.max(rect[2], x + r), Math.max(rect[3], y + r)] : [x - r, y - r, x + r, y + r]; };
  const layer = () => { const k = phases[ph].k; if (k === "wipe") { wet.globalCompositeOperation = "destination-out"; return wet; } return k === "line" ? mA : mB; };
  const radius = () => { const k = phases[ph].k; return k === "wipe" ? 54 : needle * 2.1; };
  const home = () => [Math.min(view.clientWidth * .55, box.w * .6), view.clientHeight * .58];
  const toView = (x, y) => [x * box.w / W + box.x, y * box.w / W + box.y];

  // linee: aggancia l'ago al tratto; restituisce dove sta la punta e quanto ha inciso
  const reach = () => 30 + needle;
  function trace(a, b) {
    const mv = Math.hypot(b[0] - a[0], b[1] - a[1]), R2 = reach() ** 2; let best = null, m = R2;
    if (cur && !cur.ok) { const w = Math.ceil((mv * 2.4 + 30) / STEP); for (let i = Math.max(0, ci - w); i <= Math.min(cur.pts.length - 1, ci + w); i++) { const d = (cur.pts[i][0] - b[0]) ** 2 + (cur.pts[i][1] - b[1]) ** 2; if (d < m) { m = d; best = [cur, i, ci]; } } }
    // se il tratto attuale non ha più niente da incidere qui, passa a quello più vicino
    if (best) { let fresh = false; for (let q = Math.min(best[1], ci); q <= Math.max(best[1], ci); q++) if (!cur.hit[q]) fresh = true; if (!fresh) { let d2 = 200, o = null; for (const t of sec.list) if (!t.ok) for (let i = 0; i < t.pts.length; i++) if (!t.hit[i]) { const d = (t.pts[i][0] - b[0]) ** 2 + (t.pts[i][1] - b[1]) ** 2; if (d < d2) { d2 = d; o = [t, i, i]; } } if (o) { best = o; m = d2; } } }
    if (!best) for (const t of sec.list) if (!t.ok) for (let i = 0; i < t.pts.length; i++) { const d = (t.pts[i][0] - b[0]) ** 2 + (t.pts[i][1] - b[1]) ** 2 + (t.hit[i] ? 500 : 0); if (d < m) { m = d; best = [t, i, i]; } }
    if (!best) { cur = null; return { add: 0, at: b }; }
    const [t, i, from] = best; cur = t; ci = i; let add = 0; for (let q = Math.min(i, from); q <= Math.max(i, from); q++) if (!t.hit[q]) { t.hit[q] = 1; add++; }
    const g = layer(); g.strokeStyle = "#000"; g.lineCap = g.lineJoin = "round"; g.lineWidth = 19; g.beginPath(); g.moveTo(t.pts[from][0], t.pts[from][1]); for (let q = from; q !== i; ) { q += i > from ? 1 : -1; g.lineTo(...t.pts[q]); } g.lineTo(t.pts[i][0] + .01, t.pts[i][1]); g.stroke(); for (let q = Math.min(i, from); q <= Math.max(i, from); q++) grow(...t.pts[q], 12);
    t.got += add; if (add) { t.off += Math.sqrt(m) * add; t.offN += add; } const at = t.pts[i]; if (t.got >= t.tot * easy()) { cur = null; close(sec.list.indexOf(t), at); } return { add, at };
  }
  const easy = () => Math.max(.62, .9 - (needle - 21) * .008);
  // ombre: ogni passata aggiunge un velo, due o tre passate fanno il nero pieno
  function shade(a, b, dt) {
    const r = radius(), g = mB, mv = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(mv / 9)), v = mv < 2 ? dt * 3 : .26; let add = 0;
    for (let q = 1; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, y = a[1] + (b[1] - a[1]) * q / n; g.globalAlpha = Math.min(1, v * .9); g.drawImage(INK, x - r, y - r, r * 2, r * 2); grow(x, y, r);
      for (let j = Math.max(0, (y - r) / CELL | 0); j <= Math.min(GH - 1, (y + r) / CELL | 0); j++) for (let i = Math.max(0, (x - r) / CELL | 0); i <= Math.min(GW - 1, (x + r) / CELL | 0); i++) { const k = j * GW + i; if (!sec.w[k] || sec.cov[k] >= 1) continue; const d = Math.hypot(i * CELL + 7.5 - x, j * CELL + 7.5 - y) / r; if (d >= 1) continue; const o = sec.cov[k], c = sec.cov[k] = Math.min(1, o + v * (1 - d) * .8), s = sec.list[sec.lab[k]]; add += c - o; s.got += (c - o) * sec.w[k]; if (c > .6) sec.hit[k] = 1; if (!s.ok && s.got >= s.tot * (easy() - .1)) { close(sec.lab[k], b); if (pause) { g.globalAlpha = 1; return add; } } } }
    g.globalAlpha = 1; return add;
  }
  function stroke(a, b) {
    const r = radius(), g = layer(), wipe = phases[ph].k === "wipe"; g.globalAlpha = 1; g.strokeStyle = "#000"; g.lineCap = "round"; g.lineWidth = r * 1.7; g.shadowColor = "#000"; g.shadowBlur = wipe ? 14 : 6; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + .01, b[1]); g.stroke(); g.shadowBlur = 0; if (!wipe) { grow(...a, r + 8); grow(...b, r + 8); }
    const R = r + 4, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (R * .5))); let add = 0;
    for (let q = 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, y = a[1] + (b[1] - a[1]) * q / n;
      for (let j = Math.max(0, (y - R) / CELL | 0); j <= Math.min(GH - 1, (y + R) / CELL | 0); j++) for (let i = Math.max(0, (x - R) / CELL | 0); i <= Math.min(GW - 1, (x + R) / CELL | 0); i++) { const k = j * GW + i; if (sec.w[k] && !sec.hit[k] && (i * CELL + 7.5 - x) ** 2 + (j * CELL + 7.5 - y) ** 2 < R * R) { sec.hit[k] = 1; add++; const s = sec.list[sec.lab[k]]; s.got += sec.w[k]; if (!s.ok && s.got >= s.tot * (wipe ? .7 : .62)) { close(sec.lab[k], b); if (state !== "ink" || pause) return add; } } } }
    return add;
  }
  function close(q, at) {
    const s = sec.list[q]; s.ok = true; sec.left--; closed++; combo = comboT > 0 ? Math.min(COMBO.max, combo + 1) : 1; comboT = COMBO.time; comboSum += combo; const gold = q === sec.gold;
    blooms.push({ cells: s.cells.slice().sort((a, b) => ((a % GW) * CELL - at[0]) ** 2 + ((a / GW | 0) * CELL - at[1]) ** 2 - ((b % GW) * CELL - at[0]) ** 2 - ((b / GW | 0) * CELL - at[1]) ** 2), i: 0, t: 0, g: layer(), wipe: phases[ph].k === "wipe" });
    const [x, y] = toView(...s.c); for (let i = 0; i < (gold ? 34 : 13); i++) { const t = Math.random() * 6.28, v = 50 + Math.random() * (gold ? 260 : 150); parts.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 60, l: .5 + Math.random() * .5, t: 0, r: 1 + Math.random() * 2.6, c: gold || Math.random() < .6 ? "#ffd98a" : "#fff" }); }
    const fine = s.offN ? s.off / s.offN : 99; cb.section?.({ x, y, gold, combo, grade: !sec.trace ? 0 : fine < 9 ? 2 : fine < 18 ? 1 : 0, share: LIVE / all, phase: phases[ph].k }); if (!sec.left) { pause = .5; last = null; }
  }
  // dove andare adesso: per l'aiutante e per il suggerimento luminoso
  function goal() { const p = last || [W / 2, H / 3]; let best = null, bd = 1e9; for (const s of sec.list) if (!s.ok) { if (sec.trace) for (let i = 0; i < s.pts.length; i++) { if (s.hit[i]) continue; const d = (s.pts[i][0] - p[0]) ** 2 + (s.pts[i][1] - p[1]) ** 2 + (s === cur ? -4000 : 0); if (d < bd) { bd = d; best = s.pts[i]; near = s; } } else for (const k of s.cells) if (!sec.hit[k]) { const x = (k % GW) * CELL + 7.5, y = (k / GW | 0) * CELL + 7.5, d = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (d < bd) { bd = d; best = [x, y]; } } } return best; }
  const work = (a, b, dt) => { const k = phases[ph].k; if (k === "line") return trace(a, b); return { add: k === "fill" ? shade(a, b, dt) : stroke(a, b), at: b }; };

  function tick(dt) {
    if (state === "loading" || state === "idle" || !sec) return; const k = box.w / W; clock += dt; let busy = false, target = home(); const mv = p => last ? Math.hypot(p[0] - last[0], p[1] - last[1]) : 0; const wipe = phases[ph]?.k === "wipe";
    let inked = false;
    if (state === "ink" && pause > 0) { if ((pause -= dt) <= 0) { pause = 0; if (!blooms.length) finish(); else pause = .05; } if (down && pos) target = pos; }
    else if (state === "ink") {
      if (down && pos) { idle = 0; const p = [(pos[0] - box.x) / k, (pos[1] - box.y) / k], d0 = mv(p), r = work(last || p, p, dt), add = r.add; last = pause ? null : p; inked = busy = add > 0 || wipe || !sec?.trace; target = toView(...r.at); speed = speed * .8 + .2 * (d0 / dt); if (add && !wipe && parts.length < 90 && Math.random() < .5) { parts.push({ x: pos[0], y: pos[1], vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 70, l: .4, t: 0, r: 1 + Math.random() * 1.4, c: "#15131a" }); } }
      else { idle += dt; const h = getHelper(); if (h && idle > 1) { const t = goal(); if (t) { const l = last || t, d = Math.hypot(t[0] - l[0], t[1] - l[1]), m = Math.min(d, (50 + h * 34) * dt), n = d ? [l[0] + (t[0] - l[0]) * m / d, l[1] + (t[1] - l[1]) * m / d] : t; const r = work(l, n, dt); last = pause ? null : n; target = toView(...r.at); inked = busy = true; } } else if (!h) last = null; }
    }
    if (comboT > 0 && !pause && !inked && (comboT -= dt) <= 0) combo = 0;
    if (state === "ink" && !pause && sec.trace && (!near || near.ok || !down)) goal();
    if (down && inked && !wipe && (buzzT -= dt) <= 0) { buzzT = .09; try { navigator.vibrate?.(7); } catch {} }
    for (const b of blooms) { b.t += dt; const n = Math.min(b.cells.length, Math.ceil(b.t / .26 * b.cells.length)); if (b.wipe) wet.globalCompositeOperation = "destination-out"; for (; b.i < n; b.i++) { const c = b.cells[b.i], x = (c % GW) * CELL + 7.5, y = (c / GW | 0) * CELL + 7.5, r = b.wipe ? 34 : 24; b.g.drawImage(INK, x - r, y - r, r * 2, r * 2); if (!b.wipe) grow(x, y, r); } }
    draw(); paintFx(dt, k); blooms = blooms.filter(b => b.t < .7);
    if (state === "done") target = [view.clientWidth * .8, view.clientHeight * 1.2];
    const e = down ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * (busy ? 14 : 6)); handXY = handXY.map((v, i) => v + (target[i] - v) * e); const j = busy && !wipe ? 1.1 : 0;
    if (wipe) { const w = towel.clientWidth; rot += ((busy ? Math.sin(clock * 9) * 7 : 0) - rot) * .2; towel.style.transform = `translate(${handXY[0] - w / 2}px,${handXY[1] - w / 2}px) rotate(${rot}deg)`; }
    else { const w = hand.clientWidth; hand.style.transform = `translate(${handXY[0] - TIP[0] * w + (Math.random() - .5) * j}px,${handXY[1] - TIP[1] * w + (Math.random() - .5) * j}px)`; }
    Sound.buzz(busy && !wipe && !document.hidden && !view.hidden, Math.min(1, speed / 700));
  }
  // fine fase: completa i bordi rimasti e passa alla fase dopo
  function finish() { const p = phases[ph]; if (p.k === "wipe") wet.clearRect(0, 0, W, H); else { const g = layer(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } next(); rect = [0, 0, W, H]; }
  function paintFx(dt, k) {
    const c = fx.canvas; fx.clearRect(0, 0, c.width, c.height); fx.globalCompositeOperation = "lighter"; const s = 40 * k;
    if (state === "ink" && sec.trace && !pause) for (const t of sec.list) { const gold = t === sec.list[sec.gold]; if (t.ok || (t !== near && !gold)) continue;
      fx.lineCap = fx.lineJoin = "round"; fx.strokeStyle = gold ? "#ffc02e" : "#fff"; for (const [lw, a] of [[11, .16], [3, .5]]) { fx.lineWidth = lw; fx.globalAlpha = a * (.75 + .25 * Math.sin(clock * 6)); fx.beginPath(); let pen = false; for (let i = 0; i < t.pts.length; i += 1) { if (t.hit[i]) { pen = false; continue; } const [x, y] = toView(...t.pts[i]); pen ? fx.lineTo(x, y) : fx.moveTo(x, y); pen = true; } fx.stroke(); }
      if (t === near && !down) { const [x, y] = toView(...t.pts[Math.floor(clock * 45) % t.pts.length]); fx.globalAlpha = 1; fx.drawImage(GLOW, x - 20, y - 20, 40, 40); fx.fillStyle = "#fff"; fx.beginPath(); fx.arc(x, y, 5, 0, 7); fx.fill(); } }
    if (state === "ink" && !sec.trace && sec.gold >= 0 && !sec.list[sec.gold].ok) { fx.globalAlpha = .2 + .16 * Math.sin(clock * 5); for (const q of sec.list[sec.gold].cells) { const [x, y] = toView((q % GW) * CELL + 7.5, (q / GW | 0) * CELL + 7.5); fx.drawImage(SPOT, x - s / 2, y - s / 2, s, s); } }
    for (const b of blooms) { fx.globalAlpha = Math.max(0, .42 * (1 - b.t / .7)); for (let i = 0; i < b.i; i++) { const q = b.cells[i], [x, y] = toView((q % GW) * CELL + 7.5, (q / GW | 0) * CELL + 7.5); fx.drawImage(GLOW, x - s / 2, y - s / 2, s, s); } }
    fx.globalCompositeOperation = "source-over"; parts = parts.filter(p => (p.t += dt) < p.l); for (const p of parts) { p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; fx.globalAlpha = 1 - p.t / p.l; fx.fillStyle = p.c; fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, 7); fx.fill(); } fx.globalAlpha = 1;
  }
  const at = e => { const r = view.getBoundingClientRect(), t = e.pointerType === "touch"; pos = [e.clientX - r.left - (t ? 6 : 0), e.clientY - r.top - (t ? 42 : 0)]; };
  view.addEventListener("pointerdown", e => { if (state !== "ink" || e.target.closest("button")) return; Sound.start(); at(e); last = null; down = true; try { view.setPointerCapture(e.pointerId); } catch {} });
  view.addEventListener("pointermove", e => { if (down) at(e); });
  for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, () => { down = false; last = null; });
  new ResizeObserver(layout).observe(view);
  return { load, tick, img, get state() { return state; }, get combo() { return combo; }, get comboLeft() { return Math.max(0, comboT / COMBO.time); }, get progress() { return closed / all; }, get first() { return ph === 0 && closed === 0; },
    setBrush(v) { needle = v; }, stop() { down = false; Sound.buzz(false); }, on(o) { cb = o; }, set helper(f) { getHelper = f; }, setHand(m) { hand.src = `img/hand-${m}.webp`; }, probe: () => ({ phase: phases[ph]?.k, cells: !sec ? [] : sec.trace ? sec.list.filter(s => !s.ok).flatMap(s => s.pts.filter((p, i) => !s.hit[i])).map(p => toView(...p)) : sec.list.filter(s => !s.ok).flatMap(s => s.cells).filter(c => !sec.hit[c]).map(c => toView((c % GW) * CELL + 7.5, (c / GW | 0) * CELL + 7.5)) }) };
})();
