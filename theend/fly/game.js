// The End – flight. Top-down scrolling shooter in portrait: Birdy hops into his yellow biplane.
// Left thumb steers (a joystick wherever it lands), every tap on the right fires one bullet.
// The world is a muted steampunk factory town full of clockwork contraptions; only Birdy's plane is cap-yellow.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };

// ---------- language ----------
const LANG = {
  de: { hangar: 'Hangar', hangP: 'Schild und Tank bleiben, wie du gelandet bist. Für ein paar Zahnräder wird aufgefüllt.', refuel: n => `Tanken ${n} ⚙`, repair: n => `Flicken ${n} ⚙`, full: 'Voll', poor: 'Zu wenig ⚙', reserve: 'Notreserve aufgefüllt.', sub: 'Der erste Flug', level: 'Level', go: 'Abheben!', kids: 'Kindermodus', back: '← zurück zu Birdy', paused: 'Pause', resume: 'Weiter', restart: 'Neu starten', levels: 'Levels', gears: 'Zahnräder', shield: 'Schild', again: 'Nochmal', done: 'Gelandet!', next: 'Nächstes Level',
    crashed: 'Abgestürzt!', crashedP: 'Der Schild war leer. Birdy klopft sich den Staub vom Helm.', noFuel: 'Kein Benzin!', noFuelP: 'Der Motor hustet und schweigt. Sammle unterwegs Benzinkanister ein.',
    doneP: 'Sauber gelandet. Die Zahnräder kommen in die Werkstatt.', bank: n => `In der Werkstatt: ${n} Zahnräder · Aufrüsten kommt bald`,
    info: n => n <= 3 ? 'Übungsflug: ein voller Tank reicht.' : n <= 4 ? 'Ein Tank reicht nicht mehr – Kanister sammeln!' : 'Wenig Benzin, viele Feinde. Viel Glück, Pilot.',
    kidsOn: 'Kindermodus: 10× Schild und 10× Tank', kidsOff: 'Kindermodus aus', hMove: 'Linker Daumen: fliegen', hShoot: 'Rechts tippen: schießen', fuel: 'Benzin! Fang den Kanister', shieldUp: 'Schild! Flieg drüber zum Reparieren', lowFuel: 'Benzin wird knapp!', lowShield: 'Schild fast leer!', gear: 'Zahnräder sammeln – für die Werkstatt', field: 'Landeplatz in Sicht!' },
  en: { hangar: 'Hangar', hangP: 'Shield and tank stay as you landed. A few gears fill them up.', refuel: n => `Refuel ${n} ⚙`, repair: n => `Patch ${n} ⚙`, full: 'Full', poor: 'Not enough ⚙', reserve: 'Emergency reserve topped up.', sub: 'The first flight', level: 'Level', go: 'Take off!', kids: 'Kids mode', back: '← back to Birdy', paused: 'Paused', resume: 'Resume', restart: 'Restart', levels: 'Levels', gears: 'Gears', shield: 'Shield', again: 'Again', done: 'Landed!', next: 'Next level',
    crashed: 'Crashed!', crashedP: 'The shield ran out. Birdy dusts off his helmet.', noFuel: 'Out of fuel!', noFuelP: 'The engine coughs and goes quiet. Grab fuel cans on the way.',
    doneP: 'A clean landing. The gears go to the workshop.', bank: n => `In the workshop: ${n} gears · upgrades coming soon`,
    info: n => n <= 3 ? 'Practice flight: one full tank is enough.' : n <= 4 ? 'One tank won’t do any more – grab the cans!' : 'Little fuel, lots of enemies. Good luck, pilot.',
    kidsOn: 'Kids mode: 10× shield and 10× fuel tank', kidsOff: 'Kids mode off', hMove: 'Left thumb: fly', hShoot: 'Tap right: shoot', fuel: 'Fuel! Catch the can', shieldUp: 'Shield! Fly over it to patch up', lowFuel: 'Fuel is running low!', lowShield: 'Shield almost gone!', gear: 'Collect gears – for the workshop', field: 'Airfield in sight!' },
};
let T = LANG.de;
{ let want = 'de'; try { const s = localStorage.getItem('irrgarten.lang'); if (LANG[s]) want = s; else { const n = (navigator.language || 'de').slice(0, 2); if (n !== 'de') want = 'en'; } } catch (_) {} T = LANG[want]; document.documentElement.lang = want; }
document.querySelectorAll('[data-t]').forEach(el => { if (T[el.dataset.t]) el.textContent = T[el.dataset.t]; });
function toast(t, ms = 1800) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), ms); }

// ---------- palette ----------
const C = {
  ink: '#22201d', yellow: '#caa03a', yellowL: '#dcb655', yellowD: '#8c6a22', yellowS: '#5a4414',
  steel: '#6a6863', steelL: '#8d8a84', steelD: '#43413d', smoke: '#3a3835', brass: '#9a7a48', bronze: '#8a6a3e',
};

// ---------- canvas & layout ----------
let W = 360, H = 640, S = 1, DPR = 1, SAFE = 0;
function layout() {
  const vw = innerWidth, vh = innerHeight;
  H = Math.round(Math.max(560, Math.min(800, 360 * vh / vw)));
  S = Math.min(vw / 360, vh / H); DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(360 * S * DPR); cv.height = Math.round(H * S * DPR);
  cv.style.width = Math.round(360 * S) + 'px'; cv.style.height = Math.round(H * S) + 'px';
  SAFE = ($('safe').offsetHeight || 0) / S;
  chunks.clear();
  if (P) { P.x = Math.min(P.x, W - 16); P.y = Math.min(P.y, H - 50); }
}
const chunks = new Map();
addEventListener('resize', layout);

// ---------- random ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- sound (tiny synth, nothing to download) ----------
let AC = null, engine = null, master = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination); } catch (_) { AC = null; }
  if (AC && P && P.propOn && (state === 'play' || state === 'intro' || state === 'outro')) engineOn(true);
}
function noiseBuf() { if (noiseBuf.b) return noiseBuf.b; const b = AC.createBuffer(1, AC.sampleRate * .6, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return noiseBuf.b = b; }
function sfx(kind) {
  if (!AC) return; const t = AC.currentTime;
  const g = AC.createGain(); g.connect(master);
  if (kind === 'shot') { const o = AC.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(220, t + .07); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .08); o.connect(g); o.start(t); o.stop(t + .09); return; }
  if (kind === 'gear') { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1320, t); o.frequency.setValueAtTime(1760, t + .05); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); o.start(t); o.stop(t + .17); return; }
  if (kind === 'shield') { for (const [f, d] of [[520, 0], [780, .07], [1040, .14]]) { const o = AC.createOscillator(), gg = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; gg.gain.setValueAtTime(0, t + d); gg.gain.linearRampToValueAtTime(.12, t + d + .01); gg.gain.exponentialRampToValueAtTime(.001, t + d + .25); o.connect(gg); gg.connect(master); o.start(t + d); o.stop(t + d + .26); } return; }
  if (kind === 'fuel') { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(700, t + .25); g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); o.start(t); o.stop(t + .31); return; }
  // noise based: hit, boom, crash
  const n = AC.createBufferSource(); n.buffer = noiseBuf(); const f = AC.createBiquadFilter(); f.type = 'lowpass';
  const len = kind === 'boom' ? .45 : kind === 'crash' ? .9 : .15;
  f.frequency.setValueAtTime(kind === 'hit' ? 2400 : 1200, t); f.frequency.exponentialRampToValueAtTime(120, t + len);
  g.gain.setValueAtTime(kind === 'hit' ? .25 : kind === 'crash' ? .6 : .4, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  n.connect(f); f.connect(g); n.start(t); n.stop(t + len + .02);
}
function engineOn(on) {
  if (!AC) return;
  if (on && !engine) {
    const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = 58; o2.type = 'square'; o2.frequency.value = 29; f.type = 'lowpass'; f.frequency.value = 340; g.gain.value = 0;
    lfo.frequency.value = 14; lg.gain.value = .018; lfo.connect(lg); lg.connect(g.gain);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start(); lfo.start();
    g.gain.setTargetAtTime(.05, AC.currentTime, .4);
    engine = { o, o2, g, lfo };
  } else if (!on && engine) {
    const e = engine; engine = null; e.g.gain.setTargetAtTime(0, AC.currentTime, .15);
    setTimeout(() => { try { e.o.stop(); e.o2.stop(); e.lfo.stop(); } catch (_) {} }, 600);
  }
}
function engineSputter(k) { if (engine) { engine.o.frequency.value = 58 * (.75 + .25 * k) + (Math.random() < .2 ? -20 : 0); } }

// ---------- input: joystick wherever the left thumb lands, tap on the right to shoot ----------
const JR = 42;   // a wide ring for fine steering; the fast plane keeps it responsive
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
let inX = 0, inY = 0, usedMove = false, usedShoot = false;
const toLocal = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
function readJoy() {
  if (joy.id === null) { inX = inY = 0; return; }
  let dx = joy.x - joy.ox, dy = joy.y - joy.oy; const d = Math.hypot(dx, dy);
  if (d < 2) { inX = inY = 0; return; }
  if (d > JR) { joy.ox = joy.x - dx / d * JR; joy.oy = joy.y - dy / d * JR; }  // ring follows a finger that went too far, so turning round is instant
  const m = Math.pow(Math.min(1, (d - 2) / (JR - 2)), .85);              // nearly linear: small moves = slow, precise drift
  inX = dx / d * m; inY = dy / d * m; usedMove = true;
}
addEventListener('pointerdown', e => {
  if (e.target.closest('.ov,.ib,.hb')) return;
  audio(); e.preventDefault();
  if (state === 'intro') { skipIntro(); }
  const p = toLocal(e);
  if (e.clientX < innerWidth / 2) { if (joy.id === null) { joy.id = e.pointerId; joy.ox = joy.x = p.x; joy.oy = joy.y = p.y; readJoy(); } }
  else fire();
}, { passive: false });
addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; const p = toLocal(e); joy.x = p.x; joy.y = p.y; readJoy(); });
const lift = e => { if (e.pointerId === joy.id) { joy.id = null; readJoy(); } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
addEventListener('contextmenu', e => e.preventDefault());
const keys = new Set();
addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
  audio(); const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!e.repeat && (k === ' ' || k === 'j' || k === 'k')) { if (state === 'intro') skipIntro(); fire(); }
  if (!e.repeat && (k === 'p' || k === 'Escape')) { if (state === 'play') pause(); else if (!$('pause').hidden) resume(); }
  keys.add(k);
});
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => { keys.clear(); joy.id = null; readJoy(); if (state === 'play') pause(); });
function readInput() {
  let x = inX, y = inY;
  if (keys.has('ArrowLeft') || keys.has('a')) x = -1; if (keys.has('ArrowRight') || keys.has('d')) x = 1;
  if (keys.has('ArrowUp') || keys.has('w')) y = -1; if (keys.has('ArrowDown') || keys.has('s')) y = 1;
  if (x || y) { if (keys.size) usedMove = true; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } }
  return { x, y };
}

// ---------- progress ----------
let unlocked = store.get('theend.level', 1), bank = store.get('theend.gears', 0), KIDS = store.get('theend.kids', false) === true;
let sel = Math.min(unlocked, store.get('theend.sel', unlocked));

