// Tutti i numeri del gioco stanno qui: cambia questi per renderlo più facile o più difficile.

// I piani del faro. cost = prezzo del primo livello, rate = € al secondo per livello,
// x/y = punto della stanza dove lavora il tatuatore (0-1, serve per le scintille).
const FLOORS = [
  { id: "bench", cost: 15,    rate: 1,     x: .47, y: .47, name: ["The Bench", "Il Banco"],          who: ["Your apprentice", "Il tuo apprendista"] },
  { id: "fine",  cost: 500,   rate: 7,     x: .46, y: .50, name: ["Fine Line", "Fine Line"],          who: ["Mei, fine line", "Mei, fine line"] },
  { id: "old",   cost: 11e3,  rate: 48,    x: .50, y: .47, name: ["Old School", "Old School"],        who: ["Rusty, traditional", "Rusty, tradizionale"] },
  { id: "black", cost: 26e4,  rate: 340,   x: .43, y: .50, name: ["Blackwork", "Blackwork"],          who: ["Morgana, blackwork", "Morgana, blackwork"] },
  { id: "japan", cost: 6.5e6, rate: 2500,  x: .52, y: .45, name: ["Irezumi", "Irezumi"],              who: ["Kenji, Japanese", "Kenji, giapponese"] },
  { id: "real",  cost: 1.7e8, rate: 19e3,  x: .47, y: .50, name: ["Realism", "Realismo"],             who: ["Amara, black & grey", "Amara, black & grey"] },
];
const GROWTH = 1.15;                        // ogni livello costa il 15% in più
const MILESTONES = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400]; // a questi livelli il piano rende il doppio
const CYCLE = [3, 4, 5, 6, 8, 10];          // secondi per finire un cliente su ogni piano (barra che si riempie)

