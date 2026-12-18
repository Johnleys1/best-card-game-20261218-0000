'use strict';
/* AURELIA II — 180-Card Court of Tides & Thorns
   5 lanes · suit-cycle combos · forecast duels · relic drafts · contracts · 14 rival courts.
   Static, offline, no dependencies. All art is inline SVG/CSS. */
const $ = (s, r) => (r || document).querySelector(s);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';
let seed = (parseInt(params.get('seed') || '20261219', 10) >>> 0) || 20261219;
function rng() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const pick = arr => arr[Math.floor(rng() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- suits & the cycle ----------------
   Tides drown Embers · Embers burn Thorns · Thorns pierce Stars ·
   Stars outshine Roots · Roots drink the Tides. */
const SUITS = [
  { id: 'tide',  name: 'Tides',  color: '#2e9be6', deep: '#0d3d63', beats: 'ember', combo: 'Tide Surge',
    titles: ['Foam Herald','Reef Squire','Pearl Duelist','Brine Oracle','Wave Captain','Coral Magistrate','Deep Cartographer','Storm Herald','Abyssal Judge','Moon-Tide Regent','Leviathan Envoy','Queen of the Ninth Wave'] },
  { id: 'ember', name: 'Embers', color: '#e06a3b', deep: '#5f2410', beats: 'thorn', combo: 'Ember Waltz',
    titles: ['Cinder Page','Kiln Keeper','Spark Fencer','Ash Prophet','Flame Captain','Magma Magistrate','Pyre Cartographer','Wildfire Herald','Cinder Judge','Solar Regent','Phoenix Envoy','Emperor of the Last Kiln'] },
  { id: 'thorn', name: 'Thorns', color: '#58b368', deep: '#173d20', beats: 'star', combo: 'Thorn Bloom',
    titles: ['Briar Page','Hedge Squire','Rose Duelist','Bramble Oracle','Thorn Captain','Garden Magistrate','Maze Cartographer','Hawthorn Herald','Verdant Judge','Bloom Regent','Antler Envoy','Matriarch of the Briar Court'] },
  { id: 'star',  name: 'Stars',  color: '#b07fe8', deep: '#3a2060', beats: 'root', combo: 'Starfall Chorus',
    titles: ['Comet Page','Orbit Squire','Nova Duelist','Astral Oracle','Meteor Captain','Zodiac Magistrate','Void Cartographer','Eclipse Herald','Celestial Judge','Aurora Regent','Supernova Envoy','Sovereign of the Open Sky'] },
  { id: 'root',  name: 'Roots',  color: '#c9a24b', deep: '#4a3608', beats: 'tide', combo: 'Rootquake',
    titles: ['Acorn Page','Moss Squire','Oak Duelist','Mycelium Oracle','Grove Captain','Harvest Magistrate','Leyline Cartographer','Elderwood Herald','Stone Judge','Amber Regent','Worldtree Envoy','King Beneath the Mountain'] },
];
const SUIT = Object.fromEntries(SUITS.map(s => [s.id, s]));
const ICONS = {
  tide: '<path d="M4 15c4-5 8-5 12 0s8 5 12 0" fill="none" stroke="COLOR" stroke-width="3" stroke-linecap="round"/><path d="M4 23c4-5 8-5 12 0s8 5 12 0" fill="none" stroke="COLOR" stroke-width="3" stroke-linecap="round" opacity=".65"/><circle cx="16" cy="7" r="3.4" fill="COLOR"/>',
  ember: '<path d="M16 3c2 6 8 8 8 15a8 8 0 1 1-16 0c0-4 2-6 4-9 1 2 2 3 4 4 0-4 0-7 0-10z" fill="COLOR"/>',
  thorn: '<path d="M16 29V10M16 18l-7-6M16 14l7-7M9 12l-1-5M23 7l1-5" stroke="COLOR" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="16" cy="6" r="3.6" fill="COLOR"/>',
  star: '<path d="M16 3l3.6 8.6L29 13l-7 6.2 2.2 9.3L16 23.4l-8.2 5.1L10 19.2 3 13l9.4-1.4z" fill="COLOR"/>',
  root: '<path d="M16 4v10M16 14c0 6-7 6-9 12M16 14c0 7 7 7 9 13M16 14v14" stroke="COLOR" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 4c-4-2-8 0-9 4 4 1 8-1 9-4zm0 0c4-2 8 0 9 4-4 1-8-1-9-4z" fill="COLOR"/>',
};
const icon = (suit, size) => `<svg viewBox="0 0 32 32" width="${size || 16}" height="${size || 16}" aria-hidden="true">${ICONS[suit].split('COLOR').join(SUIT[suit].color)}</svg>`;

/* ---------------- the 180-card collection ----------------
   5 suits × 12 ranks × 3 forms (courtier / Elder / Astral) = 180 unique cards. */
const FORMS = ['', 'Elder ', 'Astral '];
const FX = [
  { id: 'thorns',  label: 'Thorns',  text: v => `Thorns ${v}: reflect ${v} to the enemy court when clashed.` },
  { id: 'shield',  label: 'Shield',  text: v => `Shield ${v}: +${v} clash power; absorbs a losing margin.` },
  { id: 'charge',  label: 'Charge',  text: v => `Charge ${v}: gains +${v} power after every clash it survives.` },
  { id: 'shatter', label: 'Shatter', text: v => `Shatter: destroys the opposing Shield, then strikes for +${v}.` },
  { id: 'venom',   label: 'Venom',   text: v => `Venom ${v}: opposing courtier weakens and its court bleeds ${v} each clash.` },
  { id: 'cleanse', label: 'Cleanse', text: v => `Cleanse: on play, purge Venom from allies and mend your court ${v}.` },
  { id: 'surge',   label: 'Surge',   text: v => `Surge ${v}: +${v} extra power against the suit it beats.` },
  { id: 'draw',    label: 'Insight', text: v => `Insight: on play, draw ${v > 3 ? 2 : 1} card${v > 3 ? 's' : ''} and gain 1 energy.` },
];
const CARDS = [];
SUITS.forEach((suit, si) => {
  for (let rank = 1; rank <= 12; rank++) {
    for (let form = 0; form < 3; form++) {
      const fx = FX[(rank + form * 3 + si * 2) % FX.length];
      const fxVal = 1 + Math.floor((rank + form * 2) / 4);
      const grade = rank + form * 2;
      CARDS.push({
        id: CARDS.length, suit: suit.id, rank, form,
        name: FORMS[form] + suit.titles[rank - 1],
        cost: clamp(Math.round(grade / 3), 1, 6),
        power: 3 + rank + form * 2 + (si % 2),
        rarity: grade >= 15 ? 'legendary' : grade >= 12 ? 'epic' : grade >= 9 ? 'rare' : 'common',
        fx: fx.id, fxLabel: fx.label, fxVal, fxText: fx.text(fxVal),
      });
    }
  }
});
const card = id => CARDS[id];

/* ---------------- 14 rival courts ---------------- */
const RIVALS = [
  ['Mira of the Shallows', 'Tide court · gentle opener', 'tide', 'none'],
  ['Baron Cinderwick', 'Ember court · kiln-smoke duels', 'ember', 'shield'],
  ['Sister Bramble', 'Thorn court · every rose bites', 'thorn', 'thorns'],
  ['Lord Vesperine', 'Star court · duels by comet-light', 'star', 'charge'],
  ['Old Rootmother', 'Root court · patience, then avalanche', 'root', 'heal'],
  ['Captain Saltwrack', 'Tide court · wrecks forecasters', 'tide', 'venom'],
  ['Duchess Pyralis', 'Ember court · burns the briar maze', 'ember', 'power'],
  ['The Hedge Knight', 'Thorn court · undefeated at garden chess', 'thorn', 'shield'],
  ['Oracle Nyxandra', 'Star court · she has seen your hand', 'star', 'energy'],
  ['King Underhill', 'Root court · the mountain plays back', 'root', 'thorns'],
  ['Admiral Moonfall', 'Tide court · fleets in every lane', 'tide', 'energy'],
  ['Empress Ashveil', 'Ember court · ash over the whole board', 'ember', 'venom'],
  ['Matriarch Rosethorn', 'Thorn court · the briar throne itself', 'thorn', 'power'],
  ['AURELIA, First Sovereign', 'All five suits · the final court', 'star', 'all'],
].map((r, i) => ({ idx: i, name: r[0], title: r[1], suit: r[2], rule: r[3],
  hp: 20 + i * 2, ruleText: {
    none: 'No house rule — a fair first duel.', shield: 'House rule: courtiers enter with Shield 2.',
    thorns: 'House rule: every courtier has Thorns 1.', charge: 'House rule: survivors Charge +1 extra.',
    heal: 'House rule: the court mends 2 after each clash.', venom: 'House rule: courtiers enter Venomed-for-you: your lane foe takes Venom 1.',
    power: 'House rule: courtiers strike at +2 power.', energy: 'House rule: +1 energy every turn.',
    all: 'House rule: Shield 2, Thorns 1, +1 energy. Good luck, Sovereign.',
  }[r[3]] }));

/* ---------------- relics & contracts ---------------- */
const RELICS = [
  ['tideglass', '🌊', 'Tideglass Crown', '+1 energy every turn.'],
  ['secondhand', '🃏', 'Second Hand of Fate', 'Draw +1 card each turn.'],
  ['briarheart', '🌹', 'Briarheart', 'Your Thorns reflect double.'],
  ['aegis', '🛡️', 'Aegis of First Light', 'Your courtiers enter with Shield 2.'],
  ['choir', '🎶', 'Combo Choir', 'Suit combos grant +1 extra power.'],
  ['cycleblade', '⚔️', 'Cycleblade', 'Suit advantage is +4 instead of +3.'],
  ['coffer', '🪙', 'Gilded Coffer', 'Contract and duel coins are doubled.'],
  ['phoenix', '🔥', 'Phoenix Feather', 'Mend 10 court HP after every duel won.'],
  ['hourglass', '⏳', 'Charging Hourglass', 'Your Charge grows +1 faster.'],
  ['venomvial', '🧪', 'Venom Vial', 'Your Venom bites for +1.'],
  ['bulwark', '🏰', 'Bulwark Charter', '+10 maximum court HP, mended now.'],
  ['openhand', '✋', 'Open Hand', 'Start every duel with 2 extra cards.'],
].map(r => ({ id: r[0], icon: r[1], name: r[2], text: r[3] }));
const RELIC = Object.fromEntries(RELICS.map(r => [r.id, r]));

const CONTRACT_POOL = [
  { id: 'suit3', make: () => { const s = pick(SUITS); return { text: `Play 3 ${s.name} courtiers`, goal: 3, key: 'suit:' + s.id, reward: 14 }; } },
  { id: 'combo1', make: () => ({ text: 'Trigger a suit combo', goal: 1, key: 'combos', reward: 16 }) },
  { id: 'lanes3', make: () => ({ text: 'Win 3 lanes in one clash', goal: 3, key: 'bestLanes', reward: 18 }) },
  { id: 'dmg12', make: () => ({ text: 'Deal 12 court damage', goal: 12, key: 'courtDmg', reward: 16 }) },
  { id: 'play6', make: () => ({ text: 'Play 6 courtiers', goal: 6, key: 'played', reward: 12 }) },
  { id: 'epic1', make: () => ({ text: 'Play an Epic or Legendary courtier', goal: 1, key: 'epicPlayed', reward: 15 }) },
  { id: 'clean', make: () => ({ text: 'Win a clash lane with Shield standing', goal: 1, key: 'shieldWins', reward: 14 }) },
  { id: 'counter2', make: () => ({ text: 'Win 2 lanes with suit advantage', goal: 2, key: 'counterWins', reward: 17 }) },
];

/* ---------------- state ---------------- */
const DIFFS = [{ name: 'Story', hp: 0.85, pow: 0 }, { name: 'Court', hp: 1, pow: 0 }, { name: 'Throne', hp: 1.18, pow: 1 }];
let S = { screen: 'start', difficulty: 1, rivalIdx: 0, coins: 40, score: 0, relics: [],
  courtMax: 36, muted: false, overlay: null, galSuit: 'all', galRarity: 'all',
  stats: { wins: 0, duels: 0, combos: 0, bestCombo: 0, cardsPlayed: 0, contracts: 0 } };
let D = null; // active duel
let uidSeq = 1;
const hasRelic = id => S.relics.includes(id);
const coinMult = () => hasRelic('coffer') ? 2 : 1;

function save() {
  try { localStorage.setItem('aurelia2-save', JSON.stringify({ rivalIdx: S.rivalIdx, coins: S.coins, score: S.score,
    relics: S.relics, courtMax: S.courtMax, difficulty: S.difficulty, stats: S.stats })); } catch (e) {}
}
function loadSave() { try { return JSON.parse(localStorage.getItem('aurelia2-save') || 'null'); } catch (e) { return null; } }

/* ---------------- sound (optional, mutable) ---------------- */
let AC = null;
function beep(f, t, type) {
  if (S.muted || SHOT) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.08, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (t || 0.15));
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + (t || 0.15));
  } catch (e) {}
}
const sfx = { play: () => beep(520, .12, 'triangle'), clash: () => beep(180, .2, 'sawtooth'),
  combo: () => { beep(660, .12, 'triangle'); setTimeout(() => beep(880, .16, 'triangle'), 90); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .22, 'triangle'), i * 110)),
  lose: () => beep(140, .4, 'sawtooth'), coin: () => beep(1180, .1, 'square') };

