// The Lighthouse: Ink & Light. Schermate, salvataggio e ciclo di gioco.
const $ = id => document.getElementById(id), KEY = "lighthouse-ink-light";
const ic = k => `<svg class="ic" viewBox="0 0 512 512" aria-hidden="true">${ICONS[k]}</svg>`;
let S = newState(), tab = "tattoo", qty = 1, started = false, T = 0, dbDoc = null, picks = [], loaded = false;
const L = () => S.lang === "it" ? 1 : 0, t = a => a[L()], tr = (en, it) => L() ? it : en;
const UNITS = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function num(v) { if (v < 1000) return v < 10 && v % 1 > .05 ? v.toFixed(1) : Math.floor(v + 1e-6).toString(); let k = Math.min(UNITS.length - 1, Math.floor(Math.log10(v) / 3 + 1e-9)); const x = v / 1000 ** k; return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x)) + UNITS[k]; }
const eur = v => "€" + num(v);
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const rnd = a => a[Math.floor(Math.random() * a.length)];

// ---------- clienti ----------
function makeClient(first) {
  if (first) return { name: "Luca", design: "old2", part: "forearm", size: 0, vip: false };
  const open = unlocked(S), low = [...open].sort((a, b) => (S.made[a] || 0) - (S.made[b] || 0)).slice(0, 4);
  const lvl = Math.min(2, S.done > 3 ? 2 : 1), vip = S.done > 5 && Math.random() < (S.lightLeft > 0 ? .4 : .09);
  return { name: rnd(NAMES), design: rnd(Math.random() < .75 ? low : open), part: rnd(Object.keys(PARTS)), size: Math.floor(Math.random() * (lvl + 1)), vip };
}
function makePicks() { const a = makeClient(); let b, n = 0; do b = makeClient(); while (++n < 20 && (b.name === a.name || b.part === a.part || (b.design === a.design && unlocked(S).length > 1) || (b.size === a.size && n < 10))); return [a, b]; }
const styleName = id => DESIGNS[id].st ? t(STYLES[DESIGNS[id].st].n) : "The Lighthouse", thumb = (id, x = "") => `<img ${x} src="data:image/webp;base64,${THUMBS[id]}" alt="">`;
function setClient(c, slide) { S.client = c; $("done").hidden = true; showClient(); brushSize(); Tattoo.load(c, slide); save(); }
function brushSize() { if (S.client) Tattoo.setBrush(21 * (1 + S.up.needle * .12) * MACHINES[S.machine].brush * SIZES[S.client.size].brush); }
function showClient() { const c = S.client; if (!c) return; $("client").classList.toggle("vip", c.vip); set($("cName"), c.name + (c.vip ? " · VIP" : "")); set($("cWhat"), `${styleName(c.design)}: ${t(DESIGNS[c.design].n)}`); }
Tattoo.helper = () => S.up.helper;
const PHASE = { line: ["Lines", "Linee"], fill: ["Shade & colour", "Ombre e colore"], wipe: ["Clean", "Pulizia"] };
const HINT = { line: ["Follow the bright line", "Segui la linea luminosa"], fill: ["Shade: each pass gets darker", "Sfuma: ogni passata scurisce"], wipe: ["Wipe the skin clean", "Pulisci la pelle"] };
let nowPhase = "line", autoT = 0;
function say(x, y, txt, cls = "") { const v = $("v-tattoo"); if (v.querySelectorAll(".pop").length > 7) v.querySelector(".pop").remove(); const p = document.createElement("div"); p.className = "pop " + cls; p.textContent = txt; p.style.left = Math.max(50, Math.min(v.clientWidth - 50, x)) + "px"; p.style.top = Math.max(150, y) + "px"; v.append(p); setTimeout(() => p.remove(), 1300); }
Tattoo.on({
  phase(k, i, all) { nowPhase = k; $("steps").innerHTML = all.map((q, j) => `<span class="${j < i ? "ok" : j === i ? "on" : ""}">${t(PHASE[q])}</span>`).join(""); const h = $("hint"); h.textContent = t(HINT[k]); h.classList.remove("go"); h.offsetWidth; h.classList.add("go"); },
  // ogni zona completata paga subito; quella d'oro paga 5 volte tanto
  section({ x, y, gold, combo, share, grade }) { const c = S.client, v = handPay(S, c.size, c.vip) * share * (gold ? GOLD : 1) * (1 + grade * .25) * (1 + maxTip(S) * combo / COMBO.max); earn(S, v); S.best = Math.max(S.best, combo); if (gold) S.golds++; Sound.section(combo, gold); try { navigator.vibrate?.(gold ? [15, 30, 25] : 12); } catch {}
    say(x, y, (gold ? tr("Golden! ", "D'oro! ") : grade === 2 ? tr("Perfect ", "Perfetta ") : grade ? tr("Clean ", "Pulita ") : "") + "+" + eur(v), gold ? "gold" : ""); bump(); },
  done(c, flow) {
    const base = handPay(S, c.size, c.vip) * (1 - LIVE), tip = base * maxTip(S) * flow * 2, had = new Set(unlocked(S)), before = stars(S, c.design);
    earn(S, base + tip); S.done++; S.made[c.design] = (S.made[c.design] || 0) + 1; const after = stars(S, c.design), fresh = unlocked(S).filter(id => !had.has(id)); Sound.pay(); try { navigator.vibrate?.(30); } catch {}
    bump(); picks = makePicks(); if (fresh[0]) picks[0].design = fresh[0]; const d = $("done"), word = flow > .55 ? tr("Masterpiece", "Capolavoro") : flow > .3 ? tr("Beautiful work", "Ottimo lavoro") : tr("Tattoo finished", "Tatuaggio finito"), k = DESIGNS[c.design].st;
    d.innerHTML = `<h2>${word} +${eur(base + tip)}</h2><p>${after > before ? `<span class="st">${ic("star")}</span> ${tr("New star: everything earns 2% more.", "Nuova stella: tutto rende il 2% in più.")} ` : ""}${fresh[0] ? tr(`New design: ${t(DESIGNS[fresh[0]].n)}.`, `Nuovo disegno: ${t(DESIGNS[fresh[0]].n)}.`) : after <= before && k ? `${t(STYLES[k].n)}. ${t(STYLES[k].d)}` : ""}</p><div class="next">${picks.map(pickHTML).join("")}</div>`;
    d.hidden = false; autoT = 0; save();
  } });