// ---------- level generation ----------
// Each level is a list of events along the flight distance. Fuel gets tighter with every level:
// levels 1–2 one tank is plenty, from level 3 on cans have to be caught, and fewer spare ones are placed.
function makeLevel(n) {
  // Difficulty ramps up gently: "e" grows half as fast as the level number, and each new enemy type
  // or rule gets a couple of levels of its own before the next one arrives.
  const R = rng(n * 7919 + 13), e = 1 + (n - 1) * .5;
  const speed = 60 + 2.5 * Math.min(n - 1, 12);
  const L = 3800 + 500 * Math.min(n - 1, 14);
  const D = L / speed, CAN = 40;
  // fuel: one tank is enough for levels 1–3, then cans are needed, with plenty of spares at first
  let need, cans;
  if (n <= 3) { need = 100 / 1.5; cans = 1; }
  else {
    need = 100 * (1 + .25 * (n - 3));
    const req = (need - 100 + 10) / CAN;
    cans = Math.ceil(req * Math.max(1.25, 2.4 - .08 * n)) + (n <= 6 ? 1 : 0);
  }
  const burn = need / D;
  const ev = [];
  const f0 = n <= 3 ? .45 : Math.min(.3, .6 * 100 / need), f1 = .93;
  // shield repair kits floating in the air: one in the first level, a few more later
  const shields = Math.min(5, 1 + Math.floor(n / 2));
  for (let i = 0; i < shields; i++) ev.push({ d: L * (.3 + .6 * (i + R() * .6) / shields), t: 'shield', x: 50 + R() * 260 });
  for (let i = 0; i < cans; i++) { const f = cans === 1 ? f0 : f0 + (f1 - f0) * i / (cans - 1); ev.push({ d: L * f + (R() - .5) * 60, t: 'can', x: 50 + R() * 260 }); }
  // enemy waves: copters from level 3, airships from level 5, double cannons from level 7
  const gap = Math.max(160, 340 - 18 * (e - 1));
  const kinds = [['line', 3], ['vee', 2], ['snake', 2], ['balloons', 2], ['turret', 1.6]];
  if (n >= 3) kinds.push(['gyro', 1.5 + e * .25]);
  if (n >= 5) kinds.push(['zeppelin', .4 + e * .08]);
  if (n >= 7) kinds.push(['turret', .8]);
  const tot = kinds.reduce((a, k) => a + k[1], 0);
  for (let d = 420; d < L - 260; d += gap * (.75 + R() * .5)) {
    let r = R() * tot, k = kinds[0][0]; for (const [kk, w] of kinds) { if ((r -= w) <= 0) { k = kk; break; } }
    ev.push({ d, t: k, x: 40 + R() * 280, side: R() < .5 ? -1 : 1, cnt: 3 + Math.floor(R() * (1 + Math.min(e, 4))) });
    if (R() < .55) ev.push({ d: d + gap * .5, t: R() < .5 ? 'gearRow' : 'gearArc', x: 50 + R() * 260, cnt: 4 + Math.floor(R() * 3) });
  }
  ev.sort((a, b) => a.d - b.d);
  // ornithopters start shooting in level 2, but only a few of them, more each level
  const fireChance = n === 1 ? 0 : Math.min(.45, .1 + .05 * (n - 2));
  return { n, e, R, speed, L, burn, ev, i: 0, shootLv: n >= 2, fireChance, turretRate: n <= 2 ? 3.4 : Math.max(1.6, 3.4 - (n - 2) * .12), seed: n * 101 };
}

// ---------- world ----------
let state = 'card', LV = null, P = null, dist = 0, scroll = 0, time = 0, gearsRun = 0;
let ents = [], pb = [], eb = [], items = [], fx = [], clouds = [], shake = 0, flashT = 0, endT = 0, crashT = 0, crashWhy = '', introT = 0, warned = {};
const BASE = () => H - 60;                       // screen y of world distance "dist"
const sy = wy => BASE() - (wy - dist);           // world y → screen y

// workshop upgrades bought on Birdy's computer (0–3 each)
const UP = (() => { const o = store.get('theend.shop', {}) || {}; const c = v => Math.max(0, Math.min(3, v | 0)); return { tank: c(o.tank), shield: c(o.shield), guns: c(o.guns) }; })();
const BURN = [1, .8, .65, .5][UP.tank];           // longer-lasting tank: the engine burns less
const SHIELD = [1, 1.3, 1.6, 2][UP.shield];        // better shield: more to lose
function newPlayer() {
  const k = KIDS ? 10 : 1;
  const ship = store.get('theend.ship', { s: 1, f: 1 }) || { s: 1, f: 1 }, sf = clamp(+ship.s || 0, 0, 1), ff = clamp(+ship.f || 0, 0, 1);
  return { x: 180, y: H - 120, vx: 0, shield: 100 * k * SHIELD * sf, max: 100 * k * SHIELD, fuel: 100 * k * ff, tank: 100 * k, inv: 0, bank: 0, prop: 0, propOn: false, cool: 0, hit: 0 };
}

// shield and fuel carry over from flight to flight
function saveShip() { if (P && P.max && P.tank) store.set('theend.ship', { s: +(P.shield / P.max).toFixed(3), f: +(P.fuel / P.tank).toFixed(3) }); }
const fuelCost = () => Math.ceil((1 - P.fuel / P.tank) * 6), shieldCost = () => Math.ceil((1 - P.shield / P.max) * 8);
// two buttons by the hangar at the start of a flight: usable while they are on screen
function buyFuel() { const c = fuelCost(); if (!c || bank < c) return; bank -= c; store.set('theend.gears', bank); P.fuel = P.tank; sfx('fuel'); saveShip(); }
function buyShield() { const c = shieldCost(); if (!c || bank < c) return; bank -= c; store.set('theend.gears', bank); P.shield = P.max; sfx('shield'); saveShip(); }
// pointerdown, not click: the buttons glide away with the ground, so act on the first touch
$('hFuelBtn').addEventListener('pointerdown', e => { e.preventDefault(); buyFuel(); });
$('hShieldBtn').addEventListener('pointerdown', e => { e.preventDefault(); buyShield(); });
function syncHangar() {
  const fb = $('hFuelBtn'), sb = $('hShieldBtn');
  const r = cv.getBoundingClientRect(), k = r.height / H;
  const y = H - 200 + dist; // drawn on the ground next to the runway, scrolls away with it
  const on = LV && P && (state === 'intro' || state === 'play') && y < H + 20;
  const fc = on ? fuelCost() : 0, sc = on ? shieldCost() : 0;
  fb.hidden = !fc; sb.hidden = !sc;
  if (fc) { const ft = `⛽ ${Math.round(P.fuel / P.tank * 100)}% · ` + (bank >= fc ? T.refuel(fc) : T.poor); if (fb.textContent !== ft) fb.textContent = ft; fb.disabled = bank < fc; fb.style.left = (r.left + 92 * k) + 'px'; fb.style.top = (r.top + y * k) + 'px'; }
  if (sc) { const st = `🛡 ${Math.round(P.shield / P.max * 100)}% · ` + (bank >= sc ? T.repair(sc) : T.poor); if (sb.textContent !== st) sb.textContent = st; sb.disabled = bank < sc; sb.style.left = (r.left + 268 * k) + 'px'; sb.style.top = (r.top + (y + 4) * k) + 'px'; }
}
function startLevel(n) {
  bank = store.get('theend.gears', bank);
  if (P && state !== 'card' && state !== 'over') saveShip();
  sel = n; store.set('theend.sel', n);
  $('over').hidden = true; $('done').hidden = true; $('pause').hidden = true; $('pauseBtn').hidden = false;
  LV = makeLevel(n); P = newPlayer(); dist = 0; scroll = 0; time = 0; gearsRun = 0; endT = 0; crashT = 0; warned = {};
  ents = []; pb = []; eb = []; items = []; fx = []; clouds = []; chunks.clear();
  for (let i = 0; i < 4; i++) clouds.push(newCloud(rand(-40, H)));
  state = 'intro'; introT = 0; usedMove = usedShoot = false;

  audio();
}
function skipIntro() { if (state === 'intro' && introT < 2.2) introT = 2.2; }

function fire() {
  if (state !== 'play' || !P || P.cool > 0) return;
  // better guns: 1 = faster, 2 = twin barrels, 3 = twin and heavier rounds
  P.cool = UP.guns >= 1 ? .065 : .085; usedShoot = true;
  const dmg = UP.guns >= 3 ? 2 : 1;
  if (UP.guns >= 2) { pb.push({ x: P.x - 7, y: P.y - 16, dmg }); pb.push({ x: P.x + 7, y: P.y - 16, dmg }); }
  else pb.push({ x: P.x, y: P.y - 18, dmg });
  sfx('shot');
  fx.push({ k: 'muzzle', x: P.x, y: P.y - 20, life: .06, max: .06 });
}

// ---------- spawning ----------
function spawn(e) {
  const top = -24;
  switch (e.t) {
    case 'shield': items.push({ k: 'shield', x: e.x, wy: dist + BASE() + 30, bob: Math.random() * 6 }); if (!warned.sh) { warned.sh = 1; setTimeout(() => state === 'play' && toast(T.shieldUp), 900); } break;
    case 'can': items.push({ k: 'can', x: e.x, wy: dist + BASE() + 30, bob: Math.random() * 6 }); if (!warned.can) { warned.can = 1; setTimeout(() => state === 'play' && toast(T.fuel), 900); } break;
    case 'gearRow': for (let i = 0; i < e.cnt; i++) items.push({ k: 'gear', x: clamp(e.x, 30, 330), wy: dist + BASE() + 30 + i * 22, rot: i }); if (!warned.gear) { warned.gear = 1; setTimeout(() => state === 'play' && toast(T.gear), 700); } break;
    case 'gearArc': for (let i = 0; i < e.cnt; i++) { const a = (i / (e.cnt - 1) - .5) * 2.4; items.push({ k: 'gear', x: clamp(e.x + Math.sin(a) * 50, 24, 336), wy: dist + BASE() + 30 + (1 - Math.cos(a)) * 30, rot: i }); } break;
    case 'line': { const n = Math.min(e.cnt, 5), sp = 52, x0 = clamp(e.x, 30 + (n - 1) * sp / 2, 330 - (n - 1) * sp / 2) - (n - 1) * sp / 2; for (let i = 0; i < n; i++) ents.push(fighter(x0 + i * sp, top, 0)); break; }
    case 'vee': { const n = 5, x0 = clamp(e.x, 90, 270); for (let i = 0; i < n; i++) { const o = i - 2; ents.push(fighter(x0 + o * 32, top - Math.abs(o) * 26, 0)); } break; }
    case 'snake': { const n = Math.min(e.cnt, 6), x0 = clamp(e.x, 90, 270); for (let i = 0; i < n; i++) { const f = fighter(x0, top - i * 34, 1); f.amp = 60; f.ph = -i * .5; ents.push(f); } break; }
    case 'gyro': { const n = Math.min(2 + (LV.n > 7 ? 1 : 0), e.cnt); for (let i = 0; i < n; i++) ents.push({ k: 'gyro', x: e.side < 0 ? -20 - i * 40 : W + 20 + i * 40, y: 70 + i * 36 + Math.random() * 40, vx: -e.side * 80, vy: 18, hp: 2, r: 10, rot: 0, fire: 1 + i * .5, gears: 2 }); break; }
    case 'turret': { const n = LV.n >= 7 && Math.random() < .5 ? 2 : 1; for (let i = 0; i < n; i++) ents.push({ k: 'turret', x: clamp(e.x + i * 90 * (e.x > 180 ? -1 : 1), 30, 330), wy: dist + BASE() + 30 + i * 30, hp: 3, r: 11, aim: Math.PI / 2, fire: LV.turretRate * (.5 + Math.random() * .5), gears: 3, ground: true }); break; }
    case 'balloons': { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) ents.push({ k: 'balloon', x: clamp(e.x + (i - n / 2) * 46 + rand(-10, 10), 24, 336), wy: dist + BASE() + 30 + rand(0, 70), hp: 2, r: 10, gears: 1, bob: Math.random() * 6, ground: true, air: true }); break; }
    case 'zeppelin': ents.push({ k: 'zep', x: clamp(e.x, 60, 300), y: -80, vy: 26, hp: 8 + Math.round(LV.e * 1.5), r: 14, ry: 36, fire: 2, gears: 8, rot: 0 }); break;
  }
}
function fighter(x, y, path) { return { k: 'fighter', x, y, x0: x, vy: 110 + Math.random() * 25 + LV.speed * .3, hp: 1, r: 10, path, amp: 0, ph: 0, t: 0, prop: Math.random() * 6, fire: Math.random() < LV.fireChance ? rand(.4, 1.6) : 99, gears: 1 }; }

