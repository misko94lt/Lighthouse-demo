// Tutti i numeri del gioco stanno qui: cambia questi per renderlo più facile o più difficile.

// I piani del faro. cost = prezzo del primo livello, rate = € al secondo per livello,
// x/y = punto della stanza dove lavora il tatuatore (0-1, serve per le scintille).
const FLOORS = [
  { id: "bench", style: null,    cost: 30,    rate: 1,     x: .47, y: .47, name: ["The Bench", "Il Banco"],          who: ["Your apprentice", "Il tuo apprendista"] },
  { id: "fine",  style: "fine",  cost: 500,   rate: 7,     x: .46, y: .50, name: ["Fine Line", "Fine Line"],          who: ["Mei, fine line", "Mei, fine line"] },
  { id: "old",   style: "old",   cost: 11e3,  rate: 48,    x: .50, y: .47, name: ["Old School", "Old School"],        who: ["Rusty, traditional", "Rusty, tradizionale"] },
  { id: "black", style: "black", cost: 26e4,  rate: 340,   x: .43, y: .50, name: ["Blackwork", "Blackwork"],          who: ["Morgana, blackwork", "Morgana, blackwork"] },
  { id: "japan", style: "japan", cost: 6.5e6, rate: 2500,  x: .52, y: .45, name: ["Irezumi", "Irezumi"],              who: ["Kenji, Japanese", "Kenji, giapponese"] },
  { id: "real",  style: "real",  cost: 1.7e8, rate: 19e3,  x: .47, y: .50, name: ["Realism", "Realismo"],             who: ["Amara, black & grey", "Amara, black & grey"] },
];
const GROWTH = 1.15;                        // ogni livello costa il 15% in più
const MILESTONES = [10, 25, 50, 100, 150, 200, 300, 400]; // a questi livelli il piano rende il doppio
const DESIGN_LEVELS = [1, 5, 12, 25, 40];   // livelli del piano che sbloccano i suoi 5 disegni

// I disegni: st = stile, col = si disegna a colori
const DESIGNS = {
  logo: { st: null, n: ["The Lighthouse", "The Lighthouse"] },
  rosebud: { st: "fine", n: ["Rosebud", "Bocciolo"] }, sail: { st: "fine", n: ["Little sail", "Piccola vela"] }, whale: { st: "fine", n: ["Whale tail", "Coda di balena"] }, lotus: { st: "fine", n: ["Lotus", "Loto"] }, compass: { st: "fine", n: ["Compass", "Bussola"] },
  anchor: { st: "old", n: ["Anchor", "Ancora"] }, heart: { st: "old", n: ["Pierced heart", "Cuore trafitto"] }, dagrose: { st: "old", n: ["Dagger & rose", "Pugnale e rosa"] }, wheel: { st: "old", n: ["Ship's wheel", "Timone"] }, eagle: { st: "old", n: ["Eagle", "Aquila"] },
  bats: { st: "black", n: ["Moon & bats", "Luna e pipistrelli"] }, eye: { st: "black", n: ["All-seeing eye", "Occhio che vede"] }, spider: { st: "black", n: ["Spider mandala", "Ragno mandala"] }, raven: { st: "black", n: ["Raven", "Corvo"] }, skull: { st: "black", n: ["Crowned skull", "Teschio con corona"] },
  wave: { st: "japan", n: ["Great wave", "Grande onda"] }, samurai: { st: "japan", n: ["Kabuto", "Kabuto"] }, oni: { st: "japan", n: ["Oni", "Oni"] }, tiger: { st: "japan", n: ["Tiger", "Tigre"] }, dragon: { st: "japan", n: ["Dragon", "Drago"] },
  octopus: { st: "real", n: ["Octopus", "Polpo"] }, owl: { st: "real", n: ["Owl", "Gufo"] }, stag: { st: "real", n: ["Stag", "Cervo"] }, lion: { st: "real", n: ["Lion", "Leone"] }, medusa: { st: "real", n: ["Medusa", "Medusa"] },
};
const STARTERS = ["logo", "anchor", "rosebud", "bats"]; // disponibili da subito
const MASTERY = [1, 3, 8];                  // tatuaggi a mano per 1, 2, 3 stelle
const STAR_BONUS = .04;                     // ogni stella: +4% a tutto