/* ---------------- decks & instances ---------------- */
function buildDeck(tier, favSuit) {
  const ids = [];
  while (ids.length < 34) {
    const c = pick(CARDS);
    const want = clamp(2 + tier, 2, 13);
    if (Math.abs(c.rank + c.form * 2 - want) > 5 && rng() < 0.75) continue;
    if (favSuit && c.suit !== favSuit && rng() < 0.45) continue;
    ids.push(c.id);
  }
  return shuffle(ids);
}
function inst(cid) {
  const c = card(cid);
  return { uid: uidSeq++, cid, shield: c.fx === 'shield' ? c.fxVal : 0,
    venom: 0, dmg: 0, charge: 0, combo: 0, playedTurn: -1 };
}
function drawFrom(deck, hand, n) {
  for (let i = 0; i < n && deck.length && hand.length < 8; i++) hand.push(inst(deck.pop()));
}

/* effective clash power of an instance against a foe instance (or null) */
function effPow(it, foe, side) {
  if (!it) return 0;
  const c = card(it.cid);
  let p = c.power + it.charge + it.combo - it.dmg + it.shield;
  if (side === 'E') p += DIFFS[S.difficulty].pow + (D && D.rival.rule === 'power' ? 2 : 0);
  if (foe) {
    const fc = card(foe.cid);
    if (SUIT[c.suit].beats === fc.suit) {
      p += (side === 'P' && hasRelic('cycleblade')) ? 4 : 3;
      if (c.fx === 'surge') p += c.fxVal;
    }
    if (c.fx === 'shatter') p += c.fxVal;
  }
  return Math.max(0, p);
}

/* ---------------- duel flow ---------------- */
function logMsg(html) { if (D) { D.log.unshift(html); D.log = D.log.slice(0, 7); } }
let bannerTimer = null;
function banner(title, sub) {
  const b = $('#banner'); if (!b) return;
  b.innerHTML = `<h2>${title}</h2><p>${sub || ''}</p>`;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), 1750);
}
function say(t) { const el = $('#status'); if (el) el.textContent = t; }