// ---------- ground chunks: a steampunk factory town seen from above (pre-rendered) ----------
// Cobbled streets around city blocks with verdigris and rusty roofs, copper boilers and domes, gearworks,
// coal heaps, copper pipes along the streets, a canal with moored boats and a double-track railway.
const CH = 400, ST = 14, ROW = 100;
function riverX(wy, s) { return 180 + 125 * Math.sin(wy / 900 + s) + 18 * Math.sin(wy / 300 + s * 2); }
function roadX(wy, s) { return 180 + 150 * Math.sin(wy / 1100 + s * 3 + 2); }
function gearPath(g, x, y, r, n, rot) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * 6.283, q = i % 2 ? r * .82 : r, w = .5 / n * 3.1; g.lineTo(x + Math.cos(a - w) * q, y + Math.sin(a - w) * q); g.lineTo(x + Math.cos(a + w) * q, y + Math.sin(a + w) * q); }
  g.closePath();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function chunk(k) {
  let c = chunks.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = Math.round(360 * S * DPR); c.height = Math.round(CH * S * DPR);
  c.em = [];
  const g = c.getContext('2d'); g.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  const R = rng((LV.seed + 7) * 1000 + k * 31 + 5000), y0 = k * CH, s = LV.seed;
  const Y = wy => CH - (wy - y0), WY = y => y0 + CH - y;
  const canalAt = y => riverX(WY(y), s), railAt = y => roadX(WY(y), s);
  const free = (x, y, d) => Math.abs(x - canalAt(y)) > d * .5 + 18 && Math.abs(x - railAt(y)) > d * .5 + 14;   // canal and tracks are drawn on top, so lots may reach under them
  const steam = (x, y) => c.em.push({ x, wy: WY(y) });
  const pick = a => a[Math.floor(R() * a.length)];
  // areas kept clear: the home airfield and the landing field
  const reserved = (x0, x1, ya, yb) => {
    const wa = WY(yb), wb = WY(ya);
    if (wb > -160 && wa < 440 && x1 > 118 && x0 < 312) return true;
    if (LV && wb > LV.L + 120 && wa < LV.L + BASE() + 280 && x1 > 132 && x0 < 228) return true;
    return false;
  };

  // cobblestones
  g.fillStyle = '#625c53'; g.fillRect(0, 0, 360, CH);
  for (let y = 0, row = 0; y < CH; y += 3.2, row++) for (let x = row % 2 ? -1.8 : 0; x < 360; x += 3.6) {
    const v = R(); g.fillStyle = v < .33 ? '#6b655b' : v < .66 ? '#6f685e' : v < .9 ? '#665f56' : '#77705f'; g.fillRect(x + .3, y + .3, 3, 2.6);
  }
  // grime, soot and puddles
  const smudge = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 16; i++) smudge(R() * 360, R() * CH, 8 + R() * 22, R() < .7 ? 'rgba(25,20,15,.22)' : 'rgba(60,70,60,.25)');

  // ---- building lots ----
  const shade = (x, y, w, h, r = 2) => { g.fillStyle = 'rgba(18,15,12,.38)'; rrect(g, x + 3, y + 3, w, h, r); g.fill(); };
  // things on the roofs: weather stains, vent boxes, round vents, little tanks, pipes
  function roofDetail(x, y, w, h, green) {
    if (w < 12 || h < 12) return;
    for (let i = 0; i < 2; i++) smudge(x + R() * w, y + R() * h, 4 + R() * 9, green ? 'rgba(150,185,165,.35)' : 'rgba(60,30,18,.35)');
    const n = Math.min(5, 1 + Math.floor(w * h / 500));
    for (let i = 0; i < n; i++) {
      const t = R(), px = x + 3 + R() * (w - 10), py = y + 3 + R() * (h - 10);
      if (t < .35) { // vent box with a grille
        const bw = 4 + R() * 3, bh = 4 + R() * 3;
        g.fillStyle = 'rgba(18,15,12,.4)'; g.fillRect(px + 1.5, py + 1.5, bw, bh);
        g.fillStyle = '#56524b'; g.fillRect(px, py, bw, bh); g.strokeStyle = '#2a2724'; g.lineWidth = .7; g.strokeRect(px, py, bw, bh);
        g.beginPath(); for (let q = px + 1.5; q < px + bw; q += 1.5) { g.moveTo(q, py + 1); g.lineTo(q, py + bh - 1); } g.stroke();
      } else if (t < .6) { // round vent
        g.fillStyle = 'rgba(18,15,12,.4)'; g.beginPath(); g.arc(px + 1.5, py + 1.5, 2.6, 0, 7); g.fill();
        g.fillStyle = '#77736b'; g.beginPath(); g.arc(px, py, 2.6, 0, 7); g.fill(); g.fillStyle = '#2f2c28'; g.beginPath(); g.arc(px, py, 1.4, 0, 7); g.fill();
      } else if (t < .8) { // small copper tank
        const r = 2.5 + R() * 2;
        g.fillStyle = 'rgba(18,15,12,.4)'; g.beginPath(); g.arc(px + 2, py + 2, r, 0, 7); g.fill();
        const gr = g.createRadialGradient(px - r * .4, py - r * .4, .3, px, py, r); gr.addColorStop(0, '#c8955e'); gr.addColorStop(1, '#5a3620');
        g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = .7; g.stroke();
      } else { // pipe run with an elbow
        const ex = x + (R() < .5 ? 1 : w - 1), ey = py;
        g.strokeStyle = '#8a5a36'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ex, ey); g.lineTo(px, ey); g.lineTo(px, py + 6); g.stroke();
        g.strokeStyle = '#c08a5a'; g.lineWidth = .5; g.stroke();
      }
    }
  }
  function roofVerdigris(x, y, w, h) {
    shade(x, y, w, h);
    g.fillStyle = '#5b7a70'; rrect(g, x, y, w, h, 2); g.fill();
    const vert = w < h; g.strokeStyle = 'rgba(38,58,52,.6)'; g.lineWidth = 1; g.beginPath();
    if (vert) for (let q = y + 4; q < y + h; q += 5) { g.moveTo(x + 1, q); g.lineTo(x + w - 1, q); } else for (let q = x + 4; q < x + w; q += 5) { g.moveTo(q, y + 1); g.lineTo(q, y + h - 1); }
    g.stroke();
    g.fillStyle = 'rgba(160,190,178,.45)'; if (vert) g.fillRect(x + w / 2 - 1, y + 2, 2, h - 4); else g.fillRect(x + 2, y + h / 2 - 1, w - 4, 2);
    if (R() < .6) { g.fillStyle = 'rgba(190,210,200,.35)'; for (let i = 0; i < 3; i++) { if (vert) g.fillRect(x + 3, y + 6 + i * (h - 12) / 3, w - 6, 3); else g.fillRect(x + 6 + i * (w - 12) / 3, y + 3, 3, h - 6); } }
    g.strokeStyle = '#2c3632'; g.lineWidth = 1.2; rrect(g, x, y, w, h, 2); g.stroke();
    roofDetail(x, y, w, h, true);
  }
  function roofRust(x, y, w, h) {
    shade(x, y, w, h);
    g.fillStyle = pick(['#7a4a36', '#6e4636', '#835241']); rrect(g, x, y, w, h, 1.5); g.fill();
    g.strokeStyle = 'rgba(50,26,18,.5)'; g.lineWidth = .8; g.beginPath(); for (let q = y + 3; q < y + h; q += 3) { g.moveTo(x + 1, q); g.lineTo(x + w - 1, q); } g.stroke();
    g.fillStyle = 'rgba(255,220,190,.12)'; g.fillRect(x, y, w, h / 2);
    g.strokeStyle = '#9a6048'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 2, y + h / 2); g.lineTo(x + w - 2, y + h / 2); g.stroke();
    g.strokeStyle = '#2e1b13'; g.lineWidth = 1; rrect(g, x, y, w, h, 1.5); g.stroke();
    roofDetail(x, y, w, h, false);
    if (R() < .5) { const cx = x + 3 + R() * (w - 8), cy = y + 2 + R() * (h - 7); g.fillStyle = '#3a2a20'; g.fillRect(cx, cy, 4, 4); if (R() < .6) steam(cx + 2, cy + 2); }
  }
  function boiler(x, y, w, h) {
    const horiz = w >= h, n = horiz ? Math.max(1, Math.floor(h / 15)) : Math.max(1, Math.floor(w / 15));
    for (let i = 0; i < n; i++) {
      const bx = horiz ? x + 2 : x + 2 + i * (w - 4) / n, by = horiz ? y + 2 + i * (h - 4) / n : y + 2, bw = horiz ? w - 4 : (w - 4) / n - 3, bh = horiz ? (h - 4) / n - 3 : h - 4;
      shade(bx, by, bw, bh, Math.min(bw, bh) / 2);
      const gr = horiz ? g.createLinearGradient(0, by, 0, by + bh) : g.createLinearGradient(bx, 0, bx + bw, 0);
      gr.addColorStop(0, '#b98552'); gr.addColorStop(.4, '#8e5c34'); gr.addColorStop(1, '#4a2e1a');
      g.fillStyle = gr; rrect(g, bx, by, bw, bh, Math.min(bw, bh) / 2); g.fill();
      g.strokeStyle = 'rgba(40,24,12,.7)'; g.lineWidth = 1.2; g.beginPath();
      if (horiz) for (let q = bx + 8; q < bx + bw - 4; q += 9) { g.moveTo(q, by + 1); g.lineTo(q, by + bh - 1); } else for (let q = by + 8; q < by + bh - 4; q += 9) { g.moveTo(bx + 1, q); g.lineTo(bx + bw - 1, q); }
      g.stroke(); g.strokeStyle = '#2b1a0f'; g.lineWidth = 1; rrect(g, bx, by, bw, bh, Math.min(bw, bh) / 2); g.stroke();
    }
    const cx = x + w - 7, cy = y + 4; g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(cx, cy, 3, 0, 7); g.fill(); steam(cx, cy);
  }
  function dome(x, y, w, h) {
    const r = Math.min(w, h) / 2 - 3, cx = x + w / 2, cy = y + h / 2;
    g.fillStyle = 'rgba(18,15,12,.38)'; g.beginPath(); g.arc(cx + 4, cy + 4, r, 0, 7); g.fill();
    const gr = g.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r); gr.addColorStop(0, '#c8955e'); gr.addColorStop(.6, '#8a5a34'); gr.addColorStop(1, '#4a2e1a');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,24,12,.55)'; g.lineWidth = 1; g.beginPath(); for (let a = 0; a < 6.28; a += .785) { g.moveTo(cx + Math.cos(a) * r * .25, cy + Math.sin(a) * r * .25); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke();
    g.beginPath(); g.arc(cx, cy, r * .6, 0, 7); g.stroke();
    g.strokeStyle = '#2b1a0f'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.fillStyle = '#5b7a70'; g.beginPath(); g.arc(cx, cy, r * .22, 0, 7); g.fill(); g.strokeStyle = '#2c3632'; g.stroke();
  }
  function gearworks(x, y, w, h) {
    g.fillStyle = '#4e4840'; rrect(g, x + 1, y + 1, w - 2, h - 2, 3); g.fill();
    const n = 2 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.max(9, Math.min(w, h) * (.22 + R() * .14)), gx = x + r + 2 + R() * Math.max(1, w - 2 * r - 4), gy = y + r + 2 + R() * Math.max(1, h - 2 * r - 4);
      g.fillStyle = 'rgba(18,15,12,.4)'; gearPath(g, gx + 2.5, gy + 2.5, r, Math.max(8, Math.round(r * 1.2)), 0); g.fill();
      // steel grey, so they don't look like the bronze gears you collect
      g.fillStyle = R() < .5 ? '#77736b' : '#6a665f'; gearPath(g, gx, gy, r, Math.max(8, Math.round(r * 1.2)), R()); g.fill(); g.strokeStyle = '#2a2825'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#4e4840'; g.beginPath(); g.arc(gx, gy, r * .62, 0, 7); g.fill();
      g.strokeStyle = '#6a665f'; g.lineWidth = Math.max(1.5, r * .14); g.beginPath(); for (let a = R(); a < 6.28 + R(); a += 1.047) { g.moveTo(gx, gy); g.lineTo(gx + Math.cos(a) * r * .66, gy + Math.sin(a) * r * .66); } g.stroke();
      g.fillStyle = '#8f8a80'; g.beginPath(); g.arc(gx, gy, Math.max(1.5, r * .18), 0, 7); g.fill();
    }
  }
  function coal(x, y, w, h) {
    g.fillStyle = '#4f4a43'; rrect(g, x + 1, y + 1, w - 2, h - 2, 3); g.fill();
    for (let i = 0; i < 3; i++) {
      const cx = x + 6 + R() * (w - 12), cy = y + 6 + R() * (h - 12), r = 5 + R() * Math.min(w, h) * .25;
      g.fillStyle = '#26231f'; g.beginPath(); for (let a = 0; a < 6.28; a += .5) { const q = r * (.75 + R() * .3); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); g.fill();
      g.fillStyle = 'rgba(150,145,135,.3)'; for (let j = 0; j < 14; j++) g.fillRect(cx + (R() - .5) * r * 1.4, cy + (R() - .5) * r * 1.4, 1, 1);
    }
    g.fillStyle = '#6a5240'; g.fillRect(x + w - 10, y + h - 9, 7, 5); g.fillStyle = '#26231f'; g.fillRect(x + w - 9, y + h - 8.5, 5, 2.5);
  }
  function houses(x, y, w, h) {
    const n = Math.max(1, Math.floor(w / 14));
    for (let i = 0; i < n; i++) { const hx = x + i * w / n, hw = w / n - 1.5; (R() < .7 ? roofRust : roofVerdigris)(hx, y + R() * 3, hw, h - 3 - R() * 3); }
  }
  const lots = [[roofVerdigris, 3], [roofRust, 3], [boiler, 2], [dome, 1.4], [gearworks, 1.4], [coal, 1], [houses, 2]];
  const lotTot = lots.reduce((a, l) => a + l[1], 0);
  const pickLot = () => { let r = R() * lotTot; for (const [f, wt] of lots) if ((r -= wt) <= 0) return f; return roofRust; };

  // ---- city blocks: rows between the cross streets, random widths ----
  const blocks = [];
  for (let r = 0; r < CH / ROW; r++) {
    const by = r * ROW + ST / 2, bh = ROW - ST;
    for (let x = ST / 2 - R() * 50; x < 360;) {
      const w = 64 + R() * 70; blocks.push({ x, y: by, w, h: bh }); x += w + ST;
    }
  }
  for (const b of blocks) {
    if (reserved(b.x, b.x + b.w, b.y, b.y + b.h)) continue;
    // curb and yard
    g.fillStyle = '#857d70'; rrect(g, b.x, b.y, b.w, b.h, 6); g.fill();
    g.strokeStyle = 'rgba(50,45,38,.55)'; g.lineWidth = 2; g.setLineDash([3, 1.2]); rrect(g, b.x + 1, b.y + 1, b.w - 2, b.h - 2, 5); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#5d574e'; rrect(g, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 5); g.fill();
    g.strokeStyle = 'rgba(20,17,14,.35)'; g.lineWidth = 2; rrect(g, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 4); g.stroke();
    for (let i = 0; i < 3; i++) smudge(b.x + R() * b.w, b.y + R() * b.h, 6 + R() * 10, 'rgba(20,16,12,.25)');
    // a giant gear machine fills a whole block now and then
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (R() < .045 && free(cx, cy, b.w / 2)) {
      const r = Math.min(b.w, b.h) / 2 - 5;
      g.fillStyle = 'rgba(18,15,12,.4)'; gearPath(g, cx + 4, cy + 4, r, 26, 0); g.fill();
      g.fillStyle = '#8a6a3e'; gearPath(g, cx, cy, r, 26, R()); g.fill(); g.strokeStyle = '#2f2213'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = '#5d574e'; g.beginPath(); g.arc(cx, cy, r * .78, 0, 7); g.fill();
      g.strokeStyle = '#9a7a48'; g.lineWidth = 4; g.beginPath(); for (let a = R(); a < 6.28 + R(); a += 1.047) { g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .8); } g.stroke();
      g.strokeStyle = '#2f2213'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r * .78, 0, 7); g.stroke();
      g.fillStyle = '#6a5240'; g.beginPath(); g.arc(cx, cy, r * .24, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#6a665f'; gearPath(g, cx + r * .9, cy - r * .7, r * .3, 10, R()); g.fill(); g.stroke();
      continue;
    }
    // little carts and crates in the yards
    for (let i = 0; i < 5; i++) {
      const x = b.x + 5 + R() * (b.w - 10), y = b.y + 5 + R() * (b.h - 10); if (!free(x, y, 3)) continue;
      const t = R();
      if (t < .4) { for (let j = 0; j < 2 + R() * 3; j++) { const cx = x + (j % 2) * 4.2, cy = y + Math.floor(j / 2) * 4.2; g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(cx + 1, cy + 1, 4, 4); g.fillStyle = '#7a6048'; g.fillRect(cx, cy, 4, 4); g.strokeStyle = '#3a2a1c'; g.lineWidth = .6; g.strokeRect(cx, cy, 4, 4); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 4, cy + 4); g.stroke(); } }
      else if (t < .75) { for (let j = 0; j < 2 + R() * 3; j++) { const cx = x + j * 3.8, cy = y + (j % 2) * 2; g.fillStyle = 'rgba(18,15,12,.35)'; g.beginPath(); g.arc(cx + 1, cy + 1, 1.8, 0, 7); g.fill(); g.fillStyle = '#6a4a32'; g.beginPath(); g.arc(cx, cy, 1.8, 0, 7); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = .6; g.stroke(); g.beginPath(); g.arc(cx, cy, 1, 0, 7); g.stroke(); } }
      else { g.fillStyle = R() < .5 ? '#6a5240' : '#4a4038'; g.fillRect(x, y, 5, 3); g.fillStyle = '#26231f'; g.fillRect(x + .5, y - .6, 1.4, .8); g.fillRect(x + 3, y - .6, 1.4, .8); g.fillRect(x + .5, y + 2.8, 1.4, .8); g.fillRect(x + 3, y + 2.8, 1.4, .8); }
    }
    // split the block into 1–3 lots
    const n = b.w > 110 ? 3 : b.w > 80 ? 2 : 1; let lx = b.x + 5;
    for (let i = 0; i < n; i++) {
      const lw = i === n - 1 ? b.x + b.w - 5 - lx : (b.w - 10) / n * (.7 + R() * .6);
      const split = R() < .4; // two lots stacked
      const parts = split ? [[lx, b.y + 5, lw - 4, (b.h - 14) / 2], [lx, b.y + 9 + (b.h - 14) / 2, lw - 4, (b.h - 14) / 2]] : [[lx, b.y + 5, lw - 4, b.h - 10]];
      for (const [px, py, pw, ph] of parts) if (pw > 8 && free(px + pw / 2, py + ph / 2, pw / 2)) pickLot()(px, py, pw, ph);
      lx += lw;
    }
  }

  // copper pipes bridging the side streets between neighbouring blocks, and running along them
  for (let i = 0; i + 1 < blocks.length; i++) {
    const a = blocks[i], b = blocks[i + 1]; if (a.y !== b.y) continue;
    const gx0 = a.x + a.w, gx1 = b.x, mid = (gx0 + gx1) / 2;
    if (reserved(gx0 - 6, gx1 + 6, a.y, a.y + a.h)) continue;
    if (R() < .4) { const y = a.y + 10 + R() * (a.h - 20); if (free(mid, y, 4)) { g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(gx0 - 6, y + 2, gx1 - gx0 + 12, 3); g.fillStyle = '#8a5a36'; g.fillRect(gx0 - 6, y - 1.5, gx1 - gx0 + 12, 3); g.fillStyle = '#c08a5a'; g.fillRect(gx0 - 6, y - 1.5, gx1 - gx0 + 12, .9); g.fillStyle = '#6a4026'; g.fillRect(gx0 - 1, y - 2.5, 2, 5); g.fillRect(gx1 - 1, y - 2.5, 2, 5); } }
    if (R() < .25 && free(mid, a.y + a.h / 2, 3)) { const x = mid + (R() < .5 ? -3 : 3); g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(x + 1.5, a.y, 3, a.h); g.fillStyle = '#7a5236'; g.fillRect(x - 1.5, a.y, 3, a.h); g.fillStyle = '#b07e52'; g.fillRect(x - 1.5, a.y, .9, a.h); for (let q = a.y + 6; q < a.y + a.h; q += 16) { g.fillStyle = '#5a3a22'; g.fillRect(x - 2.5, q, 5, 2); } }
  }
  // gas lamps along the cross streets
  for (let r = 0; r <= CH / ROW; r++) for (let x = 10 + R() * 30; x < 360; x += 40 + R() * 20) {
    const y = r * ROW + (R() < .5 ? -5 : 5); if (Math.abs(x - canalAt(y)) < 26 || Math.abs(x - railAt(y)) < 20 || reserved(x - 2, x + 2, y - 2, y + 2)) continue;
    smudge(x, y, 7, 'rgba(255,214,140,.22)'); g.fillStyle = '#2a2622'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); g.fillStyle = '#f3d9a0'; g.beginPath(); g.arc(x, y, .7, 0, 7); g.fill();
  }
  // steam carriages and hand carts on the streets
  for (let i = 0; i < 6; i++) {
    const r = Math.floor(R() * (CH / ROW + 1)), y = r * ROW + (R() < .5 ? -2.5 : 2.5), x = 10 + R() * 340;
    if (Math.abs(x - canalAt(y)) < 30 || Math.abs(x - railAt(y)) < 24 || reserved(x - 6, x + 6, y - 4, y + 4)) continue;
    g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(x - 3.5, y - 1, 9, 5);
    g.fillStyle = pick(['#3d3a36', '#5b4636', '#4f5e58']); rrect(g, x - 4.5, y - 2.5, 9, 5, 1.5); g.fill(); g.strokeStyle = '#1e1b18'; g.lineWidth = .6; g.stroke();
    g.fillStyle = '#9a7a48'; g.beginPath(); g.arc(x + 2.5, y, 1.1, 0, 7); g.fill();
    if (R() < .4) steam(x + 2.5, y);
  }
  // copper pipes along some cross streets
  for (let r = 0; r <= CH / ROW; r++) {
    if (R() > .45) continue;
    const y = r * ROW + (R() < .5 ? -3 : 3), x0 = R() * 120, x1 = 240 + R() * 130;
    g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(x0, y + 2, x1 - x0, 4);
    g.fillStyle = '#8a5a36'; g.fillRect(x0, y - 2, x1 - x0, 4); g.fillStyle = '#c08a5a'; g.fillRect(x0, y - 2, x1 - x0, 1.2);
    for (let x = x0 + 8; x < x1; x += 22 + R() * 14) { g.fillStyle = '#6a4026'; g.fillRect(x, y - 3, 2.5, 6); }
    if (R() < .5) { const x = x0 + R() * (x1 - x0); g.strokeStyle = '#7a1d12'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.moveTo(x - 3.5, y); g.lineTo(x + 3.5, y); g.stroke(); }
  }
  // people hurrying along the streets
  for (let i = 0; i < 130; i++) {
    const r = Math.floor(R() * (CH / ROW + 1)), y = r * ROW + (R() - .5) * 11, x = R() * 360;
    if (reserved(x, x, y, y)) continue;
    if (Math.abs(x - canalAt(y)) < 24 || Math.abs(x - railAt(y)) < 18) continue;
    g.fillStyle = pick(['#2b2620', '#3e3428', '#4a3f34', '#6a5a48']); g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill();
  }

  // ---- canal: stone walls, olive water, moored boats, bridges at the cross streets ----
  const canal = (w, col) => { g.beginPath(); for (let y = -10; y <= CH + 10; y += 8) { const x = canalAt(y); y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  canal(42, '#7c7468'); canal(36, '#4a443c'); canal(32, '#3d4334'); canal(26, '#454b3b'); canal(14, '#4c5342');
  for (let y = 3; y < CH; y += 7) { const x = canalAt(y); g.fillStyle = 'rgba(40,36,30,.5)'; g.fillRect(x - 20.5, y, 1.5, 3.5); g.fillRect(x + 19, y + 3, 1.5, 3.5); }   // wall stones
  for (let y = 6 + R() * 10; y < CH; y += 14 + R() * 6) { for (const sd of [-1, 1]) { const x = canalAt(y) + sd * 21; g.fillStyle = '#2a2622'; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } }      // mooring posts
  for (let i = 0; i < 6; i++) { const y = R() * CH, x = canalAt(y) + (R() - .5) * 20; g.fillStyle = R() < .5 ? 'rgba(110,100,80,.5)' : 'rgba(30,28,24,.45)'; g.fillRect(x, y, 1.5 + R() * 2, 1 + R()); }
  g.strokeStyle = 'rgba(200,205,180,.16)'; g.lineWidth = 1;
  for (let y = 4; y < CH; y += 11) { const wy = WY(y), x = canalAt(y) + Math.sin(wy * .7) * 7; g.beginPath(); g.moveTo(x - 3, y); g.quadraticCurveTo(x, y - 2, x + 3, y); g.stroke(); }
  for (let y = 20 + R() * 40; y < CH - 10; y += 45 + R() * 60) {
    const sd = R() < .5 ? -1 : 1, x = canalAt(y) + sd * 9, a = Math.atan2(canalAt(y + 1) - canalAt(y - 1), 2);
    g.save(); g.translate(x, y); g.rotate(-a);
    g.fillStyle = 'rgba(18,15,12,.35)'; g.beginPath(); g.ellipse(1.5, 1.5, 4, 12, 0, 0, 7); g.fill();
    g.fillStyle = '#6a4a32'; g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(4.5, -6, 4, 10); g.lineTo(-4, 10); g.quadraticCurveTo(-4.5, -6, 0, -13); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#8a6a4a'; g.fillRect(-2.5, -4, 5, 8); g.fillStyle = '#3a2a20'; g.fillRect(-1, 5, 2, 2);
    g.restore();
  }
  for (let r = 0; r <= CH / ROW; r++) {
    const y = r * ROW, x = canalAt(y);
    g.fillStyle = 'rgba(18,15,12,.4)'; g.fillRect(x - 23, y - 4, 48, 13);
    g.fillStyle = '#7c7468'; g.fillRect(x - 24, y - 7, 48, 14);
    g.fillStyle = 'rgba(30,26,22,.25)'; for (let i = 0; i < 20; i++) g.fillRect(x - 22 + R() * 44, y - 6 + R() * 12, 2, 1.5);
    g.fillStyle = '#4a443c'; g.fillRect(x - 24, y - 7, 48, 1.6); g.fillRect(x - 24, y + 5.4, 48, 1.6);
  }

  // ---- double-track railway on a gravel bed, the odd train with steam ----
  const line = (off, w, col, dash) => { g.beginPath(); for (let y = -10; y <= CH + 10; y += 8) { const x = railAt(y) + off; y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  line(0, 30, '#5a5249'); line(0, 30, 'rgba(30,26,22,.25)', [1, 3]);
  for (const o of [-7, 7]) { line(o, 10, '#5e4a3a', [2, 2.6]); line(o - 3, 1.3, '#2e2c29'); line(o + 3, 1.3, '#2e2c29'); }
  for (let y = 30 + R() * 60; y < CH; y += 90 + R() * 80) { const x = railAt(y) + (R() < .5 ? -16 : 16); g.fillStyle = '#2a2622'; g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = '#3a3530'; g.fillRect(x - 2.5, y - 4, 5, 3); smudge(x, y - 2.5, 4, 'rgba(255,200,120,.35)'); g.fillStyle = '#e8c070'; g.beginPath(); g.arc(x, y - 2.5, .8, 0, 7); g.fill(); }
  if (R() < .3) { // station: platform and a long verdigris canopy beside the tracks
    const y = 50 + R() * (CH - 160), len = 80, sd = R() < .5 ? -1 : 1, x = railAt(y + len / 2) + sd * 25, a = Math.atan2(railAt(y + len) - railAt(y), len);
    if (Math.abs(x - canalAt(y + len / 2)) > 60) {
      g.save(); g.translate(x, y + len / 2); g.rotate(-a);
      g.fillStyle = '#8a8275'; g.fillRect(-9, -len / 2, 18, len); g.fillStyle = 'rgba(40,36,30,.4)'; g.fillRect(-9 * sd - (sd > 0 ? 1.5 : 0), -len / 2, 1.5, len);
      roofVerdigris(-7, -len / 2 + 8, 14, len - 16);
      g.restore();
    }
  }
  if (R() < .45) {
    const o = R() < .5 ? -7 : 7, y = 40 + R() * (CH - 150);
    for (let i = 0; i < 5; i++) {
      const yy = y + i * 20, xx = railAt(yy) + o;
      g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(xx - 3, yy - 6, 10, 18);
      g.fillStyle = i ? pick(['#6a4a36', '#5b5752', '#4f5e58']) : '#33302c'; rrect(g, xx - 5, yy - 8, 10, 17, 2); g.fill(); g.strokeStyle = '#1e1b18'; g.lineWidth = 1; g.stroke();
      if (!i) { g.fillStyle = '#8a5a36'; g.beginPath(); g.arc(xx, yy - 4, 3.6, 0, 7); g.fill(); g.fillStyle = '#1e1b18'; g.beginPath(); g.arc(xx, yy - 4, 1.6, 0, 7); g.fill(); steam(xx, yy - 4); }
      else if (i > 2) { g.fillStyle = '#26231f'; g.beginPath(); g.ellipse(xx, yy, 3.5, 6, 0, 0, 7); g.fill(); }
    }
  }

  // ---- home airfield at the start: runway on a cobbled square, hangar with a verdigris roof ----
  if (k === 0 || k === -1) {
    const ry0 = Y(-140), ry1 = Y(420);
    g.fillStyle = '#625c53'; g.fillRect(136, ry1, 88, ry0 - ry1);
    g.fillStyle = '#6d6a64'; g.fillRect(150, ry1, 60, ry0 - ry1);
    g.fillStyle = '#5f5c57'; g.fillRect(146, ry1, 4, ry0 - ry1); g.fillRect(210, ry1, 4, ry0 - ry1);
    g.fillStyle = '#cfcac0'; for (let y = ry1 + 8; y < ry0; y += 26) g.fillRect(178.5, y, 3, 14);
    const hy = Y(70);
    roofVerdigris(240, hy - 26, 60, 50);
    g.fillStyle = '#3a3a36'; g.fillRect(232, hy - 10, 8, 22);
    g.fillStyle = '#9a7a48'; gearPath(g, 270, hy - 1, 9, 10, .2); g.fill(); g.strokeStyle = '#2c221a'; g.lineWidth = 1; g.stroke();
    steam(292, hy - 20);
    g.strokeStyle = '#2b2925'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(120, Y(160)); g.lineTo(108, Y(156)); g.stroke();
    g.fillStyle = '#b9b3a6'; g.beginPath(); g.moveTo(120, Y(160) - 3); g.lineTo(134, Y(166) - 1); g.lineTo(134, Y(166) + 3); g.lineTo(120, Y(160) + 3); g.fill();
  }
  // ---- the landing field at the end ----
  if (LV && y0 <= LV.L + BASE() + 200 && y0 + CH >= LV.L + 120) {
    const ry0 = Y(LV.L + 140), ry1 = Y(LV.L + BASE() + 260);
    g.fillStyle = '#625c53'; g.fillRect(140, ry1, 80, ry0 - ry1);
    g.fillStyle = '#6d6a64'; g.fillRect(150, ry1, 60, ry0 - ry1);
    g.fillStyle = '#cfcac0'; for (let y = ry1 + 8; y < ry0; y += 26) g.fillRect(178.5, y, 3, 14);
    g.fillStyle = '#d8d2c6'; for (let i = 0; i < 6; i++) g.fillRect(154 + i * 9, ry0 - 10, 6, 8);
  }
  chunks.set(k, c);
  if (chunks.size > 8) { for (const kk of chunks.keys()) { if (Math.abs(kk - k) > 3) chunks.delete(kk); } }
  return c;
}

function newCloud(y) { return { x: rand(-40, 400), y, w: rand(50, 110), h: rand(26, 50), sp: rand(1.4, 1.9), seed: Math.random() * 100 }; }

// ---------- drawing: Birdy's biplane (top view, nose up) ----------
function drawPlane(x, y, o = {}) {
  const sc = o.sc || 1, bank = o.bank || 0, ang = o.ang || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc * (1 - Math.abs(bank) * .16), sc);
  const out = C.yellowS; ctx.lineWidth = 1; ctx.strokeStyle = out; ctx.lineJoin = 'round';
  // lower wing peeking out behind the upper one (staggered) – that's what makes it a double-decker
  ctx.fillStyle = C.yellowD; rr(-17, 1, 34, 7, 2.5); ctx.fill(); ctx.stroke();
  // struts between the wings
  ctx.fillStyle = '#3d2f12'; ctx.fillRect(-14, -1, 2, 4); ctx.fillRect(12, -1, 2, 4);
  // fuselage
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.moveTo(-4.5, -12); ctx.quadraticCurveTo(-5, 4, -2, 17); ctx.lineTo(2, 17); ctx.quadraticCurveTo(5, 4, 4.5, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  // tail plane and fin
  ctx.fillStyle = C.yellow; rr(-8, 12.5, 16, 4.5, 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#3d2f12'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 19); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = out;
  // upper wing with ribs and rivets
  ctx.fillStyle = C.yellowL; rr(-20, -7, 40, 8, 3); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,68,20,.45)'; ctx.beginPath(); for (const rx of [-15, -10, -5, 5, 10, 15]) { ctx.moveTo(rx, -6); ctx.lineTo(rx, 0); } ctx.stroke(); ctx.strokeStyle = out;
  ctx.fillStyle = C.yellowD; ctx.fillRect(-19, -2, 38, 1.4);
  // engine cowling: brass ring with exhaust pipes
  ctx.fillStyle = '#7a6640'; ctx.beginPath(); ctx.arc(0, -12.5, 4.6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3a3226'; ctx.beginPath(); ctx.arc(0, -12.5, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a4238'; ctx.fillRect(-6.5, -9, 2, 6); ctx.fillRect(4.5, -9, 2, 6);
  // propeller
  if (o.propOn) { ctx.fillStyle = 'rgba(235,230,215,.38)'; ctx.beginPath(); ctx.ellipse(0, -17, 10, 1.8, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,32,20,.55)'; ctx.lineWidth = 1.4; const a = o.prop || 0; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 10, -17); ctx.lineTo(Math.cos(a) * 10, -17); ctx.stroke(); }
  else { ctx.strokeStyle = '#2c2418'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, -17.5); ctx.lineTo(8, -16.5); ctx.stroke(); }
  // cockpit and Birdy
  ctx.lineWidth = 1; ctx.strokeStyle = out;
  ctx.fillStyle = '#2a2118'; ctx.beginPath(); ctx.ellipse(0, 5, 3.8, 4.4, 0, 0, 7); ctx.fill();
  if (o.pilot !== false) drawPilot(0, 5, 1, o.scarf || 0);
  // hit flash
  if (o.flash) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${o.flash})`; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}
// Birdy from above: brown head, two ear tufts, leather helmet, brass goggles, the red scarf flapping behind
function drawPilot(x, y, sc, wave) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.strokeStyle = '#a64121'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(.8, 2); ctx.quadraticCurveTo(2.5 + Math.sin(wave) * 1.2, 5, 1.5 + Math.sin(wave * 1.3) * 1.8, 8.5); ctx.stroke();
  ctx.fillStyle = '#8c633e'; ctx.strokeStyle = '#24170e'; ctx.lineWidth = .8;
  ctx.beginPath(); ctx.moveTo(-2.6, -1); ctx.lineTo(-4, -4.2); ctx.lineTo(-1.2, -2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2.6, -1); ctx.lineTo(4, -4.2); ctx.lineTo(1.2, -2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5b3b22'; ctx.beginPath(); ctx.arc(0, .4, 2.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9a050'; ctx.beginPath(); ctx.arc(-1.15, -1.3, 1, 0, 7); ctx.arc(1.15, -1.3, 1, 0, 7); ctx.fill();
  ctx.restore();
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function shadow(x, y, rx, ry, a = .22) { ctx.fillStyle = `rgba(15,13,10,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }

// ---------- drawing: enemies – clockwork and steam contraptions, all grey and brown ----------
// ornithopter: a clockwork dragonfly with flapping canvas wings and one glass eye
function drawFighter(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.PI + (e.bank || 0) * .3);
  const f = Math.sin(time * 28 + e.prop), fl = e.flash > 0;
  ctx.lineJoin = 'round';
  for (const [wy, len, ph] of [[-3, 15, f], [3, 12, -f]]) for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(0, wy); ctx.scale(sd, 1); ctx.rotate(ph * .35 - .08);
    ctx.fillStyle = fl ? 'rgba(255,255,255,.9)' : 'rgba(205,200,188,.62)'; ctx.strokeStyle = '#2f2b26'; ctx.lineWidth = .9;
    ctx.beginPath(); ctx.moveTo(2, -1.5); ctx.quadraticCurveTo(len * .6, -4.5, len, -1); ctx.quadraticCurveTo(len * .6, 3, 2, 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(len - 1, -1); ctx.moveTo(len * .45, -2.6); ctx.lineTo(len * .5, 1.6); ctx.stroke();
    ctx.restore();
  }
  // segmented brass-grey body, coiled spring tail
  ctx.strokeStyle = '#26231f'; ctx.lineWidth = 1;
  ctx.fillStyle = fl ? '#fff' : '#5a5650'; ctx.beginPath(); ctx.ellipse(0, 0, 4, 7, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#7d6a4c'; for (const y of [-3, 0, 3]) ctx.fillRect(-4, y - .6, 8, 1.2);
  ctx.strokeStyle = '#3a3530'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-2.2, 7 + i * 2.2); ctx.lineTo(2.2, 8 + i * 2.2); } ctx.stroke();
  ctx.fillStyle = '#7d6232'; ctx.beginPath(); ctx.arc(0, -8.5, 3.6, 0, 7); ctx.fill(); ctx.strokeStyle = '#26231f'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#c8d4d2'; ctx.beginPath(); ctx.arc(0, -9, 2, 0, 7); ctx.fill();
  ctx.restore();
}
// steam copter: a little round boiler under a rotor, puffing as it goes
function drawGyro(e) {
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.strokeStyle = '#26241f'; ctx.lineWidth = 1;
  const gr = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7); gr.addColorStop(0, e.flash > 0 ? '#fff' : '#8b7357'); gr.addColorStop(1, e.flash > 0 ? '#fff' : '#4d3e30');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#7d6232'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, 7); ctx.stroke();
  ctx.fillStyle = '#2b2724'; ctx.fillRect(3, -9, 3, 5);
  ctx.fillStyle = 'rgba(210,206,196,.26)'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,38,34,.75)'; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let i = 0; i < 4; i++) { const a = e.rot + i * 1.5708; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); } ctx.stroke();
  ctx.fillStyle = '#b08a4a'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, 7); ctx.fill();
  ctx.restore();
}
// steam cannon on a riveted brick tower
function drawTurret(e, y) {
  ctx.save(); ctx.translate(e.x, y);
  ctx.fillStyle = 'rgba(15,13,10,.3)'; ctx.beginPath(); ctx.arc(4, 4, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#6e6359'; ctx.strokeStyle = '#2f2923'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; ctx.lineTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,34,28,.45)'; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, 7); ctx.stroke();
  ctx.fillStyle = '#9a7a48'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ctx.beginPath(); ctx.arc(Math.cos(a) * 10.8, Math.sin(a) * 10.8, .9, 0, 7); ctx.fill(); }
  ctx.fillStyle = e.flash > 0 ? '#fff' : '#7d6232'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b2116'; ctx.stroke();
  ctx.rotate(e.aim);
  ctx.fillStyle = '#4a4540'; ctx.fillRect(2, -2.4, 12, 4.8); ctx.strokeRect(2, -2.4, 12, 4.8);
  ctx.fillStyle = '#9a7a48'; ctx.fillRect(6, -2.8, 1.6, 5.6); ctx.fillRect(12.5, -3, 2.5, 6);
  ctx.fillStyle = '#3a3530'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
  ctx.restore();
}
// patchwork hot-air balloon, seen from above
function drawBalloon(e, y) {
  const b = Math.sin(time * 1.5 + e.bob) * 1.5;
  shadow(e.x + 14, y + 18, 9, 9, .16);
  ctx.save(); ctx.translate(e.x, y + b); ctx.rotate(time * .2 + e.bob);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = e.flash > 0 ? '#fff' : i % 2 ? '#a8a296' : '#7f6d58';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 10.5, i / 8 * 6.283, (i + 1) / 8 * 6.283); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#3a3229'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(40,32,24,.4)'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.stroke();
  ctx.fillStyle = '#4a3a2c'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(-3.5, -3.5, 3.5, 0, 7); ctx.fill();
  ctx.restore();
}
// airship with brass bands, a big pusher propeller and a gondola with portholes
function drawZep(e) {
  shadow(e.x + 22, e.y + 30, 14, 36, .2);
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = e.flash > 0, g = ctx.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#6a5a48'); g.addColorStop(.45, fl ? '#fff' : '#a89f90'); g.addColorStop(1, '#55493c');
  ctx.strokeStyle = '#25231f'; ctx.lineWidth = 1;
  ctx.fillStyle = '#6a5a48'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 5, -26); ctx.lineTo(sd * 15, -38); ctx.lineTo(sd * 4, -36); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // pusher propeller at the back
  ctx.fillStyle = 'rgba(230,226,215,.4)'; ctx.beginPath(); ctx.ellipse(0, -41, 9, 1.8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,32,24,.6)'; ctx.lineWidth = 1.4; ctx.beginPath(); const a = time * 30; ctx.moveTo(-Math.cos(a) * 9, -41); ctx.lineTo(Math.cos(a) * 9, -41); ctx.stroke();
  ctx.strokeStyle = '#25231f'; ctx.lineWidth = 1;
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 14, 37, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 2; ctx.beginPath(); for (const y of [-22, -8, 8, 22]) { const w = 14 * Math.sqrt(1 - (y / 37) ** 2); ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + 3, w, y); } ctx.stroke();
  ctx.strokeStyle = 'rgba(30,28,25,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -35); ctx.lineTo(0, 35); ctx.stroke();
  ctx.fillStyle = '#4a3a2c'; rr(-4, 2, 8, 18, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8d4d2'; for (const y of [6, 11, 16]) { ctx.beginPath(); ctx.arc(0, y, 1.3, 0, 7); ctx.fill(); }
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 15, 6); ctx.rotate(time * 3 * sd); ctx.fillStyle = '#7d6232'; ctx.beginPath(); for (let i = 0; i < 12; i++) { const q = i % 2 ? 2.6 : 4; const b = i / 12 * 6.283; ctx.lineTo(Math.cos(b) * q, Math.sin(b) * q); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
// gold = the gears you collect (bright so they're easy to spot), otherwise dull bronze debris
function drawGear(x, y, r, rot, alpha = 1, gold = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
  ctx.fillStyle = gold ? '#f2c230' : C.bronze; ctx.strokeStyle = gold ? '#4a3208' : '#3b2a16'; ctx.lineWidth = gold ? 1.3 : 1;
  ctx.beginPath(); const n = 8;
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, rr2 = i % 2 ? r * .72 : r; ctx.lineTo(Math.cos(a - .15) * rr2, Math.sin(a - .15) * rr2); ctx.lineTo(Math.cos(a + .15) * rr2, Math.sin(a + .15) * rr2); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = gold ? '#fff0a8' : '#b8935a'; ctx.beginPath(); ctx.arc(-r * .2, -r * .2, r * .35, 0, 7); ctx.fill();
  ctx.fillStyle = '#2b2016'; ctx.beginPath(); ctx.arc(0, 0, r * .25, 0, 7); ctx.fill();
  ctx.restore();
}
function drawShieldKit(x, y, t) {
  const pulse = .5 + .5 * Math.sin(t * 5);
  ctx.strokeStyle = `rgba(240,235,220,${.25 + .35 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 12 + pulse * 3, 0, 7); ctx.stroke();
  shadow(x + 6, y + 8, 6, 7, .2);
  const sh = k => { ctx.beginPath(); ctx.moveTo(0, -8 * k); ctx.lineTo(7 * k, -5.5 * k); ctx.lineTo(6 * k, 3 * k); ctx.lineTo(0, 8.5 * k); ctx.lineTo(-6 * k, 3 * k); ctx.lineTo(-7 * k, -5.5 * k); ctx.closePath(); };
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.4) * 1.2); ctx.rotate(Math.sin(t * 2) * .12);
  ctx.fillStyle = '#b8893a'; sh(1); ctx.fill(); ctx.strokeStyle = '#2b1c0e'; ctx.lineWidth = 1.2; ctx.stroke();   // brass rim
  ctx.fillStyle = '#e4dccb'; sh(.68); ctx.fill();                                                                   // enamel face
  ctx.strokeStyle = '#7a5a26'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 4); ctx.moveTo(-3.5, -.5); ctx.lineTo(3.5, -.5); ctx.stroke();
  ctx.fillStyle = '#2b1c0e'; for (const [a, b] of [[-5, -4.6], [5, -4.6], [0, 6.6]]) { ctx.beginPath(); ctx.arc(a, b, .8, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawCan(x, y, t) {
  const pulse = .5 + .5 * Math.sin(t * 5);
  ctx.strokeStyle = `rgba(240,235,220,${.25 + .35 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 12 + pulse * 3, 0, 7); ctx.stroke();
  shadow(x + 6, y + 8, 6, 7, .2);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * .15);
  ctx.fillStyle = '#5e4a35'; ctx.strokeStyle = '#21180f'; ctx.lineWidth = 1; rr(-5.5, -6.5, 11, 14, 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d8cdb4'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3.5, -3.5); ctx.lineTo(3.5, 5); ctx.moveTo(3.5, -3.5); ctx.lineTo(-3.5, 5); ctx.stroke();
  ctx.fillStyle = '#3a2d1f'; ctx.fillRect(-4, -9, 3, 3); ctx.strokeStyle = '#21180f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(0, -9); ctx.lineTo(4, -9); ctx.lineTo(4, -6.5); ctx.stroke();
  ctx.restore();
}

// ---------- effects ----------
function boom(x, y, size = 1, ground = false) {
  for (let i = 0; i < 10 * size; i++) { const a = Math.random() * 6.283, v = rand(20, 80) * size; fx.push({ k: 'steam', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(3, 7) * size, life: rand(.6, 1.1), max: 1.1, ground }); }
  for (let i = 0; i < 5 * size; i++) { const a = Math.random() * 6.283, v = rand(50, 130) * size; fx.push({ k: 'cog', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, vr: rand(-12, 12), r: rand(2, 3.6), life: rand(.5, .9), max: .9, ground }); }
  for (let i = 0; i < 4 * size; i++) { const a = Math.random() * 6.283, v = rand(60, 160) * size; fx.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.2, .4), max: .4, ground }); }
  fx.push({ k: 'flash', x, y, r: 16 * size, life: .18, max: .18, ground });
  shake = Math.max(shake, 3 * size); sfx('boom');
}
function dropGears(x, y, n, ground) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rand(20, 60); items.push({ k: 'gear', x, wy: dist + BASE() - y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: Math.random() * 6, dropped: true }); }
}
function hurt(dmg) {
  if (P.inv > 0 || state !== 'play') return;
  P.shield = Math.max(0, P.shield - dmg); P.inv = .7; P.hit = .25; shake = Math.max(shake, 4); sfx('hit');
  if (navigator.vibrate) try { navigator.vibrate(30); } catch (_) {}
  if (P.shield <= 0) crash('shield');
  else if (P.shield / P.max < .3 && !warned.ls) { warned.ls = 1; toast(T.lowShield); }
}
function kill(e, sxy) {
  const y = sxy; e.dead = true;
  boom(e.x, y, e.k === 'zep' ? 2.2 : e.k === 'turret' ? 1.2 : .9, !!e.ground);
  dropGears(e.x, y, e.gears, e.ground);
  if (e.k === 'zep') items.push({ k: 'shield', x: e.x, wy: dist + BASE() - y, bob: 0 });
}
function crash(why) {
  if (state !== 'play' && state !== 'outro') return;
  state = 'crash'; crashT = 0; crashWhy = why; P.propOn = why !== 'fuel' && P.propOn; P.spin = 0;
  $('pauseBtn').hidden = true; sfx('hit'); if (why === 'fuel') engineOn(false);
}

