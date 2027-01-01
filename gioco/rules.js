// Le regole del gioco: solo calcoli, niente grafica.
const newState = () => ({ v: 2, money: 0, run: 0, life: 0, floors: FLOORS.map(() => 0), up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), machine: 0,
  made: {}, done: 0, goal: 0, flames: 0, coast: 0, lights: 0, best: 0, golds: 0, ships: 0, charge: .6, lightLeft: 0, client: null, last: Date.now(), lang: null, mute: false });

const stars = (s, id) => MASTERY.filter(n => (s.made[id] || 0) >= n).length;
const starCount = s => Object.keys(DESIGNS).reduce((a, id) => a + stars(s, id), 0);
const globalMult = s => (1 + starCount(s) * STAR_BONUS) * (1 + s.flames * PRESTIGE.bonus);
const milestoneMult = l => 2 ** MILESTONES.filter(m => l >= m).length;
const floorRate = (s, i) => FLOORS[i].rate * s.floors[i] * milestoneMult(s.floors[i]) * (1 + s.up.insta * .2) * globalMult(s);
const baseRate = s => FLOORS.reduce((a, _, i) => a + floorRate(s, i), 0);
const rate = s => baseRate(s) * (s.lightLeft > 0 ? LIGHT.mult : 1);
const floorCost = (s, i, n = 1) => FLOORS[i].cost * GROWTH ** s.floors[i] * (GROWTH ** n - 1) / (GROWTH - 1);
const maxBuy = (s, i) => Math.max(0, Math.floor(Math.log(1 + s.money * (GROWTH - 1) / (FLOORS[i].cost * GROWTH ** s.floors[i])) / Math.log(GROWTH)));
const upCost = (s, u) => u.cost * u.mult ** s.up[u.id];
const lightTime = s => 30 + s.up.lamp * 6;
const offlineHours = s => 2 + s.up.off * 2;
// Un tatuaggio fatto a mano vale una base fissa oppure 7,5 secondi di guadagno del faro, la più alta.
const handPay = (s, size, vip) => Math.max(22 * globalMult(s), baseRate(s) * 7.5) * (1 + s.up.ink * .2) * MACHINES[s.machine].k * SIZES[size].k * (vip ? 4 : 1) * (s.lightLeft > 0 ? 1.5 : 1);
const maxTip = s => .5 + s.up.flow * .15;
const flamesNow = s => Math.floor(Math.cbrt(s.run / PRESTIGE.at));
const flamesAt = n => PRESTIGE.at * n ** 3;
// Un disegno si apre con il livello del piano; il secondo di ogni stile dopo aver fatto il primo.
const STYLE_DESIGNS = Object.fromEntries(Object.keys(STYLES).map(k => [k, Object.keys(DESIGNS).filter(id => DESIGNS[id].st === k)]));
const styleOpen = (s, k) => s.floors[STYLES[k].f] >= STYLES[k].lv;
const designUnlocked = (s, id) => { const k = DESIGNS[id].st; return !k || styleOpen(s, k) && (STYLE_DESIGNS[k][0] === id || (s.made[STYLE_DESIGNS[k][0]] || 0) > 0); };
const unlocked = s => Object.keys(DESIGNS).filter(id => designUnlocked(s, id));
function earn(s, v) { s.money += v; s.run += v; s.life += v; }