function startDuel(idx, keepCourtHp) {
  const rival = RIVALS[idx];
  S.rivalIdx = idx; S.screen = 'duel'; S.overlay = null;
  const eMax = Math.round(rival.hp * DIFFS[S.difficulty].hp);
  D = {
    rival, turn: 1, phase: 'play', selected: null, hoverLane: -1,
    pMax: S.courtMax, pHP: keepCourtHp != null ? clamp(keepCourtHp, 1, S.courtMax) : S.courtMax,
    eMax, eHP: eMax, energy: 0, energyMax: 0,
    deck: buildDeck(idx, null), hand: [], aiDeck: buildDeck(Math.round(idx * 0.65), rival.suit), aiHand: [],
    lanesP: [null, null, null, null, null], lanesE: [null, null, null, null, null],
    played: [], comboFired: [], log: [], floats: [], glow: {}, shake: {},
    track: { played: 0, combos: 0, bestLanes: 0, courtDmg: 0, epicPlayed: 0, shieldWins: 0, counterWins: 0 },
    suitPlayed: {}, contracts: shuffle(CONTRACT_POOL.slice()).slice(0, 3).map(c => ({ ...c.make(), done: false })),
    result: null, draft: null, lastCombo: '',
  };
  S.stats.duels++;
  drawFrom(D.deck, D.hand, 5 + (hasRelic('openhand') ? 2 : 0));
  drawFrom(D.aiDeck, D.aiHand, 5);
  aiPlay();
  beginPlayerTurn(true);
  logMsg(`<b>${rival.name}</b> takes the far court. ${rival.ruleText}`);
  say(`Duel against ${rival.name}. Your turn.`);
  render();
}
function beginPlayerTurn(first) {
  D.phase = 'play'; D.played = []; D.comboFired = []; D.selected = null;
  D.energyMax = Math.min(3 + D.turn - 1, 8) + (hasRelic('tideglass') ? 1 : 0);
  D.energy = D.energyMax;
  if (!first) drawFrom(D.deck, D.hand, 2 + (hasRelic('secondhand') ? 1 : 0));
}
function aiBudget() { return Math.min(3 + D.turn - 1, 8) + ((D.rival.rule === 'energy' || D.rival.rule === 'all') ? 1 : 0); }
function aiPlay() {
  let budget = aiBudget();
  drawFrom(D.aiDeck, D.aiHand, D.turn === 1 ? 0 : 2);
  let guard = 0;
  while (guard++ < 8) {
    const empty = D.lanesE.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (!empty.length) break;
    const affordable = D.aiHand.filter(it => card(it.cid).cost <= budget);
    if (!affordable.length) break;
    // prefer countering the player's lane card, else strongest affordable
    let best = null;
    for (const it of affordable) for (const lane of empty) {
      const foe = D.lanesP[lane];
      let score = effPow(it, foe, 'E') + rng() * 2;
      if (foe && SUIT[card(it.cid).suit].beats === card(foe.cid).suit) score += 4;
      if (!foe) score += 1;
      if (!best || score > best.score) best = { it, lane, score };
    }
    if (!best) break;
    const { it, lane } = best;
    D.aiHand = D.aiHand.filter(x => x.uid !== it.uid);
    budget -= card(it.cid).cost;
    if (D.rival.rule === 'shield' || D.rival.rule === 'all') it.shield += 2;
    it.playedTurn = D.turn;
    D.lanesE[lane] = it;
    if (D.rival.rule === 'venom' && D.lanesP[lane]) D.lanesP[lane].venom += 1;
    if (budget <= 0) break;
  }
}

function contractProgress(c) {
  if (c.key.startsWith('suit:')) return D.suitPlayed[c.key.slice(5)] || 0;
  return D.track[c.key] || 0;
}
function checkContracts() {
  for (const c of D.contracts) {
    if (!c.done && contractProgress(c) >= c.goal) {
      c.done = true;
      const gain = c.reward * coinMult();
      S.coins += gain; S.stats.contracts++; S.score += 250;
      logMsg(`📜 Contract sealed: <b>${c.text}</b> · +${gain} coins`);
      banner('CONTRACT SEALED', `${c.text} · +${gain} coins`);
      sfx.coin();
    }
  }
}

function selectCard(uid) {
  if (!D || D.phase !== 'play') return;
  D.selected = D.selected === uid ? null : uid;
  beep(700, .06, 'triangle');
  render();
}
function hoverLane(i) { if (D && D.hoverLane !== i) { D.hoverLane = i; if (D.selected) render(); } }

function placeCard(lane) {
  if (!D || D.phase !== 'play' || D.selected == null) return;
  const it = D.hand.find(x => x.uid === D.selected);
  if (!it || D.lanesP[lane]) return;
  const c = card(it.cid);
  if (c.cost > D.energy) { banner('NOT ENOUGH ENERGY', `${c.name} costs ${c.cost} — you hold ${D.energy}.`); return; }
  D.hand = D.hand.filter(x => x.uid !== it.uid);
  D.energy -= c.cost;
  if (hasRelic('aegis')) it.shield += 2;
  it.playedTurn = D.turn;
  D.lanesP[lane] = it;
  D.selected = null;
  D.played.push(it.uid);
  D.track.played++; S.stats.cardsPlayed++;
  D.suitPlayed[c.suit] = (D.suitPlayed[c.suit] || 0) + 1;
  if (c.rarity === 'epic' || c.rarity === 'legendary') D.track.epicPlayed++;
  logMsg(`You play <b>${c.name}</b> to lane ${lane + 1} (${SUIT[c.suit].name}, power ${c.power}).`);
  sfx.play();
  // on-play effects
  if (c.fx === 'cleanse') {
    let purged = 0;
    D.lanesP.forEach(x => { if (x && x.venom) { purged += x.venom; x.venom = 0; } });
    D.pHP = clamp(D.pHP + c.fxVal, 0, D.pMax);
    logMsg(`✨ Cleanse mends your court ${c.fxVal}${purged ? ` and purges ${purged} Venom` : ''}.`);
  }
  if (c.fx === 'draw') { drawFrom(D.deck, D.hand, c.fxVal > 3 ? 2 : 1); D.energy += 1; logMsg('🔮 Insight: draw and +1 energy.'); }
  if (c.fx === 'venom' && D.lanesE[lane]) {
    D.lanesE[lane].venom += c.fxVal + (hasRelic('venomvial') ? 1 : 0);
    logMsg(`🧪 Venom seeps into ${card(D.lanesE[lane].cid).name}.`);
  }
  checkCombos(it);
  checkContracts();
  render();
}
function returnCard(lane) {
  if (!D || D.phase !== 'play') return;
  const it = D.lanesP[lane];
  if (!it || it.playedTurn !== D.turn) return;
  D.lanesP[lane] = null;
  D.energy += card(it.cid).cost;
  it.combo = 0;
  D.played = D.played.filter(u => u !== it.uid);
  D.hand.push(it);
  logMsg(`↩ ${card(it.cid).name} returns to your hand (energy refunded).`);
  render();
}
function checkCombos(justPlayed) {
  const playedInsts = D.lanesP.filter(x => x && D.played.includes(x.uid));
  const suit = card(justPlayed.cid).suit;
  const sameSuit = playedInsts.filter(x => card(x.cid).suit === suit);
  if (sameSuit.length >= 2 && !D.comboFired.includes(suit)) {
    D.comboFired.push(suit);
    const bonus = 2 + (hasRelic('choir') ? 1 : 0);
    sameSuit.forEach(x => x.combo += bonus);
    D.track.combos++; S.stats.combos++;
    S.stats.bestCombo = Math.max(S.stats.bestCombo, sameSuit.length);
    D.lastCombo = `${SUIT[suit].combo} +${bonus}`;
    banner(SUIT[suit].combo.toUpperCase() + '!', `${sameSuit.length} ${SUIT[suit].name} courtiers surge +${bonus} power.`);
    logMsg(`🎶 Combo <b>${SUIT[suit].combo}</b>: +${bonus} to ${sameSuit.length} courtiers.`);
    S.score += 150; sfx.combo();
  }
  const ranks = [...new Set(playedInsts.map(x => card(x.cid).rank))].sort((a, b) => a - b);
  const run = ranks.some((r, i) => ranks[i + 1] === r + 1 && ranks[i + 2] === r + 2);
  if (run && !D.comboFired.includes('sequence')) {
    D.comboFired.push('sequence');
    playedInsts.forEach(x => x.combo += 3);
    D.track.combos++; S.stats.combos++;
    D.lastCombo = 'Court Sequence +3';
    banner('COURT SEQUENCE!', 'Three ranks in a row — every courtier played this turn +3.');
    logMsg('🎶 Combo <b>Court Sequence</b>: +3 to all courtiers played this turn.');
    S.score += 200; sfx.combo();
  }
}