// ---------- update ----------
function update(dt) {
  time += dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 20);
  const inp = readInput();

  if (state === 'intro') {
    introT += dt;
    if (introT > 1.9 && !P.propOn) { P.propOn = true; engineOn(true); }
    scroll = introT > 2.2 ? Math.min(LV.speed, (introT - 2.2) / 1.2 * LV.speed) : 0;
    if (introT > 2.2) P.y = Math.max(H - 150, P.y - dt * 25);
    if (introT > 3.4) { state = 'play'; scroll = LV.speed; if (LV.n === 1) hintT = 0; }
  }
  const flying = state === 'play' || state === 'outro' || (state === 'intro' && introT > 2.2);
  if (state === 'crash') scroll = Math.max(0, scroll - dt * LV.speed * .5);
  dist += scroll * dt;
  P.prop += dt * 50; P.cool = Math.max(0, P.cool - dt); P.glow = Math.max(0, (P.glow || 0) - dt); P.inv = Math.max(0, P.inv - dt); P.hit = Math.max(0, P.hit - dt);

  if (state === 'play') {
    const sp = 255;
    P.x = clamp(P.x + inp.x * sp * dt, 18, W - 18); P.y = clamp(P.y + inp.y * sp * dt, 70 + SAFE, H - 40);
    P.bank += (inp.x - P.bank) * Math.min(1, dt * 8);
    // fuel
    P.fuel = Math.max(0, P.fuel - LV.burn * BURN * dt);
    if (P.fuel / P.tank < .22 && !warned.lf) { warned.lf = 1; toast(T.lowFuel); }
    if (P.fuel / P.tank < .12) engineSputter(P.fuel / P.tank / .12); else if (engine) engine.o.frequency.value = 58;
    if (P.fuel <= 0) crash('fuel');
    // spawning
    while (LV.i < LV.ev.length && LV.ev[LV.i].d <= dist) spawn(LV.ev[LV.i++]);
    if (dist >= LV.L) { state = 'outro'; endT = 0; toast(T.field); }
    if (LV.n === 1 && hintT >= 0) hintT += dt;
  } else if (state === 'outro') {
    endT += dt;
    P.bank *= .9;
    // glide down to the runway and land
    P.x += (180 - P.x) * Math.min(1, dt * 2);
    const ty = sy(LV.L + 120 + BASE() * .5);
    if (endT > 1) P.y += (Math.max(H * .45, ty) - P.y) * Math.min(1, dt * 1.5);
    if (endT > 2.2) scroll = Math.max(0, scroll - dt * LV.speed * .45);
    if (endT > 4.6 && state === 'outro') finish();
  }
  if (state === 'crash') {
    crashT += dt;
    P.spin = (P.spin || 0) + dt * (crashWhy === 'fuel' ? 1.5 : 7) * Math.min(1, crashT * 2);
    P.y += dt * 30; P.x += Math.sin(crashT * 3) * dt * 20;
    if (Math.random() < dt * 30) fx.push({ k: 'smoke', x: P.x + rand(-3, 3), y: P.y + rand(-3, 3), vx: rand(-8, 8), vy: rand(10, 30), r: rand(3, 6), life: 1.2, max: 1.2, dark: true });
    if (crashT > 2.4 && !P.down) { P.down = true; boom(P.x, P.y, 1.6); sfx('crash'); engineOn(false); }
    if (crashT > 3.6 && $('over').hidden) gameOver();
  }

  // chimneys, trains and valves on the ground puff steam
  for (let k = Math.floor((dist - 60) / CH), k1 = Math.floor((dist + BASE() + 40) / CH); k <= k1; k++) { const c = chunks.get(k); if (c && c.em) for (const m of c.em) if (Math.random() < dt * 2.2) fx.push({ k: 'steam', x: m.x, y: sy(m.wy), vx: rand(2, 8), vy: rand(-10, -4), r: rand(1.5, 2.5), life: rand(1.2, 1.8), max: 1.8, ground: true, rise: true }); }
  for (const e of ents) if (e.k === 'gyro' && Math.random() < dt * 8) fx.push({ k: 'steam', x: e.x + 4.5, y: e.y - 8, vx: rand(-6, 6), vy: rand(-20, -8), r: 1.6, life: .8, max: .8, rise: true });
  // clouds (low ones, under the plane) drift with the wind and the scroll
  for (const c of clouds) { c.y += scroll * dt * c.sp; c.x += dt * 4; }
  clouds = clouds.filter(c => c.y < H + 80);
  if (flying && Math.random() < dt * .35 && clouds.length < 6) clouds.push(newCloud(-70));

  // player bullets
  for (const b of pb) b.y -= 470 * dt;
  pb = pb.filter(b => b.y > -10 && !b.dead);
  // enemy bullets
  for (const b of eb) { b.x += b.vx * dt; b.y += b.vy * dt; }
  eb = eb.filter(b => b.y < H + 10 && b.y > -20 && b.x > -10 && b.x < W + 10 && !b.dead);

  // enemies
  for (const e of ents) {
    e.flash = (e.flash || 0) - dt;
    let ey;
    if (e.k === 'fighter') {
      e.t += dt; e.y += e.vy * dt; const nx = e.path ? e.x0 + Math.sin(e.t * 2.2 + e.ph) * e.amp : e.x; e.bank = (nx - e.x) / Math.max(dt, .001) / 60; e.x = nx;
      e.fire -= dt; if (e.fire <= 0 && e.y > 40 && e.y < H * .6 && state === 'play') { e.fire = 99; shoot(e.x, e.y + 12, 0, 1, 190); }
      ey = e.y;
    } else if (e.k === 'gyro') {
      e.rot += dt * 18; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= Math.pow(.55, dt); if (Math.abs(e.vx) < 25) e.vy = 45;
      e.fire -= dt; if (LV.shootLv && e.fire <= 0 && e.y > 30 && e.y < H * .7 && state === 'play') { e.fire = 1.8; aim(e.x, e.y, 150); }
      ey = e.y;
    } else if (e.k === 'zep') {
      e.y += e.vy * dt;
      e.fire -= dt; if (e.fire <= 0 && e.y > 20 && e.y < H * .75 && state === 'play') { e.fire = 2.4; for (const a of [-.35, 0, .35]) shoot(e.x, e.y + 30, Math.sin(a), Math.cos(a), 120); }
      ey = e.y;
    } else { // ground-fixed: turret, balloon
      ey = sy(e.wy);
      if (e.k === 'turret') {
        const want = Math.atan2(P.y - ey, P.x - e.x); let d = want - e.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); e.aim += d * Math.min(1, dt * 3);
        e.fire -= dt; if (e.fire <= 0 && ey > 20 && ey < H - 40 && state === 'play') { e.fire = LV.turretRate; shoot(e.x + Math.cos(e.aim) * 15, ey + Math.sin(e.aim) * 15, Math.cos(e.aim), Math.sin(e.aim), 140); fx.push({ k: 'muzzle', x: e.x + Math.cos(e.aim) * 16, y: ey + Math.sin(e.aim) * 16, life: .08, max: .08, ground: true }); for (let q = 0; q < 4; q++) fx.push({ k: 'steam', x: e.x + Math.cos(e.aim) * 16, y: ey + Math.sin(e.aim) * 16, vx: Math.cos(e.aim) * rand(10, 30) + rand(-10, 10), vy: Math.sin(e.aim) * rand(10, 30) + rand(-10, 10), r: rand(2, 3.5), life: .7, max: .7, ground: true, rise: true }); }
      }
    }
    e.sy = ey;
    if (ey > H + 60) { e.dead = true; continue; }
    // hit by our bullets
    for (const b of pb) {
      if (b.dead) continue;
      const hit = e.k === 'zep' ? ((b.x - e.x) / 15) ** 2 + ((b.y - ey) / 38) ** 2 < 1 : Math.hypot(b.x - e.x, b.y - ey) < e.r + 2;
      if (hit && ey > -10) { b.dead = true; e.hp -= b.dmg || 1; e.flash = .07; fx.push({ k: 'spark', x: b.x, y: b.y, vx: rand(-40, 40), vy: rand(-60, 0), life: .2, max: .2 }); if (e.hp <= 0) { kill(e, ey); break; } else sfx('hit'); }
    }
    // collisions with Birdy (ground turrets are below us, can't be hit)
    if (!e.dead && e.k !== 'turret' && state === 'play') {
      const hit = e.k === 'zep' ? ((P.x - e.x) / 24) ** 2 + ((P.y - ey) / 46) ** 2 < 1 : Math.hypot(P.x - e.x, P.y - ey) < e.r + 10;
      if (hit && P.inv <= 0) { hurt(e.k === 'zep' ? 30 : 22); if (e.k !== 'zep') { kill(e, ey); } else { P.y = Math.min(H - 40, P.y + 20); } }
    }
  }
  ents = ents.filter(e => !e.dead);
  // enemy bullets hit Birdy
  if (state === 'play') for (const b of eb) { if (Math.hypot(b.x - P.x, b.y - P.y) < 8) { b.dead = true; hurt(10); } }

  // items
  for (const it of items) {
    if (it.vx !== undefined) { it.x += it.vx * dt; it.wy -= it.vy * dt; it.vx *= Math.pow(.05, dt); it.vy *= Math.pow(.05, dt); }
    it.wy += (it.dropped ? scroll * .0 : 0);
    const y = sy(it.wy), dx = P.x - it.x, dy = P.y - y, d = Math.hypot(dx, dy);
    if (state === 'play' || state === 'outro') {
      if (d < 46 && it.k === 'gear') { it.x += dx / d * 220 * dt; it.wy -= dy / d * 220 * dt; }  // small magnet
      if (d < (it.k === 'gear' ? 14 : 18)) {
        it.dead = true;
        if (it.k === 'gear') { gearsRun++; bank++; store.set('theend.gears', bank); store.set('theend.gearsTotal', store.get('theend.gearsTotal', 0) + 1); sfx('gear'); fx.push({ k: 'plus', x: it.x, y, life: .6, max: .6, txt: '+1' }); }
        else if (it.k === 'shield') { const add = P.max * .35; P.shield = Math.min(P.max, P.shield + add); warned.ls = 0; P.glow = .6; sfx('shield'); fx.push({ k: 'plus', x: it.x, y, life: .9, max: .9, txt: '+🛡' }); }
        else { P.fuel = Math.min(P.tank, P.fuel + 40); warned.lf = 0; sfx('fuel'); fx.push({ k: 'plus', x: it.x, y, life: .9, max: .9, txt: '+⛽' }); }
      }
    }
    if (y > H + 30) it.dead = true;
  }
  items = items.filter(i => !i.dead);

  // effects
  for (const f of fx) {
    f.life -= dt;
    if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(.15, dt); f.vy *= Math.pow(.15, dt); }
    if (f.ground) f.y += scroll * dt;
    if (f.k === 'plus') f.y -= 30 * dt;
    if (f.k === 'steam' && f.rise) { f.r += dt * 5; f.x += dt * 6; }
  }
  fx = fx.filter(f => f.life > 0);
}
function shoot(x, y, dx, dy, v) { const d = Math.hypot(dx, dy) || 1; eb.push({ x, y, vx: dx / d * v, vy: dy / d * v }); }
function aim(x, y, v) { shoot(x, y, P.x - x, P.y - y, v); }
let hintT = -1;