// I 30 stili: f = piano, lv = livello del piano che lo sblocca (0 = subito), n = nome, d = cosa lo distingue
const STYLES = {
  old: { f: 0, lv: 0, n: ["Old School", "Old School"], d: ["Bold outline, few colours, solid black shading.", "Contorno spesso, pochi colori, ombre nere piene."] },
  min: { f: 0, lv: 1, n: ["Minimal", "Minimal"], d: ["As few lines as the idea allows.", "Solo le linee che servono, niente di più."] },
  let: { f: 0, lv: 3, n: ["Lettering", "Lettering"], d: ["The word is the drawing.", "La parola diventa il disegno."] },
  tri: { f: 0, lv: 6, n: ["Tribal", "Tribal"], d: ["Solid black blades that follow the muscle.", "Lame nere piene che seguono il muscolo."] },
  ign: { f: 0, lv: 10, n: ["Ignorant", "Ignorant"], d: ["Wrong on purpose, and proud of it.", "Storto apposta, e fiero di esserlo."] },
  fin: { f: 1, lv: 1, n: ["Fine Line", "Fine Line"], d: ["One thin needle and a very still hand.", "Un ago sottile e una mano fermissima."] },
  one: { f: 1, lv: 4, n: ["Single Line", "Linea unica"], d: ["The needle never leaves the skin.", "L'ago non si stacca mai dalla pelle."] },
  bot: { f: 1, lv: 9, n: ["Botanical", "Botanico"], d: ["Plants drawn like an old herbarium.", "Piante disegnate come in un vecchio erbario."] },
  wat: { f: 1, lv: 16, n: ["Watercolour", "Acquerello"], d: ["Colour that bleeds out of the lines.", "Il colore esce dalle linee come sulla carta."] },
  ske: { f: 1, lv: 24, n: ["Sketch", "Sketch"], d: ["Pencil strokes and guides left in sight.", "Tratti di matita e linee guida lasciati a vista."] },
  neo: { f: 2, lv: 1, n: ["Neo Traditional", "Neo Traditional"], d: ["Old School with more colour and depth.", "L'Old School con più colore e profondità."] },
  new: { f: 2, lv: 4, n: ["New School", "New School"], d: ["Cartoon shapes, acid colours.", "Forme da cartone animato, colori acidi."] },
  chi: { f: 2, lv: 9, n: ["Chicano", "Chicano"], d: ["Soft grey, faith, family and script.", "Grigi morbidi, fede, famiglia e scritte."] },
  ani: { f: 2, lv: 16, n: ["Anime", "Anime"], d: ["Panels, speed lines and big eyes.", "Vignette, linee di velocità e occhi grandi."] },
  pix: { f: 2, lv: 24, n: ["Pixel Art", "Pixel Art"], d: ["Every square is packed by hand.", "Ogni quadratino si riempie a mano."] },
  bla: { f: 3, lv: 1, n: ["Blackwork", "Blackwork"], d: ["Only black, like a print from a woodblock.", "Solo nero, come una stampa su legno."] },
  dot: { f: 3, lv: 4, n: ["Dotwork", "Dotwork"], d: ["Shadows made of thousands of dots.", "Ombre fatte di migliaia di puntini."] },
  eng: { f: 3, lv: 9, n: ["Engraving", "Incisione"], d: ["Parallel lines, like an old banknote.", "Linee parallele, come su una banconota antica."] },
  cyb: { f: 3, lv: 16, n: ["Cyber Sigilism", "Cyber Sigilism"], d: ["Thorny symmetry, half spell, half circuit.", "Simmetria spinosa, metà incantesimo e metà circuito."] },
  dar: { f: 3, lv: 24, n: ["Dark Horror", "Dark Horror"], d: ["Smoke, drips and very deep black.", "Fumo, colature e nero profondissimo."] },
  ire: { f: 4, lv: 1, n: ["Irezumi", "Irezumi"], d: ["Japanese bodysuits: wind, waves, seasons.", "Il giapponese: vento, onde e stagioni."] },
  pol: { f: 4, lv: 4, n: ["Polynesian", "Polinesiano"], d: ["Bands of signs that tell a family story.", "Fasce di segni che raccontano una famiglia."] },
  man: { f: 4, lv: 9, n: ["Mandala", "Mandala"], d: ["Petals repeated around one centre.", "Petali ripetuti attorno a un centro."] },
  cel: { f: 4, lv: 16, n: ["Celtic", "Celtico"], d: ["Knots with no beginning and no end.", "Nodi senza inizio e senza fine."] },
  geo: { f: 4, lv: 24, n: ["Geometric", "Geometrico"], d: ["Half alive, half made of triangles.", "Metà vivo, metà fatto di triangoli."] },
  rea: { f: 5, lv: 1, n: ["Black & Grey", "Realismo Black & Grey"], d: ["A photograph in diluted black.", "Una fotografia fatta col nero diluito."] },
  col: { f: 5, lv: 4, n: ["Colour Realism", "Realismo a colori"], d: ["No outline, only colour and light.", "Nessun contorno, solo colore e luce."] },
  tra: { f: 5, lv: 9, n: ["Trash Polka", "Trash Polka"], d: ["Realism smashed with red brush strokes.", "Realismo rotto da pennellate rosse."] },
  bio: { f: 5, lv: 16, n: ["Biomechanical", "Biomeccanico"], d: ["Skin opens, machinery inside.", "La pelle si apre e dentro ci sono ingranaggi."] },
  sur: { f: 5, lv: 24, n: ["Surrealism", "Surrealismo"], d: ["Things that only meet in dreams.", "Cose che si incontrano solo nei sogni."] },
};
// I disegni: st = stile, one = si fa tutto a linee (niente fase di riempimento)
const DESIGNS = {
  logo: { st: null, n: ["The Lighthouse", "The Lighthouse"] },
  old2: { st: "old", n: ["Keeper's light", "La luce del guardiano"] }, old1: { st: "old", n: ["Rose & dagger", "Rosa e pugnale"] },
  min2: { st: "min", one: 1, n: ["Little lighthouse", "Piccolo faro"] }, min1: { st: "min", one: 1, n: ["Horizon", "Orizzonte"] },
  let1: { st: "let", n: ["Only the Brave", "Only the Brave"] }, let2: { st: "let", one: 1, n: ["Famiglia", "Famiglia"] },
  tri1: { st: "tri", n: ["Mantis", "Mantide"] }, tri2: { st: "tri", n: ["Black sun", "Sole nero"] },
  ign1: { st: "ign", one: 1, n: ["No regerts", "No regerts"] }, ign2: { st: "ign", one: 1, n: ["Born to disegnare", "Born to disegnare"] },
  fin1: { st: "fin", n: ["Long-stem rose", "Rosa a stelo lungo"] }, fin2: { st: "fin", n: ["Shell", "Conchiglia"] },
  one1: { st: "one", one: 1, n: ["Profile", "Profilo"] }, one2: { st: "one", one: 1, n: ["Coast", "Costa"] },
  bot1: { st: "bot", n: ["Gazania", "Gazania"] }, bot2: { st: "bot", n: ["Pomegranate", "Melograno"] },
  wat1: { st: "wat", n: ["Koi in flames", "Carpa di fuoco"] }, wat2: { st: "wat", n: ["Galaxy whale", "Balena galassia"] },
  ske1: { st: "ske", n: ["Horse study", "Studio di cavallo"] }, ske2: { st: "ske", n: ["Elephant study", "Studio di elefante"] },
  neo1: { st: "neo", n: ["Skull & roses", "Teschio e rose"] }, neo2: { st: "neo", n: ["Snake & dagger", "Serpente e pugnale"] },
  new1: { st: "new", n: ["Rat on the radio", "Topo alla radio"] }, new2: { st: "new", n: ["Toxic shark", "Squalo tossico"] },
  chi1: { st: "chi", n: ["Mi vida", "Mi vida"] }, chi2: { st: "chi", n: ["Hands & rosary", "Mani e rosario"] },
  ani1: { st: "ani", n: ["The stare", "Lo sguardo"] }, ani2: { st: "ani", n: ["Katana at sunset", "Katana al tramonto"] },
  pix1: { st: "pix", n: ["8-bit lighthouse", "Faro a 8 bit"] }, pix2: { st: "pix", n: ["Extra life", "Vita extra"] },
  bla1: { st: "bla", n: ["Bull", "Toro"] }, bla2: { st: "bla", n: ["Snake & black moon", "Serpente e luna nera"] },
  dot1: { st: "dot", n: ["Skull", "Teschio"] }, dot2: { st: "dot", n: ["Peony", "Peonia"] },
  eng1: { st: "eng", n: ["Anatomical heart", "Cuore anatomico"] }, eng2: { st: "eng", n: ["Galleon", "Galeone"] },
  cyb1: { st: "cyb", n: ["Nerve", "Nervo"] }, cyb2: { st: "cyb", one: 1, n: ["Thorn heart", "Cuore di spine"] },
  dar1: { st: "dar", n: ["Gas mask", "Maschera antigas"] }, dar2: { st: "dar", n: ["Ribs & candles", "Costole e candele"] },
  ire1: { st: "ire", n: ["Koi & maple", "Carpa e acero"] }, ire2: { st: "ire", n: ["Snake & peony", "Serpente e peonia"] },
  pol1: { st: "pol", n: ["Sun shield", "Scudo del sole"] }, pol2: { st: "pol", n: ["Manta", "Manta"] },
  man1: { st: "man", one: 1, n: ["Breath", "Respiro"] }, man2: { st: "man", n: ["Moons", "Lune"] },
  cel1: { st: "cel", one: 1, n: ["Endless knot", "Nodo infinito"] }, cel2: { st: "cel", one: 1, n: ["High cross", "Croce alta"] },
  geo1: { st: "geo", n: ["Lion, half", "Mezzo leone"] }, geo2: { st: "geo", n: ["Elephant, half", "Mezzo elefante"] },
  rea1: { st: "rea", n: ["Lion", "Leone"] }, rea2: { st: "rea", n: ["Watch & rose", "Orologio e rosa"] },
  col1: { st: "col", n: ["Red rose", "Rosa rossa"] }, col2: { st: "col", n: ["Blue manta", "Manta blu"] },
  tra1: { st: "tra", n: ["Out of time", "Fuori tempo"] }, tra2: { st: "tra", n: ["Red skull", "Teschio rosso"] },
  bio1: { st: "bio", n: ["Steel spine", "Spina d'acciaio"] }, bio2: { st: "bio", n: ["Engine heart", "Cuore a motore"] },
  sur1: { st: "sur", n: ["Whale's lighthouse", "Il faro sulla balena"] }, sur2: { st: "sur", n: ["Sea in mind", "Il mare in testa"] },
};
const MASTERY = [1, 3, 8];                  // tatuaggi a mano per 1, 2, 3 stelle
const STAR_BONUS = .02;                     // ogni stella: +2% a tutto
// Il tatuaggio a mano: sezioni per fase secondo la grandezza, e quanta parte del prezzo arriva durante il lavoro
const SECTIONS = { line: [5, 8, 11], fill: [4, 6, 8], wipe: [3, 4, 5] };
const LIVE = .6, GOLD = 5, COMBO = { time: 2.5, max: 20 };
const SHIP = { every: [70, 130], stay: 14, sec: 60 }; // la nave di passaggio: regala 60 secondi di guadagno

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
  { id: "needle",  cost: 45,   mult: 2.3, max: 14, n: ["Wider needles", "Aghi più larghi"], d: ["Easier lines, wider shading", "Linee più facili, ombre più larghe"], v: l => "+" + l * 12 + "%" },
  { id: "ink",     cost: 80,   mult: 2.4, max: 25, n: ["Better ink", "Inchiostro migliore"], d: ["Your own tattoos pay more", "I tatuaggi fatti da te rendono di più"], v: l => "+" + l * 20 + "%" },
  { id: "flow",    cost: 350,  mult: 3.0, max: 8,  n: ["Steady hand", "Mano ferma"], d: ["Combos give bigger tips", "Le serie danno mance più alte"], v: l => "+" + (50 + l * 15) + "%" },
  { id: "helper",  cost: 900,  mult: 3.2, max: 12, n: ["Second pair of hands", "Un paio di mani in più"], d: ["Inks and calls clients when you stop", "Tatua e chiama i clienti quando ti fermi"], v: l => l ? l + "×" : "0" },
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