// Zone del corpo: c = centro del disegno sulla foto, s = grandezza, bend = curvatura, dark = pelle scura
const PARTS = {
  forearm:  { c: [.50, .46], s: .66, bend: .9, n: ["Forearm", "Avambraccio"] },
  calf:     { c: [.45, .44], s: .70, bend: .8, n: ["Calf", "Polpaccio"] },
  shoulder: { c: [.46, .46], s: .60, bend: .9, n: ["Upper arm", "Braccio"] },
  thigh:    { c: [.53, .50], s: .72, bend: .7, n: ["Thigh", "Coscia"] },
  back:     { c: [.50, .55], s: .72, bend: .35, n: ["Back", "Schiena"] },
  chest:    { c: [.50, .60], s: .74, bend: .4, dark: true, n: ["Chest", "Petto"] },
};
const NAMES = "Marco Giulia Sofia Luca Noah Emma Aisha Diego Chiara Liam Yuki Kofi Elena Omar Nina Theo Zoe Ivan Marta Kai Freya Dario Lola Samir Bianca Otto Ines Rocco Maya Finn".split(" ");
const SIZES = [
  { k: .6,  brush: 1.45, n: ["Small", "Piccolo"] },
  { k: 1,   brush: 1.12, n: ["Medium", "Medio"] },
  { k: 1.8, brush: .86,  n: ["Large", "Grande"] },
];

// Potenziamenti: cost × mult^livello
const UPGRADES = [
  { id: "needle",  cost: 45,   mult: 2.3, max: 14, n: ["Wider needles", "Aghi più larghi"], d: ["Each stroke covers more skin", "Ogni passata copre più pelle"], v: l => "+" + l * 12 + "%" },
  { id: "ink",     cost: 80,   mult: 2.4, max: 25, n: ["Better ink", "Inchiostro migliore"], d: ["Your own tattoos pay more", "I tatuaggi fatti da te rendono di più"], v: l => "+" + l * 20 + "%" },
  { id: "flow",    cost: 350,  mult: 3.0, max: 8,  n: ["Steady hand", "Mano ferma"], d: ["Flow gives bigger tips", "Il ritmo dà mance più alte"], v: l => "+" + (50 + l * 15) + "%" },
  { id: "helper",  cost: 900,  mult: 3.2, max: 12, n: ["Second pair of hands", "Un paio di mani in più"], d: ["Inks by itself when you stop", "Tatua da solo quando ti fermi"], v: l => l ? l + "×" : "0" },
  { id: "insta",   cost: 4e3,  mult: 5.0, max: 20, n: ["Instagram page", "Pagina Instagram"], d: ["Every floor earns more", "Tutti i piani rendono di più"], v: l => "+" + l * 20 + "%" },
  { id: "lamp",    cost: 5e3,  mult: 5.0, max: 10, n: ["Bigger lens", "Lente più grande"], d: ["The light lasts longer", "La luce dura di più"], v: l => 30 + l * 6 + " s" },
  { id: "off",     cost: 8e3,  mult: 5.0, max: 11, n: ["Night shift", "Turno di notte"], d: ["Hours earned while you're away", "Ore di guadagno mentre sei via"], v: l => 2 + l * 2 + " h" },
];
const MACHINES = [
  { cost: 0,   k: 1, brush: 1,    n: ["Coil machine", "Macchinetta a bobine"] },
  { cost: 3e4, k: 1.6, brush: 1.2,  n: ["Rotary pen", "Penna rotativa"] },
  { cost: 2e7, k: 2.6, brush: 1.45, n: ["Golden wireless", "Wireless dorata"] },
];
const LIGHT = { mult: 3, charge: 90 };       // luce accesa: ×3; secondi per ricaricarla
const PRESTIGE = { at: 1e9, bonus: .15 };    // € guadagnati per la prima fiamma; ogni fiamma +15%
const COASTS = [["Tuscan coast", "Costa toscana"], ["Cornwall", "Cornovaglia"], ["Brittany", "Bretagna"], ["Cape Agulhas", "Capo Agulhas"], ["Hokkaido", "Hokkaido"], ["Patagonia", "Patagonia"], ["Iceland", "Islanda"]];
const COAST_TINT = ["none", "hue-rotate(-18deg) saturate(.8)", "hue-rotate(22deg) saturate(.9)", "sepia(.35) saturate(1.3)", "hue-rotate(38deg) saturate(1.05)", "saturate(.45) brightness(1.1)", "hue-rotate(-40deg) saturate(1.2)"];