const sleep = ms => new Promise(r => setTimeout(r, SHOT ? 0 : ms));
async function endTurn() {
  if (!D || D.phase !== 'play') return;
  D.phase = 'clash'; D.selected = null;
  render();
  banner('THE CLASH', `Turn ${D.turn} — five lanes decide.`);
  await sleep(650);
  let laneWins = 0;
  for (let lane = 0; lane < 5; lane++) {
    const p = D.lanesP[lane], e = D.lanesE[lane];
    if (!p && !e) continue;
    // venom ticks before the clash
    for (const [it, side] of [[p, 'P'], [e, 'E']]) {
      if (it && it.venom > 0) {
        it.dmg += it.venom;
        if (side === 'P') { D.pHP -= it.venom; addFloat(lane, 'P', `☠ -${it.venom}`, 'hurt'); }
        else { D.eHP -= it.venom; D.track.courtDmg += it.venom; addFloat(lane, 'E', `☠ -${it.venom}`, 'hurt'); }
        logMsg(`☠ Venom bites ${card(it.cid).name} and its court for ${it.venom}.`);
      }
    }
    // shatter strips shields
    if (p && e) {
      if (card(p.cid).fx === 'shatter' && e.shield) { logMsg(`💥 Shatter breaks ${card(e.cid).name}'s Shield.`); e.shield = 0; }
      if (card(e.cid).fx === 'shatter' && p.shield) { logMsg(`💥 Shatter breaks ${card(p.cid).name}'s Shield.`); p.shield = 0; }
    }
    const pp = effPow(p, e, 'P'), ep = effPow(e, p, 'E');
    D.shake[lane] = true; sfx.clash();
    if (p && e) {
      if (pp > ep) {
        const dmg = Math.min(pp - ep, 9);
        D.eHP -= dmg; D.track.courtDmg += dmg; laneWins++;
        if (SUIT[card(p.cid).suit].beats === card(e.cid).suit) D.track.counterWins++;
        if (p.shield > 0) D.track.shieldWins++;
        addFloat(lane, 'E', `-${dmg}`, 'hurt'); D.glow[lane] = 'win';
        logMsg(`⚔ Lane ${lane + 1}: <b>${card(p.cid).name}</b> ${pp} beats ${ep} — enemy court -${dmg}.`);
        destroyOrWeaken('E', lane, pp - ep);
        thornsReflect(p, e, 'P');
        S.score += dmg * 100 + 60;
      } else if (ep > pp) {
        const dmg = Math.min(ep - pp, 9);
        D.pHP -= dmg;
        addFloat(lane, 'P', `-${dmg}`, 'hurt'); D.glow[lane] = 'lose';
        logMsg(`⚔ Lane ${lane + 1}: ${card(e.cid).name} ${ep} beats your ${pp} — your court -${dmg}.`);
        destroyOrWeaken('P', lane, ep - pp);
        thornsReflect(e, p, 'E');
      } else {
        D.glow[lane] = 'lose';
        logMsg(`⚔ Lane ${lane + 1}: ${pp} vs ${ep} — both courtiers fall.`);
        addFloat(lane, 'E', '✕', 'hurt'); addFloat(lane, 'P', '✕', 'hurt');
        D.lanesP[lane] = null; D.lanesE[lane] = null;
      }
    } else if (p) {
      const dmg = Math.min(Math.ceil(pp / 3), 8);
      D.eHP -= dmg; D.track.courtDmg += dmg; laneWins++;
      addFloat(lane, 'E', `-${dmg}`, 'hurt'); D.glow[lane] = 'win';
      logMsg(`⚔ Lane ${lane + 1} unopposed: <b>${card(p.cid).name}</b> strikes the court for ${dmg}.`);
      S.score += dmg * 100;
    } else if (e) {
      const dmg = Math.min(Math.ceil(ep / 3), 8);
      D.pHP -= dmg;
      addFloat(lane, 'P', `-${dmg}`, 'hurt'); D.glow[lane] = 'lose';
      logMsg(`⚔ Lane ${lane + 1} unopposed: ${card(e.cid).name} strikes your court for ${dmg}.`);
    }
    render();
    await sleep(520);
    D.shake = {};
    if (D.eHP <= 0 || D.pHP <= 0) break;
  }
  D.track.bestLanes = Math.max(D.track.bestLanes, laneWins);
  checkContracts();
  // survivors charge up
  for (const it of D.lanesP) if (it && card(it.cid).fx === 'charge') it.charge += card(it.cid).fxVal + (hasRelic('hourglass') ? 1 : 0);
  for (const it of D.lanesE) if (it && card(it.cid).fx === 'charge') it.charge += card(it.cid).fxVal + (D.rival.rule === 'charge' ? 1 : 0);
  D.lanesP.forEach(it => { if (it) it.combo = 0; });
  if (D.rival.rule === 'heal' && D.eHP > 0) D.eHP = clamp(D.eHP + 2, 0, D.eMax);
  D.floats = []; D.glow = {};
  if (D.eHP <= 0) return duelWon();
  if (D.pHP <= 0) return duelLost();
  D.turn++;
  aiPlay();
  beginPlayerTurn(false);
  logMsg(`— Turn ${D.turn}. ${D.rival.name} fields ${D.lanesE.filter(Boolean).length} courtiers. Forecast, then strike.`);
  say(`Turn ${D.turn}. Your move.`);
  render();
}
function destroyOrWeaken(side, lane, margin) {
  const lanes = side === 'P' ? D.lanesP : D.lanesE;
  const it = lanes[lane];
  if (!it) return;
  if (it.shield >= margin && it.shield > 0) {
    it.shield = 0; it.dmg += Math.max(0, margin - 1);
    logMsg(`🛡️ ${card(it.cid).name}'s Shield absorbs the blow — it stands, weakened.`);
  } else {
    lanes[lane] = null;
    logMsg(`💀 ${card(it.cid).name} falls in lane ${lane + 1}.`);
  }
}
function thornsReflect(winner, loser, winnerSide) {
  // the loser's thorns bite the winner's court
  let th = card(loser.cid).fx === 'thorns' ? card(loser.cid).fxVal : 0;
  if (winnerSide === 'P' && (D.rival.rule === 'thorns' || D.rival.rule === 'all')) th += 1;
  if (winnerSide === 'E' && hasRelic('briarheart')) th *= 2;
  if (th > 0) {
    if (winnerSide === 'P') { D.pHP -= th; logMsg(`🌹 Thorns reflect ${th} into your court.`); }
    else { D.eHP -= th; D.track.courtDmg += th; logMsg(`🌹 Your Thorns reflect ${th} into the enemy court.`); }
  }
}
function addFloat(lane, side, text, cls) { D.floats.push({ lane, side, text, cls }); }