// ---------- render ----------
function render() {
  ctx.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
  if (!LV) { ctx.fillStyle = '#1a1714'; ctx.fillRect(0, 0, W, H); return; }
  // ground
  const k0 = Math.floor((dist - 60) / CH), k1 = Math.floor((dist + BASE() + 40) / CH);
  for (let k = k0; k <= k1; k++) { const top = sy((k + 1) * CH); ctx.drawImage(chunk(k), 0, top, 360, CH); }
  // ground things
  for (const e of ents) if (e.k === 'turret') drawTurret(e, e.sy ?? sy(e.wy));
  for (const f of fx) if (f.ground && f.k !== 'flash') drawFx(f);
  // cloud shadows, then clouds (under the plane: they're low)
  for (const c of clouds) drawCloud(c, true);
  // items
  for (const it of items) { const y = sy(it.wy); if (it.k === 'gear') { shadow(it.x + 6, y + 8, 5, 5, .15); const gy = y + Math.sin(time * 3 + it.rot) * 1, gl = ctx.createRadialGradient(it.x, gy, 2, it.x, gy, 13); gl.addColorStop(0, 'rgba(255,220,90,.45)'); gl.addColorStop(1, 'rgba(255,220,90,0)'); ctx.fillStyle = gl; ctx.fillRect(it.x - 13, gy - 13, 26, 26); drawGear(it.x, gy, 6.5, time * 2 + it.rot, 1, true); } else if (it.k === 'shield') drawShieldKit(it.x, y, time + it.bob); else drawCan(it.x, y, time + it.bob); }
  // balloons, air enemies, their shadows first
  for (const e of ents) {
    if (e.k === 'fighter') shadow(e.x + 14, e.y + 18, 11, 6, .16);
    if (e.k === 'gyro') shadow(e.x + 14, e.y + 18, 10, 10, .14);
  }
  for (const e of ents) {
    if (e.k === 'balloon') drawBalloon(e, e.sy ?? sy(e.wy));
    else if (e.k === 'fighter') drawFighter(e);
    else if (e.k === 'gyro') drawGyro(e);
    else if (e.k === 'zep') drawZep(e);
  }
  for (const c of clouds) drawCloud(c, false);
  // bullets
  ctx.fillStyle = '#f4ead0'; for (const b of pb) { ctx.fillRect(b.x - 1, b.y - 4, 2, 7); }
  // enemy shots: small dark bolts like ours, with a light rim so they show on the town
  for (const b of eb) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); ctx.fillStyle = 'rgba(245,240,228,.9)'; rr(-2.2, -4.6, 4.4, 9.2, 2); ctx.fill(); ctx.fillStyle = '#2a2420'; rr(-1.2, -3.6, 2.4, 7.2, 1.2); ctx.fill(); ctx.restore(); }

  // Birdy & the plane
  drawPlayer();
  for (const f of fx) if (!f.ground || f.k === 'flash') drawFx(f);

  // crash: everything goes black except a circle that follows the falling plane
  if (state === 'crash' || (P && P.down)) {
    const t = crashT, r = t < 2.4 ? 150 - 100 * Math.min(1, t / 2.4) : Math.max(0, 50 * (1 - (t - 2.4) / 1));
    const a = Math.min(1, t * 2);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.rect(-20, -20, W + 40, H + 40); ctx.moveTo(P.x + Math.max(.1, r), P.y); ctx.arc(P.x, P.y, Math.max(.1, r), 0, Math.PI * 2, true); ctx.closePath(); ctx.fill('evenodd');
    if (r > 1) { const g = ctx.createRadialGradient(P.x, P.y, r * .6, P.x, P.y, r); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(P.x, P.y, r + .5, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  if (state !== 'crash' && !(P && P.down)) drawHud();
  // fade in from black at the start
  if (state === 'intro' && introT < .6) { ctx.fillStyle = `rgba(0,0,0,${1 - introT / .6})`; ctx.fillRect(0, 0, W, H); }
}
function drawPlayer() {
  if (!P || P.down) return;
  const intro = state === 'intro', crashing = state === 'crash';
  const sc = crashing ? Math.max(.35, 1 - crashT * .25) : state === 'outro' ? 1 - Math.min(.12, Math.max(0, endT - 1) * .05) : 1;
  const alt = crashing ? Math.max(2, 14 * (1 - crashT / 2.4)) : intro ? 2 + Math.max(0, introT - 2.2) * 10 : state === 'outro' ? Math.max(2, 14 - Math.max(0, endT - 2) * 6) : 14;
  // shadow on the ground: further away the higher we fly
  ctx.save(); ctx.translate(P.x + alt * .9, P.y + alt * 1.1); ctx.rotate(P.spin || 0); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(15,13,10,.26)'; rr(-19, -6, 38, 8, 3); ctx.fill(); ctx.fillRect(-4, -13, 8, 30); rr(-8, 12, 16, 4, 2); ctx.fill();
  ctx.restore();
  if (P.glow > 0) { ctx.strokeStyle = `rgba(240,232,210,${P.glow * 1.4})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(P.x, P.y, 26 - P.glow * 10, 0, 7); ctx.stroke(); }
  const blink = P.inv > 0 && state === 'play' && Math.floor(P.inv * 16) % 2 === 0;
  if (!blink) drawPlane(P.x, P.y, { sc, bank: P.bank, ang: P.spin || 0, propOn: P.propOn, prop: P.prop, pilot: !intro || introT > 1.5, scarf: time * 9, flash: P.hit > 0 ? P.hit * 3 : 0 });
  // intro: Birdy hops from the hangar into the cockpit
  if (intro && introT <= 1.5) {
    const hops = [[P.x + 66, P.y + 24], [P.x + 44, P.y + 14], [P.x + 22, P.y + 8], [P.x, P.y + 5]];
    const f = Math.max(0, (introT - .3) / 1.2) * 3, i = Math.min(2, Math.floor(f)), u = Math.min(1, f - i);
    const a = hops[i], b = hops[i + 1], x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, h = Math.sin(Math.PI * u) * (introT > .3 ? 1 : 0);
    shadow(x + 1, y + 2, 4, 3, .3);
    drawPilot(x, y - h * 6, 1.5 + h * .5, time * 6);
  }
}
function drawCloud(c, sh) {
  const R = rng(Math.floor(c.seed * 1000));
  ctx.save();
  if (sh) { ctx.translate(26, 34); ctx.fillStyle = 'rgba(20,18,15,.10)'; } else ctx.fillStyle = 'rgba(236,233,226,.55)';
  ctx.beginPath();
  for (let i = 0; i < 7; i++) { const x = c.x + (R() - .5) * c.w, y = c.y + (R() - .5) * c.h * .7, r = c.h * (.3 + R() * .35); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
  ctx.fill();
  ctx.restore();
}
function drawFx(f) {
  const a = Math.max(0, f.life / f.max);
  if (f.k === 'smoke') { ctx.fillStyle = f.dark ? `rgba(30,28,26,${a * .55})` : `rgba(70,67,62,${a * .6})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.6 - a * .6), 0, 7); ctx.fill(); }
  else if (f.k === 'steam') { ctx.fillStyle = `rgba(236,232,222,${a * .7})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.8 - a * .8), 0, 7); ctx.fill(); }
  else if (f.k === 'cog') { f.rot += f.vr * .016; drawGear(f.x, f.y, f.r, f.rot, a); }
  else if (f.k === 'spark') { ctx.fillStyle = `rgba(255,214,140,${a})`; ctx.fillRect(f.x - 1, f.y - 1, 2.2, 2.2); }
  else if (f.k === 'flash') { ctx.fillStyle = `rgba(255,244,214,${a * .9})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.4 - a * .4), 0, 7); ctx.fill(); }
  else if (f.k === 'muzzle') { ctx.fillStyle = `rgba(255,236,190,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, 7); ctx.fill(); }
  else if (f.k === 'plus') { ctx.fillStyle = `rgba(250,244,228,${a})`; ctx.font = '800 11px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText(f.txt, f.x, f.y - 10); }
}

// ---------- HUD: shield, fuel, gears, progress ----------
function bar(x, y, w, v, col, low) {
  ctx.fillStyle = 'rgba(25,22,18,.72)'; rr(x - 1, y - 1, w + 2, 9, 4.5); ctx.fill();
  const on = !(low && Math.floor(time * 4) % 2);
  ctx.fillStyle = col; if (on && v > 0) { rr(x + 1, y + 1, Math.max(3, (w - 2) * v), 5, 2.5); ctx.fill(); }
  ctx.strokeStyle = '#a77a33'; ctx.lineWidth = 1; rr(x - 1, y - 1, w + 2, 9, 4.5); ctx.stroke();
}
function drawHud() {
  if (!P || state === 'card') return;
  const top = SAFE + 14;
  // shield icon + bar
  ctx.save(); ctx.translate(16, top + 3);
  ctx.fillStyle = '#d8d2c4'; ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(6, -4); ctx.lineTo(5, 3); ctx.lineTo(0, 7); ctx.lineTo(-5, 3); ctx.lineTo(-6, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  bar(28, top, 96, P.shield / P.max, '#d8d2c4', P.shield / P.max < .3);
  // fuel icon + bar
  ctx.save(); ctx.translate(16, top + 20); ctx.fillStyle = '#5e4a35'; ctx.strokeStyle = '#d8cdb4'; ctx.lineWidth = 1; rr(-4.5, -5.5, 9, 11, 1.5); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-2.5, -2.5); ctx.lineTo(2.5, 3.5); ctx.moveTo(2.5, -2.5); ctx.lineTo(-2.5, 3.5); ctx.stroke(); ctx.restore();
  bar(28, top + 17, 96, P.fuel / P.tank, '#b39a62', P.fuel / P.tank < .22);
  // gears
  drawGear(W - 104, top + 9, 7, time * .5, 1, true);
  ctx.fillStyle = '#efe6d2'; ctx.strokeStyle = 'rgba(20,16,12,.8)'; ctx.lineWidth = 3; ctx.font = '800 17px Cinzel, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.strokeText(gearsRun, W - 92, top + 10); ctx.fillText(gearsRun, W - 92, top + 10);
  // progress: a thin line with a little plane from start to the landing field
  const px = 140, pw = 80, f = clamp(dist / LV.L, 0, 1), py = top + 4;
  ctx.fillStyle = 'rgba(25,22,18,.6)'; ctx.fillRect(px, py - 1, pw, 3);
  ctx.fillStyle = '#d8d2c4'; ctx.fillRect(px, py - 1, pw * f, 3);
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(px + pw * f, py + .5, 3.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(239,230,210,.8)'; ctx.font = '800 10px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText(T.level.toUpperCase() + ' ' + LV.n + (KIDS ? ' · ☺' : ''), px + pw / 2, py + 14);
  ctx.textBaseline = 'alphabetic';
  // joystick ring
  if (joy.id !== null) {
    ctx.strokeStyle = 'rgba(240,235,222,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, JR, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(240,235,222,.35)'; ctx.beginPath(); ctx.arc(joy.ox + inX * JR, joy.oy + inY * JR, 14, 0, 7); ctx.fill();
  }
  // first level: show how to fly and shoot until both were used
  if (LV.n === 1 && state === 'play' && hintT >= 0 && hintT < 14 && (!usedMove || !usedShoot)) {
    const a = Math.min(1, hintT * 2) * (.65 + .35 * Math.sin(time * 4));
    ctx.save(); ctx.globalAlpha = a; ctx.font = 'italic 15px "IM Fell English", serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#f1e9d6'; ctx.strokeStyle = 'rgba(20,16,12,.8)'; ctx.lineWidth = 3;
    if (!usedMove) { const x = 90, y = H - 110, t = time * 1.6; ctx.strokeStyle = 'rgba(241,233,214,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(241,233,214,.8)'; ctx.beginPath(); ctx.arc(x + Math.cos(t) * 18, y + Math.sin(t * 2) * 12, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#f1e9d6'; ctx.strokeStyle = 'rgba(20,16,12,.8)'; ctx.lineWidth = 3; ctx.strokeText(T.hMove, x, y + 54); ctx.fillText(T.hMove, x, y + 54); }
    if (!usedShoot) { const x = 270, y = H - 110, p = (time * 1.5) % 1; ctx.strokeStyle = `rgba(241,233,214,${1 - p})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 8 + p * 22, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(241,233,214,.8)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#f1e9d6'; ctx.strokeStyle = 'rgba(20,16,12,.8)'; ctx.lineWidth = 3; ctx.strokeText(T.hShoot, x, y + 54); ctx.fillText(T.hShoot, x, y + 54); }
    ctx.restore();
  }
}