// Obiettivi in ordine: t = cosa controllare, r = premio in secondi di guadagno (minimo m €)
const GOALS = [
  { n: ["Ink your first tattoo", "Fai il tuo primo tatuaggio"], t: s => [s.done, 1], m: 10 },
  { n: ["Hire your apprentice in the lighthouse", "Assumi l'apprendista nel faro"], t: s => [s.floors[0], 1], m: 25, go: "tower" },
  { n: ["Buy wider needles", "Compra aghi più larghi"], t: s => [s.up.needle, 1], m: 40, go: "up" },
  { n: ["Finish 4 tattoos", "Finisci 4 tatuaggi"], t: s => [s.done, 4], m: 80 },
  { n: ["Bring the Bench to level 10", "Porta il Banco al livello 10"], t: s => [s.floors[0], 10], m: 150, go: "tower" },
  { n: ["Light the lighthouse", "Accendi la luce del faro"], t: s => [s.lights, 1], m: 150, go: "tower" },
  { n: ["Open the Fine Line studio", "Apri lo studio Fine Line"], t: s => [s.floors[1], 1], m: 250, go: "tower" },
  { n: ["Fine Line to level 10", "Fine Line al livello 10"], t: s => [s.floors[1], 10], m: 1200, go: "tower" },
  { n: ["Collect 5 stars in the flash book", "Raccogli 5 stelle nel catalogo"], t: s => [starCount(s), 5], m: 2000, go: "book" },
  { n: ["Open the Old School studio", "Apri lo studio Old School"], t: s => [s.floors[2], 1], m: 3000, go: "tower" },
  { n: ["Buy the rotary pen", "Compra la penna rotativa"], t: s => [s.machine, 1], m: 8000, go: "up" },
  { n: ["Finish 25 tattoos", "Finisci 25 tatuaggi"], t: s => [s.done, 25], m: 2e4 },
  { n: ["Open the Blackwork studio", "Apri lo studio Blackwork"], t: s => [s.floors[3], 1], m: 5e4, go: "tower" },
  { n: ["Bring 3 floors to level 25", "Porta 3 piani al livello 25"], t: s => [s.floors.filter(l => l >= 25).length, 3], m: 2e5, go: "tower" },
  { n: ["Open the Irezumi studio", "Apri lo studio Irezumi"], t: s => [s.floors[4], 1], m: 6e5, go: "tower" },
  { n: ["Collect 25 stars", "Raccogli 25 stelle"], t: s => [starCount(s), 25], m: 2e6, go: "book" },
  { n: ["Open the Realism studio", "Apri lo studio Realismo"], t: s => [s.floors[5], 1], m: 1e7, go: "tower" },
  { n: ["Light a new coast", "Illumina una nuova costa"], t: s => [s.coast, 1], m: 1e4, go: "tower" },
  { n: ["Finish 100 tattoos", "Finisci 100 tatuaggi"], t: s => [s.done, 100], m: 1e6 },
  { n: ["Three stars on every design", "Tre stelle su ogni disegno"], t: s => [starCount(s), Object.keys(DESIGNS).length * 3], m: 1e9, go: "book" },
];