function duelWon() {
  D.phase = 'over'; D.result = 'win';
  S.stats.wins++;
  const reward = (30 + D.rival.idx * 6) * coinMult();
  S.coins += reward; S.score += 1000 + D.rival.idx * 250;
  if (hasRelic('phoenix')) D.pHP = clamp(D.pHP + 10, 0, D.pMax);
  D.winReward = reward;
  sfx.win();
  logMsg(`🏆 <b>${D.rival.name}</b> yields the court! +${reward} coins.`);
  if (D.rival.idx >= RIVALS.length - 1) {
    S.screen = 'end'; S.rivalIdx = RIVALS.length; save(); render(); return;
  }
  const pool = RELICS.filter(r => !S.relics.includes(r.id));
  D.draft = shuffle(pool.slice()).slice(0, 3);
  S.overlay = 'draft';
  save(); render();
}
function duelLost() {
  D.phase = 'over'; D.result = 'lose';
  sfx.lose();
  logMsg(`💀 Your court falls to <b>${D.rival.name}</b>. The thorns remember.`);
  S.overlay = 'lost';
  save(); render();
}
function pickRelic(id) {
  if (id && !S.relics.includes(id)) {
    S.relics.push(id);
    if (id === 'bulwark') S.courtMax += 10;
    logMsg(`✦ Relic claimed: <b>${RELIC[id].name}</b> — ${RELIC[id].text}`);
  }
  const next = D.rival.idx + 1;
  const healed = clamp(Math.round(D.pHP + S.courtMax * 0.55), 10, S.courtMax);
  S.overlay = null;
  save();
  startDuel(next, healed);
}
function retryDuel() { S.overlay = null; startDuel(D.rival.idx, S.courtMax); }
function newRun() {
  const diff = S.difficulty;
  S = { screen: 'start', difficulty: diff, rivalIdx: 0, coins: 40, score: 0, relics: [],
    courtMax: 36, muted: S.muted, overlay: null, galSuit: 'all', galRarity: 'all',
    stats: { wins: 0, duels: 0, combos: 0, bestCombo: 0, cardsPlayed: 0, contracts: 0 } };
  D = null;
  try { localStorage.removeItem('aurelia2-save'); } catch (e) {}
  render();
}
function continueRun() {
  const sv = loadSave();
  if (!sv) return;
  Object.assign(S, sv, { overlay: null });
  if (S.rivalIdx >= RIVALS.length) { S.screen = 'end'; render(); return; }
  startDuel(S.rivalIdx, S.courtMax);
}