// Obiettivi in ordine: t = cosa controllare, premio = 45 secondi di guadagno (minimo m €)
const styleCount = s => Object.keys(STYLES).filter(k => Object.keys(DESIGNS).some(id => DESIGNS[id].st === k && s.made[id])).length;
const GOALS = [
  { n: ["Ink your first tattoo", "Fai il tuo primo tatuaggio"], t: s => [s.done, 1], m: 10 },
  { n: ["Hire your apprentice in the lighthouse", "Assumi l'apprendista nel faro"], t: s => [s.floors[0], 1], m: 25, go: "tower" },
  { n: ["Unlock Lettering: Bench to level 3", "Sblocca il Lettering: Banco al livello 3"], t: s => [s.floors[0], 3], m: 30, go: "tower" },
  { n: ["Buy wider needles", "Compra aghi più larghi"], t: s => [s.up.needle, 1], m: 40, go: "up" },
  { n: ["Reach a ×8 combo", "Arriva a una serie ×8"], t: s => [s.best, 8], m: 70 },
  { n: ["Unlock Tribal: Bench to level 6", "Sblocca il Tribal: Banco al livello 6"], t: s => [s.floors[0], 6], m: 90, go: "tower" },
  { n: ["Light the lighthouse", "Accendi la luce del faro"], t: s => [s.lights, 1], m: 120, go: "tower" },
  { n: ["Ink 3 different styles", "Tatua 3 stili diversi"], t: s => [styleCount(s), 3], m: 200 },
  { n: ["Open the Fine Line studio", "Apri lo studio Fine Line"], t: s => [s.floors[1], 1], m: 250, go: "tower" },
  { n: ["Find 3 golden spots", "Trova 3 punti d'oro"], t: s => [s.golds, 3], m: 500 },
  { n: ["Fine Line to level 9", "Fine Line al livello 9"], t: s => [s.floors[1], 9], m: 1200, go: "tower" },
  { n: ["Ink 8 different styles", "Tatua 8 stili diversi"], t: s => [styleCount(s), 8], m: 2500, go: "book" },
  { n: ["Open the Old School studio", "Apri lo studio Old School"], t: s => [s.floors[2], 1], m: 3000, go: "tower" },
  { n: ["Buy the rotary pen", "Compra la penna rotativa"], t: s => [s.machine, 1], m: 8000, go: "up" },
  { n: ["Finish 25 tattoos", "Finisci 25 tatuaggi"], t: s => [s.done, 25], m: 2e4 },
  { n: ["Greet 3 passing ships", "Saluta 3 navi di passaggio"], t: s => [s.ships, 3], m: 3e4 },
  { n: ["Open the Blackwork studio", "Apri lo studio Blackwork"], t: s => [s.floors[3], 1], m: 5e4, go: "tower" },
  { n: ["Ink 15 different styles", "Tatua 15 stili diversi"], t: s => [styleCount(s), 15], m: 1e5, go: "book" },
  { n: ["Bring 3 floors to level 25", "Porta 3 piani al livello 25"], t: s => [s.floors.filter(l => l >= 25).length, 3], m: 2e5, go: "tower" },
  { n: ["Open the Irezumi studio", "Apri lo studio Irezumi"], t: s => [s.floors[4], 1], m: 6e5, go: "tower" },
  { n: ["Collect 40 stars", "Raccogli 40 stelle"], t: s => [starCount(s), 40], m: 2e6, go: "book" },
  { n: ["Open the Realism studio", "Apri lo studio Realismo"], t: s => [s.floors[5], 1], m: 1e7, go: "tower" },
  { n: ["Light a new coast", "Illumina una nuova costa"], t: s => [s.coast, 1], m: 1e4, go: "tower" },
  { n: ["Ink all 30 styles", "Tatua tutti i 30 stili"], t: s => [styleCount(s), 30], m: 1e7, go: "book" },
  { n: ["Finish 100 tattoos", "Finisci 100 tatuaggi"], t: s => [s.done, 100], m: 1e6 },
  { n: ["Three stars on every design", "Tre stelle su ogni disegno"], t: s => [starCount(s), Object.keys(DESIGNS).length * 3], m: 1e9, go: "book" },
];