// ---------- end of a flight ----------
// every gear goes into the workshop the moment it is caught (see pickup), so nothing is lost when a flight is quit or the app is closed
function bankGears() { store.set('theend.gears', bank); saveShip(); }
function gameOver() {
  bankGears(); store.set('theend.ship', { s: 1, f: 1 }); // after a crash Birdy starts fresh: shield and tank refilled for free
  $('overT').textContent = crashWhy === 'fuel' ? T.noFuel : T.crashed; $('overP').textContent = crashWhy === 'fuel' ? T.noFuelP : T.crashedP;
  $('overG').textContent = gearsRun; $('over').hidden = false; state = 'over';
}
function finish() {
  state = 'done'; engineOn(false); bankGears(); $('pauseBtn').hidden = true;
  if (LV.n >= unlocked) { unlocked = LV.n + 1; store.set('theend.level', unlocked); }
  store.set('theend.sel', LV.n + 1);
  $('doneP').textContent = T.doneP; $('doneG').textContent = gearsRun; $('doneS').textContent = Math.round(P.shield / P.max * 100) + '%';
  $('done').hidden = false;
}
let prevState = null;
function pause() { if (state !== 'play' && state !== 'intro') return; prevState = state; state = 'paused'; engineOn(false); $('pause').hidden = false; }
function resume() { $('pause').hidden = true; state = prevState || 'play'; if (P.propOn) engineOn(true); last = performance.now(); }
// level picking and kids mode live in Birdy's room (calendar and helmet on the wall)
function showCard() { engineOn(false); if (state !== 'over') saveShip(); location.href = '../#lit'; }
$('pauseBtn').onclick = pause; $('resBtn').onclick = resume;
$('restartBtn').onclick = () => startLevel(LV.n);
$('againBtn').onclick = () => startLevel(LV.n);
$('nextBtn').onclick = () => startLevel(LV.n + 1);
for (const id of ['menuBtn', 'menuBtn2', 'menuBtn3']) $(id).onclick = showCard;
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.04, (now - last) / 1000); last = now;
  if (LV && state !== 'paused' && state !== 'card') update(dt);
  render(); syncHangar();
  requestAnimationFrame(frame);
}
layout();
// a flight is always started from the card; show the next unplayed level, or ?level=n
{ const q = +new URLSearchParams(location.search).get('level'); if (q >= 1 && q <= unlocked) sel = q; }
sel = clamp(sel, 1, unlocked); startLevel(sel);
requestAnimationFrame(frame);
window.__theend = { get state() { return state; }, get P() { return P; }, get LV() { return LV; }, get dist() { return dist; }, startLevel, set dist(v) { dist = v; }, ents: () => ents, items: () => items };
})();