/* ---------------- rendering ---------------- */
function artSVG(c, uid) {
  const s = SUIT[c.suit];
  const gid = 'g' + uid;
  let deco = '';
  const stars = Array.from({ length: 5 + c.rank }, (_, i) => {
    const x = (i * 37 + c.rank * 13) % 116 + 2, y = (i * 23 + c.form * 17) % 50 + 3;
    return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.7}" fill="#fff" opacity="${0.35 + (i % 4) * 0.15}"/>`;
  }).join('');
  if (c.suit === 'tide') deco = `<path d="M0 44 Q 20 30 40 44 T 80 44 T 120 44 V60 H0 Z" fill="${s.color}" opacity=".55"/><path d="M0 52 Q 20 40 40 52 T 80 52 T 120 52 V60 H0 Z" fill="#bfe9ff" opacity=".5"/>`;
  else if (c.suit === 'thorn') deco = `<path d="M6 60 L16 22 L22 60 L34 14 L42 60 L56 26 L62 60 L76 16 L84 60 L98 24 L104 60 L114 30 L120 60 Z" fill="${s.color}" opacity=".5"/>`;
  else if (c.suit === 'ember') deco = `<path d="M14 60 Q8 34 26 22 Q24 40 36 46 Q34 26 52 14 Q52 34 66 42 Q70 24 88 16 Q86 38 100 46 Q104 32 112 28 L114 60 Z" fill="${s.color}" opacity=".55"/>`;
  else if (c.suit === 'star') deco = `<circle cx="96" cy="16" r="10" fill="#ffe9a8" opacity=".85"/><path d="M0 60 L34 34 L58 48 L88 28 L120 44 V60 Z" fill="${s.color}" opacity=".4"/>`;
  else deco = `<path d="M60 60 V26 M60 40 Q40 38 30 58 M60 36 Q82 34 92 56 M60 30 Q48 20 38 24 M60 30 Q74 18 84 22" stroke="${s.color}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".65"/>`;
  return `<svg viewBox="0 0 120 60" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${s.deep}"/><stop offset="1" stop-color="#081426"/></linearGradient></defs>
    <rect width="120" height="60" fill="url(#${gid})"/>${stars}${deco}
    <g transform="translate(44,12) scale(1.05)">${ICONS[c.suit].split('COLOR').join('#ffffff')}</g></svg>`;
}
function statusTags(it) {
  const c = card(it.cid); const tags = [];
  if (it.shield) tags.push(`<span class="tag st-shield" title="Shield absorbs a losing margin">🛡 ${it.shield}</span>`);
  if (c.fx === 'thorns') tags.push(`<span class="tag st-thorns" title="Reflects damage to the enemy court">🌹 ${c.fxVal}</span>`);
  if (it.venom) tags.push(`<span class="tag st-venom" title="Venom: weakens and bleeds its court">☠ ${it.venom}</span>`);
  if (it.charge) tags.push(`<span class="tag st-charge" title="Charged power">⚡ +${it.charge}</span>`);
  if (it.combo) tags.push(`<span class="tag st-charge" title="Combo bonus this turn">🎶 +${it.combo}</span>`);
  if (c.fx === 'shatter') tags.push(`<span class="tag st-shatter" title="Breaks opposing Shield">💥 shatter</span>`);
  if (c.fx === 'cleanse') tags.push(`<span class="tag st-cleanse" title="Purges Venom, mends court">✨ cleanse</span>`);
  return tags.length ? `<div class="tags">${tags.join('')}</div>` : '';
}
function cardHTML(it, opts) {
  opts = opts || {};
  const c = card(it.cid), s = SUIT[c.suit];
  const foe = opts.foe || null;
  const shownPow = opts.board ? effPow(it, foe, opts.side) : c.power;
  const buffed = shownPow !== c.power;
  const cls = ['card', 'r-' + c.rarity, opts.small ? 'small' : '', opts.sel ? 'sel' : '',
    opts.cant ? 'cant' : '', opts.deal ? 'deal' : '', opts.shake ? 'shake' : ''].join(' ');
  const click = opts.onclick ? `onclick="${opts.onclick}"` : '';
  const tag = opts.onclick ? 'button' : 'div';
  return `<${tag} class="${cls}" ${click} title="${c.name} — ${c.fxText} Strong vs ${SUIT[s.beats].name}.">
    <div class="art">${artSVG(c, it.uid)}</div>
    <div class="cost" title="Energy cost">${c.cost}</div>
    <div class="pow ${buffed ? 'buffed' : ''}" title="Clash power">${shownPow}</div>
    <div class="body">
      <div class="nm">${c.name}</div>
      <div class="suitline" style="color:${s.color}">${icon(c.suit, 13)} ${s.name} · ${c.rarity}${opts.small ? '' : ' · rank ' + c.rank}</div>
      <div class="fx">${opts.small ? c.fxLabel + ' ' + c.fxVal + ' › ' + SUIT[s.beats].name.replace(/s$/, '') : c.fxText}</div>
    </div>${statusTags(it)}</${tag}>`;
}
function forecastRows() {
  const sel = D.selected != null ? D.hand.find(x => x.uid === D.selected) : null;
  let projP = 0, projE = 0;
  const rows = [];
  for (let lane = 0; lane < 5; lane++) {
    let p = D.lanesP[lane];
    const e = D.lanesE[lane];
    const hypothetical = !p && sel;
    if (hypothetical) p = sel;
    const pp = effPow(p, e, 'P'), ep = effPow(e, p, 'E');
    let verdict, cls;
    if (!p && !e) { verdict = 'OPEN'; cls = 'v-open'; }
    else if (p && !e) { const d = Math.min(Math.ceil(pp / 3), 8); projP += d; verdict = `STRIKE ${d}`; cls = 'v-win'; }
    else if (!p && e) { const d = Math.min(Math.ceil(ep / 3), 8); projE += d; verdict = `BLEED ${d}`; cls = 'v-lose'; }
    else if (pp > ep) { const d = Math.min(pp - ep, 9); projP += d; verdict = `WIN +${d}`; cls = 'v-win'; }
    else if (ep > pp) { const d = Math.min(ep - pp, 9); projE += d; verdict = `LOSE ${d}`; cls = 'v-lose'; }
    else { verdict = 'BOTH FALL'; cls = 'v-even'; }
    rows.push(`<div class="fcRow"><span style="color:var(--muted);font-weight:800">L${lane + 1}</span>
      <span><b style="color:${p ? '#9dff7a' : 'var(--muted)'}">${p ? pp : '—'}</b>
      <span class="vs">vs</span> <b style="color:${e ? '#ff9d94' : 'var(--muted)'}">${e ? ep : '—'}</b>
      ${hypothetical ? '<span class="vs" title="if placed here"> ◈</span>' : ''}</span>
      <span class="verdict ${cls}">${verdict}</span></div>`);
  }
  return { rows: rows.join(''), projP, projE };
}
function cycleHTML() {
  const order = ['tide', 'ember', 'thorn', 'star', 'root'];
  return `<div class="cycle">${order.map((id, i) =>
    `<div class="cs">${icon(id, 19)}<span style="color:${SUIT[id].color}">${SUIT[id].name}</span></div>${i < 4 ? '<span class="arr">›</span>' : '<span class="arr">↺</span>'}`).join('')}</div>
    <p style="font-size:10.5px;color:var(--muted);margin-top:5px;text-align:center">Beating suit strikes at <b style="color:var(--gold)">+3 power</b> (Tides › Embers › Thorns › Stars › Roots › Tides)</p>`;
}
function courtHTML(side) {
  const isE = side === 'E';
  const hp = isE ? D.eHP : D.pHP, max = isE ? D.eMax : D.pMax;
  const pct = clamp(hp / max * 100, 0, 100);
  const name = isE ? D.rival.name : 'Your Court of Tides & Thorns';
  const sub = isE ? `${D.rival.title} · court ${D.rival.idx + 1} of 14` : `${S.relics.length} relics · ${S.coins} coins · score ${S.score.toLocaleString()}`;
  return `<div class="court">
    <div class="portrait">${icon(isE ? D.rival.suit : 'tide', 38)}</div>
    <div class="who"><b>${name}</b><small>${sub}</small></div>
    <div class="hpwrap"><div class="hpbar"><div class="hpfill ${isE ? 'enemy' : ''}" style="width:${pct}%"></div></div>
    <div class="hpnum">${isE ? 'RIVAL' : 'YOUR'} COURT · ${Math.max(0, hp)} / ${max} HP</div></div></div>`;
}
function laneHTML(side, lane) {
  const lanes = side === 'P' ? D.lanesP : D.lanesE;
  const foeLanes = side === 'P' ? D.lanesE : D.lanesP;
  const it = lanes[lane];
  const target = side === 'P' && !it && D.selected != null && D.phase === 'play';
  const glow = D.glow[lane] ? (D.glow[lane] === 'win' ? 'winGlow' : 'loseGlow') : '';
  const floats = D.floats.filter(f => f.lane === lane && f.side === side)
    .map((f, i) => `<span class="dmgFloat ${f.cls}" style="left:${34 + i * 16}%;top:26%">${f.text}</span>`).join('');
  const inner = it ? cardHTML(it, { small: true, board: true, side, foe: foeLanes[lane],
      shake: !!D.shake[lane],
      onclick: side === 'P' && it.playedTurn === D.turn && D.phase === 'play' ? `G.returnCard(${lane})` : null })
    : '';
  return `<div class="lane ${side === 'E' ? 'foe' : ''} ${!it && side === 'P' ? 'emptyHint' : ''} ${target ? 'target' : ''} ${glow}"
    ${target ? `onclick="G.placeCard(${lane})" onmouseenter="G.hoverLane(${lane})"` : ''}>
    <span class="laneNo">LANE ${lane + 1}</span>${inner}${floats}</div>`;
}
function duelHTML() {
  const fc = forecastRows();
  const orbs = Array.from({ length: D.energyMax }, (_, i) =>
    `<span class="orb ${i < D.energy ? '' : 'spent'}"></span>`).join('');
  const hand = D.hand.map((it, i) => cardHTML(it, {
    sel: D.selected === it.uid, cant: card(it.cid).cost > D.energy, deal: true,
    onclick: `G.selectCard(${it.uid})`,
  })).join('') || '<p style="color:var(--muted);align-self:center">Hand empty — end the turn to draw.</p>';
  const contracts = D.contracts.map(c => {
    const prog = Math.min(contractProgress(c), c.goal);
    return `<div class="contract ${c.done ? 'done' : ''}"><b>${c.done ? '✓ ' : '📜 '}${c.text}</b>
      <div class="bar"><i style="width:${prog / c.goal * 100}%"></i></div>
      <small>${prog} / ${c.goal} · reward ${c.reward * coinMult()} coins</small></div>`;
  }).join('');
  return `<div class="duel">
    <aside class="side left">
      <div class="panel"><h3>🔮 Forecast duel</h3>${fc.rows}
        <p style="font-size:11.5px;margin-top:6px">Projected court damage:
        <b style="color:#9dff7a">you deal ${fc.projP}</b> ·
        <b style="color:#ff9d94">you take ${fc.projE}</b></p>
        <p style="font-size:10.5px;color:var(--muted);margin-top:3px">${D.selected ? 'Showing your selected courtier in every open lane.' : 'Select a courtier to preview every open lane.'}</p></div>
      <div class="panel"><h3>Suit cycle</h3>${cycleHTML()}</div>
      <div class="panel" style="flex:1;display:flex;flex-direction:column"><h3>Court chronicle</h3>
        <div class="log">${D.log.map(l => `<div>${l}</div>`).join('')}</div></div>
    </aside>
    <main class="arena">
      ${courtHTML('E')}
      <div class="lanes">${[0, 1, 2, 3, 4].map(l => laneHTML('E', l)).join('')}</div>
      <div class="clashRow"><span class="turnTag">Turn ${D.turn} ${D.lastCombo ? '· 🎶 ' + D.lastCombo : ''}</span>
        <span class="rule"></span>
        <button id="endTurn" onclick="G.endTurn()" ${D.phase !== 'play' ? 'disabled' : ''}>⚔ END TURN — CLASH</button>
        <span class="rule"></span><span class="turnTag" style="color:var(--gold)">Deck ${D.deck.length}</span></div>
      <div class="lanes">${[0, 1, 2, 3, 4].map(l => laneHTML('P', l)).join('')}</div>
      ${courtHTML('P')}
      <div class="handZone">
        <div class="handLabel"><b>Your hand — click a courtier, then a glowing lane</b>
          <span class="energy">${orbs}<b style="color:var(--ink)">${D.energy}/${D.energyMax} energy</b></span></div>
        <div class="hand">${hand}</div>
      </div>
    </main>
    <aside class="side right">
      <div class="panel"><h3>📜 Contracts</h3>${contracts}</div>
      <div class="panel"><h3>✦ Relics (${S.relics.length})</h3>
        <div class="relicRow">${S.relics.length ? S.relics.map(id =>
          `<span class="relic" title="${RELIC[id].text}">${RELIC[id].icon} ${RELIC[id].name}</span>`).join('')
          : '<span style="font-size:11.5px;color:var(--muted)">Win a duel to draft 1 of 3 relics.</span>'}</div></div>
      <div class="panel"><h3>House rule</h3><p style="font-size:12px;line-height:1.5">${D.rival.ruleText}</p>
        <p style="font-size:11px;color:var(--muted);margin-top:5px">Combos: 2+ same suit = named surge · 3 ranks in a row = Court Sequence. Click a courtier you just played to take it back.</p></div>
      <div class="panel" style="margin-top:auto"><h3>Keys</h3>
        <p style="font-size:11.5px;color:var(--muted);line-height:1.6">1–8 select · Q W E R T lanes · Enter clash · C collection · H help</p></div>
    </aside>
  </div><div id="banner"></div>`;
}
function mapHTML() {
  return `<div class="courtMap">${RIVALS.map((r, i) => {
    const cls = i < S.rivalIdx ? 'done' : i === S.rivalIdx ? 'now' : '';
    return `<div class="node ${cls}"><span class="dot">${i < S.rivalIdx ? '✓' : i + 1}</span>
      <span><b>${r.name}</b><small>${SUIT[r.suit].name} court · ${r.hp} HP</small></span></div>`;
  }).join('')}</div>`;
}
function startHTML() {
  const sv = loadSave();
  return `<div class="hero">
    <section class="heroL">
      <div class="kicker">A lane-duel court campaign</div>
      <h2>AURELIA <em>II</em></h2>
      <p class="sub"><b style="color:var(--gold)">180-card Court of Tides &amp; Thorns</b> — 5 lanes,
      suit-cycle combos, forecast duels, relic drafts, contracts &amp; 14 rival courts.
      Read the forecast, bend the cycle, take every throne.</p>
      <div class="featChips">
        <span><b>180</b> unique courtiers</span><span><b>5</b> lanes</span>
        <span><b>5-suit</b> cycle +3</span><span><b>8</b> status arts</span>
        <span><b>12</b> relics to draft</span><span><b>14</b> rival courts</span>
      </div>
      <div style="display:flex;align-items:center;gap:9px;margin:2px 0 4px">
        ${['tide','ember','thorn','star','root'].map((id,i) =>
          `<span style="display:flex;flex-direction:column;align-items:center;gap:2px;width:52px">
             <span style="width:44px;height:44px;border-radius:50%;border:2px solid ${SUIT[id].color};
               background:radial-gradient(circle at 35% 30%, ${SUIT[id].deep}, #081426);
               display:flex;align-items:center;justify-content:center;box-shadow:0 0 16px ${SUIT[id].color}66">${icon(id,27)}</span>
             <small style="font-size:10px;font-weight:900;letter-spacing:1px;color:${SUIT[id].color}">${SUIT[id].name.toUpperCase()}</small></span>
           <span style="color:var(--gold);font-size:17px;font-weight:900;padding-bottom:16px">${i<4?'›':'↺'}</span>`).join('')}
        <span style="font-size:12px;color:var(--muted);max-width:150px;padding-bottom:14px">the suit cycle — beating suit strikes at <b style="color:var(--gold)">+3</b></span>
      </div>
      <div class="diffRow"><span>Difficulty</span>${DIFFS.map((d, i) =>
        `<button class="diff ${S.difficulty === i ? 'on' : ''}" onclick="G.setDiff(${i})">${d.name}</button>`).join('')}</div>
      <div class="btnRow" style="margin-top:12px">
        <button class="bigBtn" onclick="G.begin()">⚔ ${sv && sv.rivalIdx > 0 && sv.rivalIdx < 14 ? 'New campaign' : 'Begin the campaign'}</button>
        ${sv && sv.rivalIdx > 0 && sv.rivalIdx < 14 ? `<button class="ghostBtn" onclick="G.continueRun()">Continue — court ${sv.rivalIdx + 1} of 14</button>` : ''}
        <button class="ghostBtn" onclick="G.openOverlay('collection')">🃏 Collection (180)</button>
        <button class="ghostBtn" onclick="G.openOverlay('help')">How to play</button>
      </div>
      <p style="font-size:12px;color:var(--muted);margin-top:14px">Thorns reflect · Shields absorb · Charge grows ·
      Shatter breaks · Venom bleeds · Cleanse mends. Every duel is forecast before it is fought.</p>
    </section>
    <section class="heroR"><div class="mapPanel">
      <h3>The fourteen courts</h3>
      <p>Win a duel, draft 1 of 3 relics, sign contracts for coin. Your court mends between thrones.</p>
      ${mapHTML()}
    </div></section>
  </div>`;
}
function endHTML() {
  const won = S.rivalIdx >= RIVALS.length;
  return `<div class="endWrap">
    <div class="trophy">${won ? '👑' : '🌹'}</div>
    <div class="kicker">${won ? 'All fourteen courts kneel' : 'The campaign ends'}</div>
    <h2>${won ? 'FIRST SOVEREIGN' : 'AURELIA II'}</h2>
    <p>${won ? 'Tides, Embers, Thorns, Stars and Roots bow to one court. The forecast never lied — you simply read it better than fourteen sovereigns.'
             : 'The briar court keeps its throne this time. Shuffle the 180 and march again.'}</p>
    <div class="statGrid" style="width:min(760px,92%)">
      <div class="statBox"><b>${S.score.toLocaleString()}</b><span>Final score</span></div>
      <div class="statBox"><b>${S.stats.wins} / 14</b><span>Courts taken</span></div>
      <div class="statBox"><b>${S.stats.combos}</b><span>Combos sung</span></div>
      <div class="statBox"><b>${S.coins}</b><span>Coins in coffer</span></div>
      <div class="statBox"><b>${S.relics.length}</b><span>Relics drafted</span></div>
      <div class="statBox"><b>${S.stats.contracts}</b><span>Contracts sealed</span></div>
      <div class="statBox"><b>${S.stats.cardsPlayed}</b><span>Courtiers played</span></div>
      <div class="statBox"><b>${DIFFS[S.difficulty].name}</b><span>Difficulty</span></div>
    </div>
    <div class="btnRow" style="justify-content:center">
      <button class="bigBtn" onclick="G.newRun()">↻ New campaign</button>
      <button class="ghostBtn" onclick="G.openOverlay('collection')">🃏 Browse the 180</button>
    </div>
  </div>`;
}
function overlayHTML() {
  if (!S.overlay) return '';
  if (S.overlay === 'help') return `<div class="overlay"><div class="sheet">
    <h2>How to play — 30 seconds</h2>
    <ul>
      <li><b>Goal:</b> reduce the rival court to 0 HP across <b>5 lanes</b>, then take all <b>14 courts</b>.</li>
      <li><b>Your turn:</b> click a courtier in hand, then a glowing lane. Energy refills and grows each turn. Click a courtier you just played to take it back.</li>
      <li><b>Forecast:</b> the left panel predicts every lane clash live — select a card to preview it in each open lane before you commit.</li>
      <li><b>Suit cycle (+3 power):</b> Tides › Embers › Thorns › Stars › Roots › Tides.</li>
      <li><b>Combos:</b> play 2+ of one suit for a named surge (+2 each); 3 ranks in a row for Court Sequence (+3 all).</li>
      <li><b>Status arts:</b> 🌹 Thorns reflect · 🛡 Shield absorbs · ⚡ Charge grows · 💥 Shatter breaks Shield · ☠ Venom bleeds · ✨ Cleanse mends · 🔮 Insight draws.</li>
      <li><b>Clash:</b> higher power wins the lane and deals the margin to the losing court; unopposed courtiers strike for a third of their power. Survivors stay and Charge.</li>
      <li><b>Between duels:</b> draft 1 of 3 relics, seal contracts for coin, your court mends.</li>
    </ul>
    <div class="btnRow"><button class="bigBtn" onclick="G.closeOverlay()">To the court ⚔</button></div>
  </div></div>`;
  if (S.overlay === 'collection') {
    const list = CARDS.filter(c => (S.galSuit === 'all' || c.suit === S.galSuit) &&
      (S.galRarity === 'all' || c.rarity === S.galRarity));
    return `<div class="overlay"><div class="sheet">
      <h2>The 180-Courtier Collection</h2>
      <p>5 suits × 12 ranks × 3 forms (courtier, Elder, Astral) = <b>${CARDS.length} unique cards</b>. Showing ${list.length}.</p>
      <div class="filterRow"><span style="font-size:11px;letter-spacing:1.4px;color:var(--muted);font-weight:800">SUIT</span>
        <button class="diff ${S.galSuit === 'all' ? 'on' : ''}" onclick="G.gal('suit','all')">All</button>
        ${SUITS.map(s => `<button class="diff ${S.galSuit === s.id ? 'on' : ''}" onclick="G.gal('suit','${s.id}')">${s.name}</button>`).join('')}
        <span style="font-size:11px;letter-spacing:1.4px;color:var(--muted);font-weight:800;margin-left:8px">RARITY</span>
        ${['all', 'common', 'rare', 'epic', 'legendary'].map(r =>
          `<button class="diff ${S.galRarity === r ? 'on' : ''}" onclick="G.gal('rarity','${r}')">${r}</button>`).join('')}
        <button class="ghostBtn" style="margin-left:auto;padding:7px 16px" onclick="G.closeOverlay()">Close ✕</button></div>
      <div class="gallery">${list.map(c => cardHTML(inst(c.id), { small: true })).join('')}</div>
    </div></div>`;
  }
  if (S.overlay === 'draft' && D && D.draft) return `<div class="overlay"><div class="sheet" style="text-align:center">
    <div style="font-size:44px">🏆</div>
    <h2>${D.rival.name} yields!</h2>
    <p>+${D.winReward} coins · your court mends before the next throne. ${D.draft.length ? '<b>Draft 1 of 3 relics:</b>' : '<b>Every relic in the realm is already yours.</b>'}</p>
    <div class="draftRow">${D.draft.map(r => `<button class="draftCard" onclick="G.pickRelic('${r.id}')">
      <div class="ric">${r.icon}</div><h3>${r.name}</h3><p>${r.text}</p></button>`).join('')}</div>
    <button class="ghostBtn" onclick="G.pickRelic(null)">${D.draft.length ? 'Decline all — march on' : 'March on ⚔'}</button>
  </div></div>`;
  if (S.overlay === 'lost' && D) return `<div class="overlay"><div class="sheet" style="text-align:center;max-width:640px">
    <div style="font-size:48px">🥀</div>
    <h2>Your court has fallen</h2>
    <p>${D.rival.name} keeps court ${D.rival.idx + 1} of 14 — this time. Your relics, coins and score are kept; retry with a mended court, or start a fresh campaign.</p>
    <div class="statGrid" style="grid-template-columns:repeat(3,1fr)">
      <div class="statBox"><b>${S.score.toLocaleString()}</b><span>Score</span></div>
      <div class="statBox"><b>${S.stats.wins}</b><span>Courts taken</span></div>
      <div class="statBox"><b>${S.relics.length}</b><span>Relics kept</span></div></div>
    <div class="btnRow" style="justify-content:center">
      <button class="bigBtn" onclick="G.retryDuel()">↻ Retry this court</button>
      <button class="ghostBtn" onclick="G.newRun()">New campaign</button></div>
  </div></div>`;
  return '';
}
function headerHTML() {
  return `<header>
    <div class="brand"><span class="crest">${icon('tide', 34)}</span>
      <div><h1>AURELIA II</h1><small>180 cards · 5 lanes · 14 courts</small></div></div>
    <div class="res">
      <span class="chip"><span>Coins</span>🪙 ${S.coins}</span>
      <span class="chip"><span>Score</span>${S.score.toLocaleString()}</span>
      <span class="chip"><span>Court</span>${Math.min(S.rivalIdx + 1, 14)} / 14</span>
      <button class="hbtn" onclick="G.openOverlay('collection')">🃏 180</button>
      <button class="hbtn" onclick="G.openOverlay('help')">? Help</button>
      <button class="hbtn" onclick="G.toggleMute()">${S.muted ? '🔇' : '🔊'}</button>
      <button class="hbtn" onclick="G.newRun()">↻ Restart</button>
    </div></header>`;
}
function render() {
  const app = $('#app');
  let body = '';
  if (S.screen === 'duel' && D) body = duelHTML();
  else if (S.screen === 'end') body = endHTML();
  else body = startHTML();
  app.innerHTML = headerHTML() + `<div id="screen">${body}${overlayHTML()}</div>`;
}

/* ---------------- public actions & keys ---------------- */
const G = {
  selectCard, placeCard, returnCard, endTurn, hoverLane, pickRelic, retryDuel, newRun, continueRun,
  begin() { const diff = S.difficulty; newRun(); S.difficulty = diff; startDuel(0, S.courtMax); },
  setDiff(i) { S.difficulty = i; render(); },
  openOverlay(name) { S.overlay = name; render(); },
  closeOverlay() { S.overlay = null; render(); },
  gal(kind, val) { if (kind === 'suit') S.galSuit = val; else S.galRarity = val; render(); },
  toggleMute() { S.muted = !S.muted; render(); },
  state: () => S, duel: () => D, CARDS, RIVALS, RELICS, startDuel,
};
window.G = G;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { S.overlay = null; render(); return; }
  if (S.overlay) return;
  const k = e.key.toLowerCase();
  if (k === 'c') return G.openOverlay('collection');
  if (k === 'h') return G.openOverlay('help');
  if (!D || S.screen !== 'duel' || D.phase !== 'play') return;
  if (/^[1-8]$/.test(k)) { const it = D.hand[Number(k) - 1]; if (it) selectCard(it.uid); }
  const lanes = { q: 0, w: 1, e: 2, r: 3, t: 4 };
  if (k in lanes) { if (D.selected != null) placeCard(lanes[k]); else returnCard(lanes[k]); }
  if (k === 'enter' || k === ' ') { e.preventDefault(); endTurn(); }
});