function bump() { const m = $("money"); m.classList.remove("bump"); m.offsetWidth; m.classList.add("bump"); }
const pickHTML = (c, i) => `<button class="pick ${c.vip ? "vip" : ""}" data-pick="${i}">${S.made[c.design] ? "" : `<i class="new">${tr("New", "Nuovo")}</i>`}${thumb(c.design)}<div><b>${styleName(c.design)}</b><span>${c.vip ? "VIP · " : ""}${c.name}, ${t(PARTS[c.part].n).toLowerCase()}<br>${t(SIZES[c.size].n)}</span><em>${eur(handPay(S, c.size, c.vip))}</em></div></button>`;
$("done").addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (b) setClient(picks[b.dataset.pick], true); });

// ---------- faro ----------
const beams = [];
function beam(cv, lx, ly, len, wide) { beams.push({ cv, lx, ly, len, wide }); }
function drawBeams(on) {
  for (const b of beams) { const c = b.cv; if (!c.isConnected || !c.offsetParent) continue; const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const w = Math.round(c.clientWidth), h = Math.round(c.clientHeight); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext("2d"); g.clearRect(0, 0, w, h); g.globalCompositeOperation = "lighter";
    const [x, y, u] = b.at ? b.at(w, h) : [b.lx * w, b.ly * h, w], p = on ? 1 : .42, a = T * (on ? 1.1 : .5);
    for (const k of [0, Math.PI]) { const cs = Math.cos(a + k), sn = Math.sin(a + k), R = u * b.len, ex = x + cs * R, ey = y + sn * R * .13, hw = u * b.wide * (1 + Math.max(0, sn) * 1.4), al = p * (.16 + .5 * Math.abs(cs));
      const f = g.createLinearGradient(x, y, ex, ey); f.addColorStop(0, `rgba(255,226,165,${al})`); f.addColorStop(.35, `rgba(255,214,140,${al * .42})`); f.addColorStop(1, "rgba(255,205,120,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(x, y - u * .012); g.lineTo(ex, ey - hw); g.lineTo(ex, ey + hw); g.lineTo(x, y + u * .012); g.fill(); }
    const fl = .22 + .5 * Math.max(0, Math.sin(a) ** 12), R = u * b.wide * 2.6 * (.8 + fl), f = g.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, `rgba(255,236,190,${Math.min(1, p * (.5 + fl))})`); f.addColorStop(1, "rgba(255,200,110,0)"); g.fillStyle = f; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
}
function buildTower() {
  const el = $("tower"); el.innerHTML = `<div class="ext" id="top"><img src="img/ext-top.webp" alt="" width="1100" height="1000"><canvas></canvas><div class="sign"><b id="coastName"></b><span id="coastSub"></span></div><button id="lampBtn"></button><button id="coastBtn" class="btn alt"></button></div><button id="qty"></button>` +
    FLOORS.map((f, i) => i).reverse().map(i => `<div class="floor" data-i="${i}"><div class="room"><img src="img/room-${FLOORS[i].id}.webp" alt="" width="1100" height="642" loading="lazy"><img class="b" style="animation-duration:${.9 + i * .17}s" src="img/room-${FLOORS[i].id}b.webp" alt="" loading="lazy"><i class="glow" style="left:${FLOORS[i].x * 100}%;top:${FLOORS[i].y * 100}%"></i><div class="lockmsg"></div><div class="work"><i></i></div></div><div class="plate"><div><h3><span></span><small></small></h3><p></p><div class="bar"><i></i></div></div><button class="buy" data-buy="${i}"></button></div><div class="styles">${Object.keys(STYLES).filter(k => STYLES[k].f === i).map(k => `<button data-style="${k}">${thumb(STYLE_DESIGNS[k][0], 'loading="lazy"')}<span></span></button>`).join("")}</div></div>`).join("") +
    `<div class="ext" id="bottom"><img src="img/ext-base.webp" alt="" width="1100" height="640" loading="lazy"></div>`;
  beam(el.querySelector("#top canvas"), .5, .4585, 1.1, .13); $("top").style.filter = $("bottom").style.filter = COAST_TINT[S.coast % COASTS.length];
}
const buyN = i => qty === "max" ? Math.max(1, maxBuy(S, i)) : qty;
function drawTower() {
  $("tower").classList.toggle("lit", S.lightLeft > 0); set($("coastName"), t(COASTS[S.coast % COASTS.length])); const fl = flamesNow(S);
  set($("coastSub"), S.flames ? tr(`${S.flames} ${S.flames > 1 ? "flames" : "flame"}: +${Math.round(S.flames * 15)}% on everything`, `${S.flames} ${S.flames > 1 ? "fiamme" : "fiamma"}: +${Math.round(S.flames * 15)}% su tutto`) : tr("Your first lighthouse", "Il tuo primo faro"));
  set($("coastBtn"), fl ? tr(`Light a new coast: +${fl} ${fl > 1 ? "flames" : "flame"}`, `Illumina una nuova costa: +${fl} ${fl > 1 ? "fiamme" : "fiamma"}`) : tr(`New coast at ${eur(PRESTIGE.at)} earned`, `Nuova costa a ${eur(PRESTIGE.at)} guadagnati`)); $("coastBtn").disabled = !fl; $("lampBtn").ariaLabel = tr("Light the lamp", "Accendi la luce");
  set($("qty"), qty === "max" ? "Max" : "×" + qty);
  for (const el of document.querySelectorAll(".floor")) { const i = +el.dataset.i, f = FLOORS[i], l = S.floors[i], open = l > 0, near = open || i === 0 || S.floors[i - 1] > 0, n = open ? buyN(i) : 1, c = floorCost(S, i, n);
    el.classList.toggle("off", !open); el.classList.toggle("far", !near); set(el.querySelector("h3 span"), near ? t(f.name) : "???"); set(el.querySelector("h3 small"), open ? tr("lv ", "liv ") + l : "");
    const next = MILESTONES.find(m => m > l), prev = [...MILESTONES].reverse().find(m => m <= l) || 0;
    set(el.querySelector("p"), open ? `${eur(floorRate(S, i) * (S.lightLeft > 0 ? LIGHT.mult : 1))}/s` + (next ? tr(` · ×2 at ${next}`, ` · ×2 al ${next}`) : "") : near ? t(f.who) + ` · ${eur(f.rate * globalMult(S))}/s` : tr("Open the floor below first", "Apri prima il piano sotto"));
    el.querySelector(".bar").style.visibility = open && next ? "" : "hidden"; if (next) el.querySelector(".bar i").style.width = (l - prev) / (next - prev) * 100 + "%";
    const lm = el.querySelector(".lockmsg"), lk = open ? "" : near ? "1" : "2"; if (lm.dataset.k !== lk + L()) { lm.dataset.k = lk + L(); lm.innerHTML = open ? "" : ic("lock") + (near ? tr("5 styles inside", "Dentro ci sono 5 stili") : ""); }
    for (const q of el.querySelectorAll("[data-style]")) { const k = q.dataset.style, ok = styleOpen(S, k); q.classList.toggle("no", !ok); q.classList.toggle("new", ok && !S.made[STYLE_DESIGNS[k][0]]); set(q.lastChild, ok ? t(STYLES[k].n) : tr("lv ", "liv ") + STYLES[k].lv); }
    const b = el.querySelector(".buy"); b.disabled = !near || S.money < c; const h = near ? `${open ? tr("Train", "Migliora") + (n > 1 ? " ×" + n : "") : tr("Open", "Apri")}<b>${eur(c)}</b>` : ic("lock"); if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = near ? h : `<span style="display:grid;place-items:center;font-size:22px">${h}</span>`; } }
}
$("tower").addEventListener("click", e => {
  const b = e.target.closest("button"); Sound.start();
  if (!b) { const r = e.target.closest(".room"), i = r && +r.parentNode.dataset.i; if (!r || !S.floors[i]) return; const v = Math.max(.2, rateOf(i) * .12); earn(S, v); work[i] += .35; Sound.tap(); const q = r.getBoundingClientRect(); return pop(r, "+" + eur(v), (e.clientX - q.left) / q.width * 100, (e.clientY - q.top) / q.height * 100 - 8); }
  if (b.dataset.style) return styleCard(b.dataset.style);
  if (b.id === "qty") { qty = { 1: 10, 10: "max", max: 1 }[qty]; return refresh(); }
  if (b.id === "lampBtn") return lightUp(); if (b.id === "coastBtn") return askCoast();
  const i = +b.dataset.buy, n = S.floors[i] ? buyN(i) : 1, c = floorCost(S, i, n); if (S.money < c) return;
  const was = S.floors[i], had = Object.keys(STYLES).filter(k => styleOpen(S, k)); S.money -= c; S.floors[i] += n; const room = b.closest(".floor").querySelector(".room");
  const mil = milestoneMult(S.floors[i]) > milestoneMult(was), fresh = Object.keys(STYLES).filter(k => styleOpen(S, k) && !had.includes(k)); pop(room, mil ? "×2!" : "+" + n, 50, 60);
  mil || !was ? Sound.unlock() : Sound.buy(); if (fresh.length) { Sound.unlock(); for (const k of fresh) banner(k); } else if (!was) toast(tr(`${t(FLOORS[i].name)} is open`, `${t(FLOORS[i].name)} è aperto`)); refresh(); save();
});
const rateOf = i => floorRate(S, i) * (S.lightLeft > 0 ? LIGHT.mult : 1), work = FLOORS.map(() => 0);
function banner(k) { const d = document.createElement("div"); d.className = "banner"; d.innerHTML = `${thumb(STYLE_DESIGNS[k][0])}<div><small>${tr("New style", "Nuovo stile")}</small><b>${t(STYLES[k].n)}</b></div>`; $("toasts").append(d); while ($("toasts").children.length > 3) $("toasts").firstChild.remove(); setTimeout(() => d.remove(), 3200); }
function styleCard(k) { const s = STYLES[k], ok = styleOpen(S, k); modal(`<h2>${t(s.n)}</h2><p>${t(s.d)}</p><div class="duo">${STYLE_DESIGNS[k].map(id => { const o = designUnlocked(S, id); return `<figure class="${o ? "" : "no"}">${o ? `<img src="img/ink/${id}.webp" alt="">` : thumb(id)}<figcaption>${o ? t(DESIGNS[id].n) : ok ? tr("Ink the first one", "Fai prima l'altro") : "???"}</figcaption></figure>`; }).join("")}</div>${ok ? "" : `<p>${t(FLOORS[s.f].name)}, ${tr("level", "livello")} ${s.lv}</p>`}`, [[tr("Close", "Chiudi"), null], ...(ok ? [[tr("Ink it now", "Tatualo adesso"), () => { const ids = STYLE_DESIGNS[k].filter(id => designUnlocked(S, id)); setClient({ ...makeClient(), design: ids.sort((a, b) => (S.made[a] || 0) - (S.made[b] || 0))[0] }, true); show("tattoo"); }, "grey"]] : [])]); }
function pop(el, txt, x, y) { if (el.querySelectorAll(".pop").length > 5) return; const p = document.createElement("div"); p.className = "pop"; p.textContent = txt; p.style.left = x + "%"; p.style.top = y + "%"; el.append(p); setTimeout(() => p.remove(), 1300); }
function lightUp() { if (S.lightLeft > 0) return; if (S.charge < 1) return toast(tr(`The lamp needs ${Math.ceil((1 - S.charge) * LIGHT.charge)} s more`, `Alla lampada servono ancora ${Math.ceil((1 - S.charge) * LIGHT.charge)} s`)); S.lightLeft = lightTime(S); S.charge = 0; S.lights++; Sound.horn(); toast(tr(`Light on: ×${LIGHT.mult} for ${lightTime(S)} seconds`, `Luce accesa: ×${LIGHT.mult} per ${lightTime(S)} secondi`)); refresh(); save(); }
// ogni tanto passa una nave: toccala e lascia un regalo
let shipT = 45, shipOn = 0;
function shipTick(dt) { if (shipOn > 0) { if ((shipOn -= dt) <= 0) { $("ship").hidden = true; shipT = SHIP.every[0] + Math.random() * (SHIP.every[1] - SHIP.every[0]); } return; } if (S.done > 1 && $("modal").hidden && (shipT -= dt) <= 0) { shipOn = SHIP.stay; $("ship").hidden = false; $("ship").ariaLabel = tr("Greet the ship", "Saluta la nave"); } }
$("ship").onclick = () => { Sound.start(); if (shipOn <= 0) return; shipOn = .01; $("ship").hidden = true; S.ships++; if (S.lightLeft <= 0 && S.charge < 1 && Math.random() < .35) { S.charge = 1; toast(tr("The ship brought oil: the lamp is ready", "La nave ha portato l'olio: la lampada è pronta")); } else { const v = Math.max(20 * globalMult(S), rate(S) * SHIP.sec); earn(S, v); toast(tr(`The ship leaves you ${eur(v)}`, `La nave ti lascia ${eur(v)}`)); } Sound.horn(); bump(); refresh(); save(); };
$("lightBtn").onclick = () => { Sound.start(); lightUp(); };
function askCoast() { const f = flamesNow(S), next = t(COASTS[(S.coast + 1) % COASTS.length]); modal(`<h2>${tr("Light a new coast?", "Illuminare una nuova costa?")}</h2><div class="big">+${f}</div><p>${tr(`You leave for ${next} with ${f} new ${f > 1 ? "flames" : "flame"}. Each flame gives +15% on everything, forever. You keep stars and designs made. Money, floors and tools start again.`, `Parti per: ${next}, con ${f} ${f > 1 ? "nuove fiamme" : "nuova fiamma"}. Ogni fiamma dà +15% su tutto, per sempre. Le stelle restano tue. Soldi, piani e attrezzi ripartono da capo.`)}</p><p>${tr(`Next flame at ${eur(flamesAt(f + 1))} earned.`, `Prossima fiamma a ${eur(flamesAt(f + 1))} guadagnati.`)}</p>`, [[tr("Set sail", "Salpa"), () => { const k = { flames: S.flames + f, coast: S.coast + 1, made: S.made, done: S.done, goal: S.goal, lights: S.lights, best: S.best, golds: S.golds, ships: S.ships, life: S.life, lang: S.lang, mute: S.mute }; S = Object.assign(newState(), k); $("top").style.filter = $("bottom").style.filter = COAST_TINT[S.coast % COASTS.length]; save(true); Sound.horn(); Tattoo.setHand(0); setClient(makeClient(true)); show("tower"); showTitle(); }], [tr("Stay a while", "Resto ancora"), null, "grey"]]); }

// ---------- potenziamenti e catalogo ----------
function drawUp() {
  const m = MACHINES[S.machine + 1], el = $("v-up"); if (el.dataset.k !== S.machine + "" + L()) { el.dataset.k = S.machine + "" + L();
    el.innerHTML = `<div id="rig"><img src="img/hand-${S.machine}.webp" alt=""><div><h3>${t(MACHINES[S.machine].n)}</h3><p>${m ? tr(`Next: ${t(m.n)}, pays ×${(m.k / MACHINES[S.machine].k).toFixed(1)}`, `Prossima: ${t(m.n)}, rende ×${(m.k / MACHINES[S.machine].k).toFixed(1)}`) : tr("The best there is", "La migliore che c'è")}</p>${m ? `<button class="buy" data-up="machine"></button>` : ""}</div></div><h2>${tr("Your tools", "I tuoi attrezzi")}</h2><p>${tr("For your hands and for the whole lighthouse.", "Per le tue mani e per tutto il faro.")}</p>` +
      UPGRADES.map(u => `<div class="up"><i>${ic(u.id)}</i><div><h3>${t(u.n)}</h3><p>${t(u.d)}: <b></b></p></div><button class="buy" data-up="${u.id}"></button></div>`).join(""); }
  for (const b of el.querySelectorAll("[data-up]")) { const u = UPGRADES.find(x => x.id === b.dataset.up); if (!u) { b.disabled = S.money < m.cost; const h = `${tr("Buy", "Compra")}<b>${eur(m.cost)}</b>`; if (b.dataset.h !== h) b.innerHTML = b.dataset.h = h; continue; }
    const l = S.up[u.id], full = l >= u.max, c = upCost(S, u); b.disabled = full || S.money < c; const h = full ? "Max" : `${tr("Buy", "Compra")}<b>${eur(c)}</b>`; if (b.dataset.h !== h) b.innerHTML = b.dataset.h = h; set(b.parentNode.querySelector("p b"), full ? u.v(l) : `${u.v(l)} → ${u.v(l + 1)}`); }
}
$("v-up").addEventListener("click", e => { const b = e.target.closest("[data-up]"); if (!b) return; Sound.start(); const u = UPGRADES.find(x => x.id === b.dataset.up);
  if (!u) { const m = MACHINES[S.machine + 1]; if (S.money < m.cost) return; S.money -= m.cost; S.machine++; Tattoo.setHand(S.machine); Sound.unlock(); toast(t(m.n)); } else { const c = upCost(S, u); if (S.money < c || S.up[u.id] >= u.max) return; S.money -= c; S.up[u.id]++; Sound.buy(); }
  brushSize(); refresh(); save(); });
function drawBook() {
  const n = starCount(S), max = Object.keys(DESIGNS).length * 3, card = id => { const ok = designUnlocked(S, id), k = stars(S, id), st = DESIGNS[id].st; return `<button class="card ${ok ? "" : "no"}" ${st ? `data-style="${st}"` : ""}>${thumb(id, 'loading="lazy"')}<b>${ok ? t(DESIGNS[id].n) : "???"}</b><div class="st">${[0, 1, 2].map(q => `<i class="${q < k ? "y" : ""}">${ic("star")}</i>`).join("")}</div></button>`; };
  $("v-book").innerHTML = `<h2>${tr("30 styles", "30 stili")}</h2><p>${tr(`You have inked ${styleCount(S)}. ${n} of ${max} stars: +${Math.round(n * STAR_BONUS * 100)}% on everything. Ink a design 1, 3 and 8 times to fill its stars.`, `Ne hai tatuati ${styleCount(S)}. ${n} stelle su ${max}: +${Math.round(n * STAR_BONUS * 100)}% su tutto. Tatua un disegno 1, 3 e 8 volte per riempire le stelle.`)}</p>` +
    FLOORS.map((f, i) => `<h3 class="sec">${t(f.name)}</h3>` + Object.keys(STYLES).filter(k => STYLES[k].f === i).map(k => `<div class="sty ${styleOpen(S, k) ? "" : "no"}"><div><h4>${t(STYLES[k].n)}</h4><p>${styleOpen(S, k) ? t(STYLES[k].d) : tr("Floor level ", "Piano al livello ") + STYLES[k].lv}</p></div>${STYLE_DESIGNS[k].map(card).join("")}</div>`).join("")).join("") + `<div class="sty"><div><h4>The Lighthouse</h4><p>${tr("The mark of the house.", "Il segno della casa.")}</p></div>${card("logo")}</div>`;
}
$("v-book").addEventListener("click", e => { const b = e.target.closest("[data-style]"); if (b) { Sound.start(); styleCard(b.dataset.style); } });

// ---------- barra, obiettivi, finestre ----------
function buildTabs() { $("tabs").innerHTML = [["tattoo", "tattoo", tr("Tattoo", "Tatua")], ["tower", "tower", tr("Lighthouse", "Faro")], ["up", "up", tr("Tools", "Attrezzi")], ["book", "book", tr("Flash book", "Catalogo")]].map(([id, i, n]) => `<button data-tab="${id}" class="${id === tab ? "on" : ""}">${ic(i)}${n}</button>`).join(""); }
$("tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { Sound.start(); show(b.dataset.tab); } });
function show(id) { const first = tab !== id; tab = id; for (const v of ["tattoo", "tower", "up", "book"]) $("v-" + v).hidden = v !== id; Tattoo.stop(); buildTabs(); if (id === "book") drawBook(); refresh();
  if (id === "tower" && first) { let i = S.floors.findIndex(l => !l); if (i < 0) i = 5; if (i > 0 && S.money < floorCost(S, i)) i--; const f = document.querySelector(`.floor[data-i="${i}"]`), v = $("v-tower"); if (S.goal === 6 && S.charge >= 1) v.scrollTop = 0; else v.scrollTop = f.offsetTop - (v.clientHeight - f.offsetHeight) * .6; } }
function goalState() { const g = GOALS[S.goal]; if (!g) return null; const [a, b] = g.t(S); return { g, a: Math.min(a, b), b, ok: a >= b, r: Math.max(g.m, baseRate(S) * 45) }; }
$("goal").onclick = () => { Sound.start(); const q = goalState(); if (!q) return; if (q.ok) { earn(S, q.r); S.goal++; Sound.pay(); toast("+" + eur(q.r)); save(); } else show(q.g.go || "tattoo"); refresh(); };
function toast(x) { const d = document.createElement("div"); d.className = "toast"; d.textContent = x; $("toasts").append(d); while ($("toasts").children.length > 3) $("toasts").firstChild.remove(); setTimeout(() => d.remove(), 2800); }
function modal(html, btns) { const m = $("modal"); m.innerHTML = `<div role="dialog" aria-modal="true">${html}<div class="rows"></div></div>`; for (const [n, f, c] of btns) { const b = document.createElement("button"); b.className = "btn " + (c || ""); b.textContent = n; b.onclick = () => { m.hidden = true; f && f(); }; m.querySelector(".rows").append(b); } m.hidden = false; Tattoo.stop(); }
$("menuBtn").onclick = () => menu();
function menu() { modal(`<img class="logo" src="img/logo.webp" alt="The Lighthouse"><h2>Ink &amp; Light</h2><p>${tr(`${S.done} tattoos made, ${eur(S.life)} earned in all.`, `${S.done} tatuaggi fatti, ${eur(S.life)} guadagnati in tutto.`)}</p><p><a href="https://the-lighthouse-app-26.vercel.app" target="_blank" rel="noopener">${tr("Find a real tattoo artist", "Trova un tatuatore vero")}</a></p>`,
  [[tr("Back to work", "Torna al lavoro"), null], [S.mute ? tr("Turn sound on", "Attiva l'audio") : tr("Turn sound off", "Disattiva l'audio"), () => { S.mute = !S.mute; Sound.mute(S.mute); Sound.start(); save(); menu(); }, "grey"], [L() ? "English" : "Italiano", () => { setLang(L() ? "en" : "it"); menu(); }, "grey"],
   [tr("Start over", "Ricomincia da zero"), () => modal(`<h2>${tr("Erase everything?", "Cancellare tutto?")}</h2><p>${tr("Money, floors, stars and flames will be gone for good.", "Soldi, piani, stelle e fiamme spariranno per sempre.")}</p>`, [[tr("Keep playing", "Continua a giocare"), null], [tr("Erase", "Cancella"), () => { const k = { lang: S.lang, mute: S.mute }; S = Object.assign(newState(), k); S.reset = Date.now(); Tattoo.setHand(0); setClient(makeClient(true)); $("top").style.filter = $("bottom").style.filter = "none"; show("tattoo"); save(true); }, "grey"]]), "grey"]]);
  $("modal").firstChild.insertAdjacentHTML("beforeend", `<p class="small">${tr("Anatomy models: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Icons: game-icons.net (Lorc, Delapouite and others), CC BY 3.0. 3D objects: Poly Haven. Figures: MakeHuman.", "Modelli di anatomia: BodyParts3D, © The Database Center for Life Science, CC BY 4.0. Icone: game-icons.net (Lorc, Delapouite e altri), CC BY 3.0. Oggetti 3D: Poly Haven. Figure: MakeHuman.")}</p>`); }
function setLang(l) { S.lang = l; document.documentElement.lang = l; buildTabs(); showClient(); $("v-up").dataset.k = ""; if (tab === "book") drawBook(); if (!$("done").hidden) $("done").querySelector(".next").innerHTML = picks.map(pickHTML).join(""); titleText(); refresh(); save(); }

function refresh() {
  set($("money"), eur(S.money)); set($("rate"), rate(S) ? `+${eur(rate(S))}/s` + (S.lightLeft > 0 ? ` · ×${LIGHT.mult}` : "") : tr("Ink to earn", "Tatua per guadagnare")); const lit = S.lightLeft > 0, lb = $("lightBtn"); $("hud").classList.toggle("lit", lit);
  lb.classList.toggle("ready", !lit && S.charge >= 1); lb.classList.toggle("on", lit); $("ring").style.strokeDasharray = `${(lit ? S.lightLeft / lightTime(S) : S.charge) * 100} 100`; set($("lightTxt"), lit ? Math.ceil(S.lightLeft) + "s" : ""); lb.ariaLabel = tr("Light the lamp", "Accendi la luce");
  const q = goalState(), g = $("goal"); g.hidden = !q; if (q) { g.classList.toggle("ok", q.ok); set($("goalTxt"), q.ok ? tr("Done! Tap to collect", "Fatto! Tocca per ritirare") : t(q.g.n)); set($("goalGo"), q.ok ? "+" + eur(q.r) : `${q.a}/${q.b}`); $("goalBar").style.width = q.a / q.b * 100 + "%"; }
  if (S.client) set($("cPay"), eur(handPay(S, S.client.size, S.client.vip)));
  if (tab === "tower") drawTower(); if (tab === "up") drawUp();
  const dot = (id, on) => { const b = document.querySelector(`[data-tab="${id}"]`); if (b) b.classList.toggle("dot", on && tab !== id); };
  dot("tower", FLOORS.some((f, i) => (i === 0 || S.floors[i - 1] > 0) && !S.floors[i] && S.money >= f.cost)); dot("up", UPGRADES.some(u => S.up[u.id] < u.max && S.money >= upCost(S, u)) || !!MACHINES[S.machine + 1] && S.money >= MACHINES[S.machine + 1].cost);
}

// ---------- salvataggio: nel telefono e, se c'è, nell'account ----------
let lastDb = 0, saving = false;
function save(now) { if (!loaded) return; S.last = Date.now(); const j = JSON.stringify(S); try { localStorage.setItem(KEY, j); } catch {} if (dbDoc && !saving && (now || Date.now() - lastDb > 25e3)) { lastDb = Date.now(); saving = true; dbDoc.set({ json: j, last: S.last }).catch(() => {}).finally(() => saving = false); } }
function adopt(o) { const n = newState(); if (!o || typeof o !== "object" || !Array.isArray(o.floors)) return false; if ((o.v || 1) < 2) o = { ...o, v: 2, goal: 0, client: null }; S = Object.assign(n, o, { up: Object.assign(n.up, o.up), floors: n.floors.map((_, i) => +o.floors[i] || 0) }); if (!S.client || !DESIGNS[S.client.design] || !PARTS[S.client.part]) S.client = null; return true; }
let away = null;
function offline() { const sec = Math.max(0, (Date.now() - S.last) / 1000), use = Math.min(sec, offlineHours(S) * 3600); S.lightLeft = Math.max(0, S.lightLeft - sec); S.charge = Math.min(1, S.charge + sec / LIGHT.charge); const v = baseRate(S) * use; if (v > 0) earn(S, v); S.last = Date.now(); if (sec > 60 && v >= 1) away = { v: (away?.v || 0) + v, capped: sec > use }; }
function showAway() { if (!away) return; const a = away; away = null; modal(`<h2>${tr("While you were away", "Mentre eri via")}</h2><p>${tr("Your artists kept working.", "I tuoi tatuatori hanno continuato a lavorare.")}</p><div class="big">+${eur(a.v)}</div>${a.capped ? `<p>${tr(`They stop after ${offlineHours(S)} hours. The night shift makes it longer.`, `Si fermano dopo ${offlineHours(S)} ore. Con il turno di notte vanno avanti di più.`)}</p>` : ""}`, [[tr("Collect", "Ritira"), () => Sound.pay()]]); }
async function cloud() { try { const [db, user] = await Promise.all([window.claude?.use?.("db"), window.claude?.use?.("user")]); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.doc(`data/users/${id}/game`), snap = await doc.get();
    if (snap.exists) { const o = JSON.parse(snap.data().json); if (o.life > S.life && !(S.reset > o.last)) { const lang = S.lang; if (adopt(o)) { S.lang = o.lang || lang; offline(); boot(); if (started) showAway(); } } } else if (snap.metadata?.fromCache) return; dbDoc = doc; save(true); } catch {} }

// ---------- titolo e ciclo ----------
function titleText() { set($("titleSub"), S.done ? t(COASTS[S.coast % COASTS.length]) : tr("Ink by hand. Fill the tower. Light the coast.", "Tatua a mano. Riempi la torre. Illumina la costa.")); set($("play"), S.done || S.life ? tr("Continue", "Continua") : tr("Start inking", "Inizia a tatuare")); set($("langBtn"), L() ? "English" : "Italiano"); $("titleImg").style.filter = COAST_TINT[S.coast % COASTS.length]; }
function showTitle() { titleText(); $("title").hidden = false; requestAnimationFrame(() => $("title").classList.remove("go")); }
$("play").onclick = () => { Sound.start(); Sound.horn(); started = true; $("title").classList.add("go"); setTimeout(() => $("title").hidden = true, 900); showAway(); };
$("langBtn").onclick = () => setLang(L() ? "en" : "it");
beam($("titleBeam"), 0, 0, 1.2, .1); beams[0].at = (w, h) => { const k = Math.max(w / 1000, h / 1700), iw = 1000 * k, ih = 1700 * k; return [(w - iw) / 2 + iw * .5, h - ih + ih * .209, iw]; };
function boot() { document.documentElement.lang = S.lang; Sound.mute(S.mute); Tattoo.setHand(S.machine); buildTabs(); $("v-up").dataset.k = ""; titleText(); if (S.client) { showClient(); brushSize(); $("done").hidden = true; Tattoo.load(S.client); } else setClient(makeClient(!S.done)); if ($("top")) $("top").style.filter = $("bottom").style.filter = COAST_TINT[S.coast % COASTS.length]; refresh(); }
let prev = performance.now(), slow = 0, saveT = 0;
function frame(now) {
  const real = (now - prev) / 1000, dt = Math.min(.1, real); prev = now; T += dt;
  if (real > 5) offline(); else { earn(S, rate(S) * real); if (S.lightLeft > 0) { S.lightLeft = Math.max(0, S.lightLeft - real); } else if (S.charge < 1) { S.charge = Math.min(1, S.charge + real / LIGHT.charge); if (S.charge === 1 && started) toast(tr("The lamp is ready", "La lampada è pronta")); } }
  if (tab === "tattoo") { Tattoo.tick(dt); const on = Tattoo.state === "ink", c = Tattoo.combo; $("prog").style.width = Tattoo.progress * 100 + "%"; $("steps").hidden = $("track").hidden = $("client").hidden = !on; $("combo").hidden = !on || c < 2; if (c > 1) { set($("comboN"), "×" + c); set($("comboT"), tr("tip", "mancia") + ` +${Math.round(maxTip(S) * c / COMBO.max * 100)}%`); $("comboB").style.width = Tattoo.comboLeft * 100 + "%"; } $("hint").classList.toggle("stay", on && Tattoo.first);
    if (!$("done").hidden && S.up.helper && $("modal").hidden && started && (autoT += dt) > 6) setClient(picks[0], true); }
  if (started) shipTick(dt);
  if (tab === "tower" || !$("title").hidden) drawBeams(tab === "tower" && $("title").hidden ? S.lightLeft > 0 : true);
  slow += dt; if (slow > .12) { slow = 0; refresh(); }
  if (tab === "tower") for (const el of document.querySelectorAll(".floor:not(.off)")) { const i = +el.dataset.i; work[i] += dt / CYCLE[i] * (S.lightLeft > 0 ? 1.8 : 1); if (work[i] >= 1) { work[i] = 0; const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { pop(el.querySelector(".room"), "+" + eur(floorRate(S, i) * CYCLE[i]), FLOORS[i].x * 100, FLOORS[i].y * 100 - 6); } } el.querySelector(".work i").style.transform = `scaleX(${work[i]})`; }
  saveT += dt; if (saveT > 5) { saveT = 0; save(); } requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { Tattoo.stop(); save(true); } else if (started) { offline(); showAway(); prev = performance.now(); } });
addEventListener("pagehide", () => save(true)); addEventListener("contextmenu", e => e.preventDefault());
$("lightIcon").innerHTML = ic("tower");
function start(d) { let o = d?.S; try { o ||= JSON.parse(localStorage.getItem(KEY)); } catch {} adopt(o); S.lang ||= (navigator.language || "en").toLowerCase().startsWith("it") ? "it" : "en"; if (o) offline(); loaded = true; buildTower(); boot(); if (d?.started) { started = true; $("title").hidden = true; } requestAnimationFrame(n => { prev = n; frame(n); }); cloud(); }
window.claude?.hot?.snapshot?.(() => ({ S, started }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