/* ---------------- deterministic shot states ---------------- */
function shotSetup() {
  if (SHOT === 'start') {
    S.rivalIdx = 5; S.coins = 186; S.score = 12450;
    S.relics = ['tideglass', 'choir', 'briarheart'];
    S.stats = { wins: 5, duels: 6, combos: 9, bestCombo: 3, cardsPlayed: 64, contracts: 7 };
    render(); return;
  }
  if (SHOT === 'end') {
    S.screen = 'end'; S.rivalIdx = 14; S.coins = 412; S.score = 48260;
    S.relics = ['tideglass', 'choir', 'briarheart', 'cycleblade', 'phoenix', 'coffer', 'aegis'];
    S.stats = { wins: 14, duels: 16, combos: 31, bestCombo: 4, cardsPlayed: 238, contracts: 26 };
    render(); return;
  }
  if (SHOT === 'play') {
    S.coins = 186; S.score = 12450;
    S.relics = ['tideglass', 'choir', 'briarheart'];
    S.stats = { wins: 5, duels: 6, combos: 9, bestCombo: 3, cardsPlayed: 64, contracts: 7 };
    startDuel(5, 26);
    // rich mid-duel tableau: turn 4, four lanes contested, combo sung, contract nearly sealed
    D.turn = 4; D.energyMax = 7; D.energy = 4; D.eHP = 17; D.pHP = 21;
    const bySuitRank = (suit, rank, form) => CARDS.find(c => c.suit === suit && c.rank === rank && c.form === form).id;
    D.lanesP = [inst(bySuitRank('tide', 8, 1)), inst(bySuitRank('thorn', 7, 2)), inst(bySuitRank('star', 9, 1)), null, inst(bySuitRank('tide', 6, 2))];
    D.lanesE = [inst(bySuitRank('ember', 7, 1)), inst(bySuitRank('star', 8, 1)), inst(bySuitRank('root', 9, 1)), inst(bySuitRank('ember', 6, 2)), inst(bySuitRank('root', 5, 1))];
    D.lanesP[0].combo = 3; D.lanesP[4].combo = 3; D.lanesP[1].shield = 3; D.lanesE[2].venom = 2; D.lanesP[2].charge = 2;
    D.lanesP.forEach(it => { if (it) it.playedTurn = 4; });
    D.hand = [inst(bySuitRank('ember', 10, 1)), inst(bySuitRank('thorn', 5, 1)), inst(bySuitRank('root', 8, 2)),
              inst(bySuitRank('star', 6, 1)), inst(bySuitRank('tide', 11, 1))];
    D.selected = D.hand[0].uid;
    D.lastCombo = 'Tide Surge +3';
    D.track = { played: 7, combos: 1, bestLanes: 2, courtDmg: 11, epicPlayed: 1, shieldWins: 0, counterWins: 1 };
    D.suitPlayed = { tide: 3, thorn: 1 };
    D.contracts = [
      { text: 'Play 3 Tides courtiers', goal: 3, key: 'suit:tide', reward: 14, done: true },
      { text: 'Deal 12 court damage', goal: 12, key: 'courtDmg', reward: 16, done: false },
      { text: 'Win 2 lanes with suit advantage', goal: 2, key: 'counterWins', reward: 17, done: false },
    ];
    D.log = [
      '🎶 Combo <b>Tide Surge</b>: +3 to 2 courtiers.',
      '📜 Contract sealed: <b>Play 3 Tides courtiers</b> · +14 coins',
      '⚔ Lane 2: <b>Astral Thorn Captain</b> 16 beats 11 — enemy court -5.',
      '🧪 Venom seeps into Elder Grove Captain.',
      '— Turn 4. Captain Saltwrack fields 5 courtiers. Forecast, then strike.',
    ];
    render(); return;
  }
  render();
}
shotSetup();
