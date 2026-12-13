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
let T = LANG.de, LG = 'de';
// ---------- the year: 365 levels, one per day; each month its own landscape, seasons go round ----------
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MAXLV = 365;
const MON = { de: ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] };
// the flying year starts on 1 March and ends on 28 February; m is the real month (0 = January)
const MORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1];
function levelDate(n) { let p = 0; n = Math.max(1, Math.min(MAXLV, n)); while (n > MDAYS[MORDER[p]]) { n -= MDAYS[MORDER[p]]; p++; } return { m: MORDER[p], p, d: n }; }
const bgOf = n => levelDate(n).p % 3;                                       // each season: farmland, mountains, town
const seasonOf = n => { const m = levelDate(n).m; return m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3; };   // winter, spring, summer, autumn
const dateLabel = n => { const { m, d } = levelDate(n); return LG === 'de' ? `${d}. ${MON.de[m]}` : `${MON.en[m]} ${d}`; };
{ let want = 'de'; try { const s = localStorage.getItem('irrgarten.lang'); if (LANG[s]) want = s; else { const n = (navigator.language || 'de').slice(0, 2); if (n !== 'de') want = 'en'; } } catch (_) {} T = LANG[want]; LG = want; document.documentElement.lang = want; }
document.querySelectorAll('[data-t]').forEach(el => { if (T[el.dataset.t]) el.textContent = T[el.dataset.t]; });
function toast(t, ms = 1800) {
  if (LV && LV.n > 3) return;   // hint texts only in the first three (tutorial) levels
  const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove('on'), ms); }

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
  chunks.clear(); jobs.clear();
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
    engine = { o, o2, g, lfo, lg, f };
  } else if (!on && engine) {
    const e = engine; engine = null; e.g.gain.setTargetAtTime(0, AC.currentTime, .15);
    setTimeout(() => { try { e.o.stop(); e.o2.stop(); e.lfo.stop(); } catch (_) {} }, 600);
  }
}
// low fuel: the engine drops, chugs slower and harder, sounds muffled and coughs now and then (lf 0 = fine … 1 = empty)
function engineSputter(lf) {
  if (!engine) return;
  const cough = Math.random() < .12 * lf;
  engine.o.frequency.value = 58 * (1 - .3 * lf) - (cough ? 22 : 0); engine.o2.frequency.value = 29 * (1 - .3 * lf);
  engine.lfo.frequency.value = 14 - 9 * lf; engine.lg.gain.value = .018 + .03 * lf; engine.f.frequency.value = 340 - 150 * lf;
}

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
  const p = toLocal(e);
  if (pauseHit && (state === 'play' || state === 'intro') && Math.hypot(p.x - pauseHit.x, p.y - pauseHit.y) < pauseHit.r) { pause(); return; }   // pause button in the HUD
  if (state === 'intro') { skipIntro(); }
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
let unlocked = Math.min(MAXLV, store.get('theend.level', 1)), bank = store.get('theend.gears', 0), KIDS = store.get('theend.kids', false) === true;
// single days opened by the cheat or finished away from the normal run of the year
const openSet = () => store.get('theend.open', []) || [], wonSet = () => store.get('theend.won', []) || [];
const isOpen = n => n >= 1 && n <= MAXLV && (n <= unlocked || openSet().includes(n));
let sel = isOpen(store.get('theend.sel', unlocked)) ? store.get('theend.sel', unlocked) : unlocked;

// ---------- level generation ----------
// Each level is a list of events along the flight distance. Fuel gets tighter with every level:
// levels 1–2 one tank is plenty, from level 3 on cans have to be caught, and fewer spare ones are placed.
// Every day of a month keeps the month's landscape but gets its own layout: where the canal, road and
// railway run and how much they wind, which of them exist, field/block sizes, the mix of fields or
// buildings, and extras like ponds, parks, lakes, wider canyons or more ledges.
function makeLayout(n) {
  const r = rng(n * 977 + 31);
  return {
    off: (r() - .5) * 110, amp: .5 + r() * .75, wig: .55 + r() * 1.1,
    canal: r() < .82, canal2: r() < .25, road: r() < .85, rail: r() < .72,
    row: [80, 100, 400 / 3][Math.floor(r() * 3)],
    size: .65 + r() * .9,
    mix: Array.from({ length: 8 }, () => .3 + r() * 1.5),
    ponds: r() < .4, parks: r() < .45, lakes: r() < .4,
    canyonW: .6 + r() * .9, terraces: 4 + Math.floor(r() * 4), hill: 170 + r() * 140, forest: .5 + r() * 1.1, gears: .015 + r() * .07,
  };
}
// a winding line (canal, road, railway): kind 0, 1, 2 swing differently; all follow the day's layout
function lineX(wy, s, kind) {
  const L = LV.lay, base = 180 + L.off * [1, -.7, .4][kind], amp = [125, 150, 165][kind] * L.amp, per = [1000, 1150, 1400][kind] * L.wig;
  return base + amp * Math.sin(wy / per + s * [1, 3, 5][kind] + [0, 2, 1][kind]) + 18 * Math.sin(wy / (330 * L.wig) + s * 2) * (kind === 0 ? 1 : 0);
}
function makeLevel(n) {
  // Difficulty ramps up gently: "e" grows half as fast as the level number, and each new enemy type
  // or rule gets a couple of levels of its own before the next one arrives.
  // The effective level "ne" climbs steadily through the whole year: about 2.5 in March, 9 by
  // the end of August, 17 on the last day of February. Everything below scales with it.
  // Hard mode (switch on Birdy's calendar) pushes the whole year's curve up: the same day plays like a
  // much later one, with fewer spare fuel cans and shield kits and tougher, harder-hitting enemies.
  const HARD = store.get('theend.hard', false) === true;
  const R = rng(n * 7919 + 13), ne = (1 + 16 * Math.pow((n - 1) / (MAXLV - 1), .9)) * (HARD ? 1.3 : 1) + (HARD ? 2 : 0), e = 1 + (ne - 1) * .5;
  const speed = 60 + 2.4 * (ne - 1);
  const L = 3800 + 450 * (ne - 1);
  const D = L / speed, CAN = 40;
  // fuel: one tank is enough for levels 1–3, then cans are needed, with plenty of spares at first
  let need, cans;
  if (n <= 3) { need = 100 / 1.5; cans = 1; }
  else {
    need = 100 * (1 + .25 * Math.max(.5, ne - 3));
    const req = (need - 100 + 10) / CAN;
    cans = Math.ceil(req * (HARD ? 1.1 : Math.max(1.25, 2.4 - .08 * ne))) + (n <= 6 && !HARD ? 1 : 0);
  }
  const burn = need / D;
  const ev = [];
  const f0 = n <= 3 ? .45 : Math.min(.3, .6 * 100 / need), f1 = .93;
  // shield repair kits floating in the air: one in the first level, a few more later
  const shields = HARD ? Math.min(3, 1 + Math.floor(ne / 5)) : Math.min(5, 1 + Math.floor(ne / 2));
  for (let i = 0; i < shields; i++) ev.push({ d: L * (.3 + .6 * (i + R() * .6) / shields), t: 'shield', x: 50 + R() * 260 });
  for (let i = 0; i < cans; i++) { const f = cans === 1 ? f0 : f0 + (f1 - f0) * i / (cans - 1); ev.push({ d: L * f + (R() - .5) * 60, t: 'can', x: 50 + R() * 260 }); }
  // enemy waves: copters from level 3, airships from level 5, double cannons from level 7
  const gap = Math.max(140, 340 - 19 * (e - 1));
  const kinds = [['line', 3], ['vee', 2], ['snake', 2], ['balloons', 2], ['turret', 1.6]];
  if (n >= 3) kinds.push(['gyro', 1.5 + e * .25]);
  if (n >= 5) kinds.push(['zeppelin', .4 + e * .08]);
  if (n >= 7) kinds.push(['turret', .8]);
  // tougher ships later in the year: hornet aces, armoured ironclads and, rarely, a dreadnought
  if (ne >= 3) kinds.push(['kamikaze', .7 + (ne - 3) * .1]);
  if (ne >= 3.5) kinds.push(['hornets', .6 + (ne - 3.5) * .12]);
  if (ne >= 5.5) kinds.push(['ironclad', .35 + (ne - 5.5) * .06]);
  if (ne >= 8) kinds.push(['dreadnought', .12 + (ne - 8) * .03]);
  // more variety: clockwork bat swarms, drifting sky mines, steam tanks on the roads, side-sweeping
  // twin-boom gunships and, late in the year, a carrier that launches its own little ornithopters
  if (ne >= 2.5) kinds.push(['bats', .9 + (ne - 2.5) * .08]);
  if (ne >= 4) kinds.push(['mines', .6 + (ne - 4) * .06]);
  if (ne >= 4.5) kinds.push(['tank', .7 + (ne - 4.5) * .05]);
  if (ne >= 6) kinds.push(['sweeper', .6 + (ne - 6) * .08]);
  if (ne >= 9) kinds.push(['carrier', .15 + (ne - 9) * .03]);
  const tot = kinds.reduce((a, k) => a + k[1], 0);
  for (let d = 420; d < L - 260; d += gap * (.75 + R() * .5)) {
    let r = R() * tot, k = kinds[0][0]; for (const [kk, w] of kinds) { if ((r -= w) <= 0) { k = kk; break; } }
    ev.push({ d, t: k, x: 40 + R() * 280, side: R() < .5 ? -1 : 1, cnt: 3 + Math.floor(R() * (1 + Math.min(e, 4))) });
    if (R() < .55) ev.push({ d: d + gap * .5, t: R() < .5 ? 'gearRow' : 'gearArc', x: 50 + R() * 260, cnt: 4 + Math.floor(R() * 3) });
  }
  ev.sort((a, b) => a.d - b.d);
  const bossDay = isBossDay(n);
  // boss days: no waves and no cans on the way – the machine arrives right after take-off and flies with Birdy
  if (bossDay) for (let j = ev.length - 1; j >= 0; j--) if (!/^gear/.test(ev[j].t) || ev[j].d > 900) ev.splice(j, 1);
  // ornithopters start shooting in level 2, but only a few of them, more each level
  const fireChance = n === 1 ? 0 : Math.min(.7, .1 + .045 * Math.max(0, ne - 2));
  // everything gets sturdier and hits harder as the year goes on – the workshop upgrades are needed
  const hpx = (1 + .09 * Math.max(0, ne - 2)) * (HARD ? 1.25 : 1), dmgx = (1 + .07 * Math.max(0, ne - 2)) * (HARD ? 1.25 : 1);
  return { n, e, R, speed, L: bossDay ? 1e9 : L, burn, ev, i: 0, shootLv: n >= 2, fireChance, hpx, dmgx, gyroRate: Math.max(.9, 1.8 - .07 * Math.max(0, ne - 2)), turretRate: n <= 2 ? 3.4 : Math.max(1.2, 3.4 - Math.max(0, ne - 2) * .14), seed: n * 101, ne, hard: HARD, boss: bossDay ? levelDate(n).p : null, bossAt: 260, bossDone: false, bg: bgOf(n), season: seasonOf(n), lay: makeLayout(n) };
}

// ---------- world ----------
let state = 'card', LV = null, P = null, dist = 0, scroll = 0, time = 0, gearsRun = 0;
let weather = [], ents = [], pb = [], eb = [], items = [], fx = [], clouds = [], shake = 0, flashT = 0, endT = 0, crashT = 0, crashWhy = '', introT = 0, warned = {};
const BASE = () => H - 60;                       // screen y of world distance "dist"
const sy = wy => BASE() - (wy - dist);           // world y → screen y

// workshop upgrades bought on Birdy's computer (0–3 each)
const UP = (() => { const o = store.get('theend.shop', {}) || {}; const c = (v, m = 3) => Math.max(0, Math.min(m, v | 0)); return { tank: c(o.tank, 6), shield: c(o.shield, 6), guns: c(o.guns, 7) }; })();
// guns, by workshop level: [barrels, shots per tap]
const GUNS = [[1, 1], [1, 2], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [3, 3]][UP.guns];
const BARRELS = { 1: [0], 2: [-7, 7], 3: [-11, 0, 11] };
const BURN = [1, .85, .72, .62, .54, .47, .4][UP.tank];           // longer-lasting tank: the engine burns less
const SHIELD = [1, 1.25, 1.5, 1.8, 2.1, 2.5, 3][UP.shield];        // better shield: more to lose
function newPlayer() {
  const k = KIDS ? 10 : 1;
  const ship = store.get('theend.ship', { s: 1, f: 1 }) || { s: 1, f: 1 }, sf = clamp(+ship.s || 0, 0, 1), ff = clamp(+ship.f || 0, 0, 1);
  return { x: 180, y: H - 120, vx: 0, shield: 100 * k * SHIELD * sf, max: 100 * k * SHIELD, fuel: 100 * k * ff, tank: 100 * k, inv: 0, bank: 0, prop: 0, propOn: false, cool: 0, hit: 0 };
}

// shield and fuel carry over from flight to flight
function saveShip() { if (P && P.max && P.tank) store.set('theend.ship', { s: +(P.shield / P.max).toFixed(3), f: +(P.fuel / P.tank).toFixed(3) }); }
// tiny gaps (under 1 %) don't count, so no '+0%' button appears
const fuelCost = () => { const m = 1 - P.fuel / P.tank; return m < .01 ? 0 : Math.ceil(m * 6); }, shieldCost = () => { const m = 1 - P.shield / P.max; return m < .01 ? 0 : Math.ceil(m * 8); };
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
  // icon filled from the bottom up to the current level; the clear part is what's missing, "+XX%" refills it
  const show = (b, cost, frac, x, yy) => {
    if (!cost) return;
    const miss = Math.round((1 - frac) * 100), label = '+' + miss + '%';
    if (b._l !== label) { b._l = label; b.querySelector('b').textContent = label; b.querySelector('.lvl').setAttribute('y', (4 + (1 - frac) * 24).toFixed(1)); }
    b.disabled = bank < cost; b.title = cost + ' ⚙';
    b.style.left = (r.left + x * k) + 'px'; b.style.top = (r.top + yy * k) + 'px';
  };
  show(fb, fc, P.fuel / P.tank, 110, y); show(sb, sc, P.shield / P.max, 250, y);
}
function startLevel(n) {
  bank = store.get('theend.gears', bank);
  if (P && state !== 'card' && state !== 'over') saveShip();
  sel = n; store.set('theend.sel', n);
  $('over').hidden = true; $('done').hidden = true; $('pause').hidden = true; $('pauseBtn').hidden = false;
  LV = makeLevel(n); P = newPlayer(); dist = 0; scroll = 0; time = 0; gearsRun = 0; endT = 0; crashT = 0; warned = {};
  ents = []; pb = []; eb = []; items = []; fx = []; clouds = []; weather = []; chunks.clear(); jobs.clear(); boss = null; bossBanner = 0;
  for (let i = 0; i < 4; i++) clouds.push(newCloud(rand(-40, H)));
  state = 'intro'; introT = 0; usedMove = usedShoot = false;

  audio();
}
function skipIntro() { if (state === 'intro' && introT < 2.2) introT = 2.2; }

function fire() {
  if (state !== 'play' || !P || P.cool > 0) return;
  // one tap = a burst of GUNS[1] volleys from GUNS[0] barrels
  P.cool = .085 + (GUNS[1] - 1) * .07; usedShoot = true;
  const [nb, shots] = GUNS;
  const volley = () => { if (state !== 'play' || !P) return; for (const dx of BARRELS[nb]) pb.push({ x: P.x + dx, y: P.y - (dx ? 15 : 18), dmg: 1 }); sfx('shot'); fx.push({ k: 'muzzle', x: P.x, y: P.y - 20, life: .06, max: .06 }); };
  for (let i = 0; i < shots; i++) i ? setTimeout(volley, i * 70) : volley();
}

// ---------- spawning ----------
function spawn(e) {
  const top = -24, before = ents.length;
  switch (e.t) {
    case 'shield': items.push({ k: 'shield', x: e.x, wy: dist + BASE() + 30, bob: Math.random() * 6 }); if (!warned.sh) { warned.sh = 1; setTimeout(() => state === 'play' && toast(T.shieldUp), 900); } break;
    case 'can': items.push({ k: 'can', x: e.x, wy: dist + BASE() + 30, bob: Math.random() * 6 }); if (!warned.can) { warned.can = 1; setTimeout(() => state === 'play' && toast(T.fuel), 900); } break;
    case 'gearRow': for (let i = 0; i < e.cnt; i++) items.push({ k: 'gear', x: clamp(e.x, 30, 330), wy: dist + BASE() + 30 + i * 22, rot: i }); if (!warned.gear) { warned.gear = 1; setTimeout(() => state === 'play' && toast(T.gear), 700); } break;
    case 'gearArc': for (let i = 0; i < e.cnt; i++) { const a = (i / (e.cnt - 1) - .5) * 2.4; items.push({ k: 'gear', x: clamp(e.x + Math.sin(a) * 50, 24, 336), wy: dist + BASE() + 30 + (1 - Math.cos(a)) * 30, rot: i }); } break;
    case 'line': { const n = Math.min(e.cnt, 5), sp = 52, x0 = clamp(e.x, 30 + (n - 1) * sp / 2, 330 - (n - 1) * sp / 2) - (n - 1) * sp / 2; for (let i = 0; i < n; i++) ents.push(fighter(x0 + i * sp, top, 0)); break; }
    case 'vee': { const n = 5, x0 = clamp(e.x, 90, 270); for (let i = 0; i < n; i++) { const o = i - 2; ents.push(fighter(x0 + o * 32, top - Math.abs(o) * 26, 0)); } break; }
    case 'snake': { const n = Math.min(e.cnt, 6), x0 = clamp(e.x, 90, 270); for (let i = 0; i < n; i++) { const f = fighter(x0, top - i * 34, 1); f.amp = 60; f.ph = -i * .5; ents.push(f); } break; }
    case 'gyro': { const n = Math.min(2 + (LV.ne > 7 ? 1 : 0), e.cnt); for (let i = 0; i < n; i++) ents.push({ k: 'gyro', x: e.side < 0 ? -20 - i * 40 : W + 20 + i * 40, y: 70 + i * 36 + Math.random() * 40, vx: -e.side * 80, vy: 18, hp: 2, r: 10, rot: 0, fire: 1 + i * .5, gears: 2 }); break; }
    case 'turret': { const n = LV.ne >= 7 && Math.random() < .5 ? 2 : 1; for (let i = 0; i < n; i++) ents.push({ k: 'turret', x: clamp(e.x + i * 90 * (e.x > 180 ? -1 : 1), 30, 330), wy: dist + BASE() + 30 + i * 30, hp: 3, r: 11, aim: Math.PI / 2, fire: LV.turretRate * (.5 + Math.random() * .5), gears: 3, ground: true }); break; }
    case 'balloons': { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) ents.push({ k: 'balloon', x: clamp(e.x + (i - n / 2) * 46 + rand(-10, 10), 24, 336), wy: dist + BASE() + 30 + rand(0, 70), hp: 2, r: 10, gears: 1, bob: Math.random() * 6, ground: true, air: true }); break; }
    case 'zeppelin': ents.push({ k: 'zep', x: clamp(e.x, 60, 300), y: -80, vy: 26, hp: 8 + Math.round(LV.e * 1.5), r: 14, ry: 36, fire: 2, gears: 8, rot: 0 }); break;
    // kamikaze: drops in, takes aim and dives straight at Birdy – dodge it or shoot it
    case 'kamikaze': { const n = LV.ne >= 7 ? 2 : 1; for (let i = 0; i < n; i++) ents.push({ k: 'kami', x: clamp(e.x + i * 80 * (e.x > 180 ? -1 : 1), 30, 330), y: -30 - i * 70, vx: 0, vy: 110, sp: 110, hp: 2, r: 9, mode: 'drop', t: 0, gears: 3 }); break; }
    // red hornet aces: fast, chase Birdy sideways and fire three-shot bursts
    case 'hornets': { const n = LV.ne >= 9 ? 3 : 2; for (let i = 0; i < n; i++) ents.push({ k: 'hornet', x: clamp(e.x + (i - (n - 1) / 2) * 60, 30, 330), y: top - i * 50, vy: 95, hp: 3, r: 10, fire: 1 + i * .4, burst: 0, gears: 4, prop: Math.random() * 6 }); break; }
    // armoured ironclad bomber: slow, heavy, drops bomb fans and fires from both sides
    case 'ironclad': ents.push({ k: 'iron', x: clamp(e.x, 60, 300), y: -60, vy: 22, hp: 16, r: 22, fire: 1.6, side: 2.4, gears: 14, prop: 0 }); break;
    // the dreadnought: a flying battleship with three turrets
    case 'dreadnought': ents.push({ k: 'dread', x: clamp(e.x, 110, 250), y: -110, vy: 14, hp: 45, r: 34, fire: [1.2, 1.8, 2.4], gears: 32, rot: 0 }); break;
    // clockwork bats: a fluttering swarm that weaves towards Birdy
    case 'bats': { const n = 5 + Math.min(4, Math.floor(LV.ne / 4)); for (let i = 0; i < n; i++) ents.push({ k: 'bat', x: clamp(e.x + rand(-60, 60), 20, 340), y: top - rand(0, 120), vy: rand(80, 105), hp: 1, r: 7, t: 0, ph: Math.random() * 6, gears: 1 }); break; }
    // sky mines: spiked iron balls on little balloons; shot down they blow up and take neighbours with them
    case 'mines': { const n = 2 + (LV.ne >= 8 ? 1 : 0) + (Math.random() < .4 ? 1 : 0); for (let i = 0; i < n; i++) ents.push({ k: 'mine', x: clamp(e.x + (i - (n - 1) / 2) * 70 + rand(-12, 12), 24, 336), y: top - rand(0, 60), vy: rand(38, 50), hp: 3, r: 10, ph: Math.random() * 6, gears: 2 }); break; }
    // steam tank rolling along the ground, its turret lobbing heavy shells
    case 'tank': { const n = LV.ne >= 10 && Math.random() < .5 ? 2 : 1; for (let i = 0; i < n; i++) ents.push({ k: 'tank', x: clamp(e.x + i * 80 * (e.x > 180 ? -1 : 1), 40, 320), wy: dist + BASE() + 40 + i * 40, vx: (Math.random() < .5 ? -1 : 1) * rand(22, 34), hp: 6, r: 13, aim: Math.PI / 2, fire: 1.2 + Math.random(), gears: 6, ground: true, tread: 0 }); break; }
    // twin-boom gunship: crosses the screen sideways, peppering Birdy as it passes
    case 'sweeper': { const n = LV.ne >= 11 ? 2 : 1; for (let i = 0; i < n; i++) { const sd = i ? -e.side : e.side; ents.push({ k: 'sweep', x: sd < 0 ? W + 40 : -40, y: 60 + Math.random() * 120 + i * 70, vx: -sd * rand(70, 90), hp: 4, r: 13, t: 0, fire: .6 + i * .4, gears: 5, prop: 0 }); } break; }
    // drone carrier: a wide airship that keeps launching ornithopters from its deck
    case 'carrier': ents.push({ k: 'carrier', x: clamp(e.x, 90, 270), y: -70, vy: 16, hp: 26, r: 28, launch: 1.5, fire: 2.2, gears: 20, prop: 0, door: 0 }); break;
  }
  for (let i = before; i < ents.length; i++) { ents[i].hp = Math.ceil(ents[i].hp * LV.hpx); armour(ents[i]); }
}
// enemy shields: later in the year more of them carry one, and stronger. Each layer has to be shot away
// before the hull takes damage; their blinking lights show the layers left:
// white = none, green = 1, blue = 2, purple = 3, gold = 4
const SHIELD_COL = ['#ffffff', '#7dff6a', '#4ab8ff', '#c46bff', '#ffc23a'];
function shieldTier() { const ne = LV.ne; return ne < 4 ? 0 : ne < 7 ? 1 : ne < 10 ? 2 : ne < 13 ? 3 : 4; }
function armour(e) {
  const T = shieldTier(); if (!T) return;
  // not every ship is equally kitted out: some carry one layer less, now and then one has none at all
  const r = Math.random(), layers = r < .15 ? 0 : r < .5 ? T - 1 : T;
  if (layers <= 0) return;
  e.shL = clamp(Math.ceil(e.hp * .3), 1, 8); e.sh = layers * e.shL;
}
const shieldLayers = e => e.sh > 0 ? Math.ceil(e.sh / e.shL) : 0;
// a bullet (or a blast) hits an enemy: the shield soaks it up first
function damage(e, dmg, ey, bx, by) {
  if (e.dead) return;
  if (e.sh > 0) {
    const before = shieldLayers(e); e.shHit = .14; e.shCol = SHIELD_COL[before];
    e.sh = Math.max(0, e.sh - dmg);
    fx.push({ k: 'spark', x: bx, y: by, vx: rand(-40, 40), vy: rand(-60, 0), life: .2, max: .2, col: e.shCol });
    if (shieldLayers(e) < before) { fx.push({ k: 'ring', x: e.x, y: ey, r: (e.ry || e.r) + 6, life: .35, max: .35, col: e.shCol, ent: e }); sfx('shield'); }
    else sfx('hit');
    return;
  }
  e.hp -= dmg; e.flash = .07; fx.push({ k: 'spark', x: bx, y: by, vx: rand(-40, 40), vy: rand(-60, 0), life: .2, max: .2 });
  if (e.hp <= 0) kill(e, ey); else sfx('hit');
}
function fighter(x, y, path) { return { k: 'fighter', x, y, x0: x, vy: 110 + Math.random() * 25 + LV.speed * .3, hp: 1, r: 10, path, amp: 0, ph: 0, t: 0, prop: Math.random() * 6, fire: Math.random() < LV.fireChance ? rand(.4, 1.6) : 99, gears: 1 }; }

// ---------- ground chunks: a steampunk factory town seen from above (pre-rendered) ----------
// Cobbled streets around city blocks with verdigris and rusty roofs, copper boilers and domes, gearworks,
// coal heaps, copper pipes along the streets, a canal with moored boats and a double-track railway.
const CH = 400, ST = 14; let ROW = 100;
function riverX(wy, s) { return lineX(wy, s, 0); }
function roadX(wy, s) { return lineX(wy, s, 2); }
function gearPath(g, x, y, r, n, rot) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * 6.283, q = i % 2 ? r * .82 : r, w = .5 / n * 3.1; g.lineTo(x + Math.cos(a - w) * q, y + Math.sin(a - w) * q); g.lineTo(x + Math.cos(a + w) * q, y + Math.sin(a + w) * q); }
  g.closePath();
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// Tiles are built ahead of time, a few milliseconds per frame (mountains are sliced into small steps),
// so flying never stutters while a new tile is drawn. chunk(k) finishes a tile at once if it's needed now.
const jobs = new Map();
function startJob(k) { const j = LV.bg === 1 ? mountainChunk(k) : (function* () { return LV.bg === 0 ? farmChunk(k) : cityChunk(k); })(); jobs.set(k, j); return j; }
function chunk(k) {
  const c = chunks.get(k); if (c) return c;
  const j = jobs.get(k) || startJob(k); let r; while (!(r = j.next()).done); jobs.delete(k); return r.value;
}
function pumpJobs(budget) {
  const t0 = performance.now();
  for (const [k, j] of jobs) { while (performance.now() - t0 < budget) { const r = j.next(); if (r.done) { jobs.delete(k); break; } } if (performance.now() - t0 >= budget) return; }
}
function planAhead() {
  const k1 = Math.floor((dist + BASE() + 40) / CH);
  for (const k of [k1 + 1, k1 + 2]) if (!chunks.has(k) && !jobs.has(k)) startJob(k);
  pumpJobs(5);
}
// ---------- shared bits for all landscapes ----------
// season palettes: 0 winter, 1 spring, 2 summer, 3 autumn (muted, so Birdy's yellow plane still stands out)
const SEAS = [
  { grass: '#cfd2cf', grass2: '#c2c6c3', soil: '#b9b4ab', road: '#c8c3b8', rut: 'rgba(120,112,100,.35)', tree: '#5c5d56', treeHi: '#e8ebea', water: '#a7b6ba', waterHi: 'rgba(240,245,246,.55)', crop: '#d9dbd8', wheat: '#d9d9d2', wheatD: '#bfc0ba', wheatL: '#eceeed', fence: '#5a4a3a' },
  { grass: '#7c8a58', grass2: '#6f7d4f', soil: '#5e4a36', road: '#9a8462', rut: 'rgba(70,52,34,.35)', tree: '#5a7344', treeHi: '#93ab72', water: '#4b6266', waterHi: 'rgba(170,195,195,.3)', crop: '#86a35a', wheat: '#8fa35e', wheatD: '#728a4a', wheatL: '#a8bb74', fence: '#5a4532', blossom: '#e2c4c8' },
  { grass: '#7d8550', grass2: '#717946', soil: '#5a4632', road: '#a08a64', rut: 'rgba(70,52,34,.35)', tree: '#4d6037', treeHi: '#7d9556', water: '#486064', waterHi: 'rgba(170,195,195,.3)', crop: '#617d3f', wheat: '#c4a45a', wheatD: '#a3864a', wheatL: '#dcc07a', fence: '#5a4532' },
  { grass: '#8a7f55', grass2: '#7d714b', soil: '#5a4632', road: '#957c5c', rut: 'rgba(70,52,34,.35)', tree: '#9a6a34', treeHi: '#c99a52', water: '#4a5c5e', waterHi: 'rgba(170,190,185,.28)', crop: '#8c7a40', wheat: '#b39a5e', wheatD: '#94804c', wheatL: '#ccb47a', fence: '#4e3c2c', leaves: true },
];
function chunkBase(k) {
  const c = document.createElement('canvas'); c.width = Math.round(360 * S * DPR); c.height = Math.round(CH * S * DPR); c.em = [];
  const g = c.getContext('2d'); g.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  const R = rng((LV.seed + 7) * 1000 + k * 31 + 5000 + LV.bg * 77), y0 = k * CH, s = LV.seed;
  const Y = wy => CH - (wy - y0), WY = y => y0 + CH - y;
  return { c, g, R, y0, s, Y, WY, steam: (x, y) => c.em.push({ x, wy: WY(y) }), pick: a => a[Math.floor(R() * a.length)] };
}
// how far a spot is inside the start or landing airfield (1 = on it, 0 = well away)
function fieldWeight(x, wy) {
  const box = (x0, x1, w0, w1) => { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(w0 - wy, 0, wy - w1); return 1 - Math.min(1, Math.hypot(dx, dy) / 30); };
  return Math.max(box(118, 312, -160, 440), LV ? box(132, 228, LV.L + 120, LV.L + BASE() + 280) : 0);
}
// bend canals, roads and railways around the start field (with its hangar) and the landing field
function steer(x, wy) {
  const ws = 1 - smooth(440, 640, wy);
  if (ws > 0) x += ((x < 215 ? 92 : 338) - x) * ws;
  if (LV) { const wl = smooth(LV.L - 80, LV.L + 120, wy) * (1 - smooth(LV.L + BASE() + 280, LV.L + BASE() + 480, wy)); if (wl > 0) x += ((x < 180 ? 100 : 260) - x) * wl; }
  return x;
}
const reservedBox = (WY, x0, x1, ya, yb) => { for (const [x, y] of [[x0, ya], [x1, ya], [x0, yb], [x1, yb], [(x0 + x1) / 2, (ya + yb) / 2]]) if (fieldWeight(x, WY(y)) > .99) return true; const wa = WY(yb), wb = WY(ya); return (wb > -160 && wa < 440 && x1 > 118 && x0 < 312) || (LV && wb > LV.L + 120 && wa < LV.L + BASE() + 280 && x1 > 132 && x0 < 228); };
function snowCap(g, R, x, y, w, h) { g.fillStyle = 'rgba(238,240,242,.82)'; rrect(g, x + 1.5, y + 1.5, Math.max(1, w - 3), Math.max(1, h - 3), 2); g.fill(); g.fillStyle = 'rgba(170,180,190,.45)'; for (let i = 0; i < w * h / 40; i++) g.fillRect(x + 2 + R() * (w - 4), y + 2 + R() * (h - 4), 1.5, 1); }
function treeBlob(g, R, x, y, r, P, season) {
  g.fillStyle = 'rgba(20,18,15,.25)'; g.beginPath(); g.arc(x + r * .5, y + r * .5, r, 0, 7); g.fill();
  if (season === 0) { // bare winter tree, dusted with snow
    g.strokeStyle = '#4a443c'; g.lineWidth = 1; g.beginPath(); for (let a = R(); a < 6.28; a += 1.2) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke();
    g.fillStyle = 'rgba(240,242,244,.7)'; g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill(); return;
  }
  const col = P.leaves && R() < .4 ? '#7a5a2e' : P.tree;
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = P.treeHi; g.beginPath(); g.arc(x - r * .3, y - r * .3, r * .5, 0, 7); g.fill();
  if (P.blossom && R() < .5) { g.fillStyle = P.blossom; for (let i = 0; i < 4; i++) g.fillRect(x + (R() - .5) * r * 1.4, y + (R() - .5) * r * 1.4, 1.4, 1.4); }
}
// start and landing airfields for farmland and mountains: a gravel square with the runway and the hangar
function drawAirfields(base, groundCol, season) {
  const { g, k, Y, y0, steam, R } = base;
  const hangar = hy => {
    g.fillStyle = 'rgba(18,15,12,.38)'; g.fillRect(243, hy - 23, 60, 50);
    g.fillStyle = '#5b7a70'; g.fillRect(240, hy - 26, 60, 50);
    g.strokeStyle = 'rgba(38,58,52,.6)'; g.lineWidth = 1; g.beginPath(); for (let x = 244; x < 300; x += 5) { g.moveTo(x, hy - 26); g.lineTo(x, hy + 24); } g.stroke();
    g.strokeStyle = '#2c3632'; g.lineWidth = 1.5; g.strokeRect(240, hy - 26, 60, 50);
    if (season === 0) snowCap(g, R, 240, hy - 26, 60, 50);
    g.fillStyle = '#3a3a36'; g.fillRect(232, hy - 10, 8, 22);
    g.fillStyle = '#9a7a48'; gearPath(g, 270, hy - 1, 9, 10, .2); g.fill(); g.strokeStyle = '#2c221a'; g.lineWidth = 1; g.stroke();
    steam(292, hy - 20);
  };
  const strip = (ry0, ry1, x0, w) => {
    g.fillStyle = groundCol; g.fillRect(x0, ry1, w, ry0 - ry1);
    g.fillStyle = season === 0 ? '#9a9890' : '#6d6a64'; g.fillRect(150, ry1, 60, ry0 - ry1);
    g.fillStyle = '#5f5c57'; g.fillRect(146, ry1, 4, ry0 - ry1); g.fillRect(210, ry1, 4, ry0 - ry1);
    g.fillStyle = '#cfcac0'; for (let y = ry1 + 8; y < ry0; y += 26) g.fillRect(178.5, y, 3, 14);
  };
  if (k === 0 || k === -1) {
    strip(Y(-140), Y(420), 128, 104);
    g.fillStyle = groundCol; g.fillRect(226, Y(120), 90, 110);
    hangar(Y(70));
    g.strokeStyle = '#2b2925'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(120, Y(160)); g.lineTo(108, Y(156)); g.stroke();
    g.fillStyle = '#b9b3a6'; g.beginPath(); g.moveTo(120, Y(160) - 3); g.lineTo(134, Y(166) - 1); g.lineTo(134, Y(166) + 3); g.lineTo(120, Y(160) + 3); g.fill();
  }
  if (LV && y0 <= LV.L + BASE() + 200 && y0 + CH >= LV.L + 120) {
    const ry0 = Y(LV.L + 140), ry1 = Y(LV.L + BASE() + 260);
    strip(ry0, ry1, 138, 84);
    g.fillStyle = '#d8d2c6'; for (let i = 0; i < 6; i++) g.fillRect(154 + i * 9, ry0 - 10, 6, 8);
  }
}
function keepChunk(k, c) { chunks.set(k, c); if (chunks.size > 8) { for (const kk of chunks.keys()) { if (Math.abs(kk - k) > 3) chunks.delete(kk); } } return c; }

// ---------- farmland: fields of wheat and crops, dirt roads, irrigation canals with round pump basins,
// center-pivot sprinklers, glasshouses, silos, barns, steam windmills, steam tractors and hay ----------
function farmChunk(k) {
  const B = chunkBase(k); B.k = k;
  const { c, g, R, s, Y, WY, steam, pick } = B, SEA = LV.season, P = SEAS[SEA], SNOW = SEA === 0;
  const L = LV.lay, RH = L.row, FAR = () => -999;
  const canalAt = L.canal ? y => steer(lineX(WY(y), s, 0), WY(y)) : FAR;
  const canal2At = L.canal && L.canal2 ? y => steer(360 - lineX(WY(y) + 700, s, 0), WY(y)) : FAR;
  const roadAt = L.road ? y => steer(lineX(WY(y), s, 1), WY(y)) : FAR;
  const railAt = L.rail ? y => steer(lineX(WY(y), s, 2), WY(y)) : FAR;
  const busy = (x, y, d) => Math.abs(x - canalAt(y)) < d + 16 || Math.abs(x - canal2At(y)) < d + 16 || Math.abs(x - roadAt(y)) < d + 10 || Math.abs(x - railAt(y)) < d + 14;
  const smudge = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const shade = (x, y, w, h, r = 2) => { g.fillStyle = 'rgba(18,15,12,.35)'; rrect(g, x + 3, y + 3, w, h, r); g.fill(); };

  // meadow
  g.fillStyle = P.grass; g.fillRect(0, 0, 360, CH);
  for (let i = 0; i < 30; i++) smudge(R() * 360, R() * CH, 10 + R() * 30, SNOW ? 'rgba(160,170,180,.18)' : 'rgba(40,50,20,.16)');
  for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? 'rgba(30,30,20,.12)' : 'rgba(230,230,200,.10)'; g.fillRect(R() * 360, R() * CH, 1.5, 1.5); }

  // field parcels in rows, with dirt tracks between them
  const kinds = SEA === 0 ? [['snow', 7], ['snowRows', 3], ['yard', 1.6], ['orchard', 1]]
    : SEA === 1 ? [['rows', 4], ['plowed', 3], ['young', 3], ['pasture', 2], ['orchard', 1.2], ['yard', 1.6]]
    : SEA === 2 ? [['wheat', 5], ['rows', 3], ['plowed', 1.5], ['pasture', 1.5], ['orchard', 1], ['yard', 1.6]]
    : [['stubble', 4], ['plowed', 3], ['wheat', 1.5], ['pasture', 1.5], ['orchard', 1.2], ['yard', 1.6]];
  kinds.forEach((q, i) => { q[1] *= L.mix[i]; });   // the day's own mix of fields
  const ktot = kinds.reduce((a, q) => a + q[1], 0);
  const pickKind = () => { let r = R() * ktot; for (const [q, w] of kinds) if ((r -= w) <= 0) return q; return kinds[0][0]; };
  const parcels = [];
  for (let r = 0; r < CH / RH - .01; r++) for (let x = 4 - R() * 60; x < 360;) { const w = (70 + R() * 80) * L.size; parcels.push({ x, y: r * RH + 6, w, h: RH - 12 }); x += w + 9; }
  // tracks
  g.fillStyle = P.road;
  for (let r = 0; r <= CH / RH + .01; r++) g.fillRect(0, r * RH - 4, 360, 8);
  for (let i = 0; i + 1 < parcels.length; i++) { const a = parcels[i], b = parcels[i + 1]; if (a.y === b.y) g.fillRect(a.x + a.w + 1, a.y - 2, b.x - a.x - a.w - 2, a.h + 4); }
  g.fillStyle = P.rut; for (let r = 0; r <= CH / RH + .01; r++) { g.fillRect(0, r * RH - 2, 360, 1); g.fillRect(0, r * RH + 1.5, 360, 1); }

  const rowsIn = (p, col, gap, wdt, vert) => { g.fillStyle = col; if (vert) for (let x = p.x + 3; x < p.x + p.w - 2; x += gap) g.fillRect(x, p.y + 3, wdt, p.h - 6); else for (let y = p.y + 3; y < p.y + p.h - 2; y += gap) g.fillRect(p.x + 3, y, p.w - 6, wdt); };
  for (const p of parcels) {
    if (reservedBox(WY, p.x, p.x + p.w, p.y, p.y + p.h)) continue;
    const kind = pickKind(), vert = R() < .5;
    g.save(); rrect(g, p.x, p.y, p.w, p.h, 5); g.clip();
    if (kind === 'wheat' || kind === 'stubble') {
      g.fillStyle = kind === 'stubble' ? (SEA === 3 ? '#a8935f' : P.wheat) : P.wheat; g.fillRect(p.x, p.y, p.w, p.h);
      for (const [col, n] of [[P.wheatD, 1], [P.wheatL, 1]]) {
        g.strokeStyle = col; g.lineWidth = kind === 'stubble' ? .7 : 1; g.beginPath();
        for (let i = 0; i < p.w * p.h / 14; i++) { const x = p.x + R() * p.w, y = p.y + R() * p.h; g.moveTo(x, y); g.lineTo(x + 1.2, y - (kind === 'stubble' ? 1.5 : 3)); }
        g.stroke();
      }
      if (kind === 'stubble') { g.strokeStyle = 'rgba(90,70,40,.25)'; g.lineWidth = 1; g.beginPath(); for (let i = -p.h; i < p.w; i += 6) { g.moveTo(p.x + i, p.y + p.h); g.lineTo(p.x + i + p.h, p.y); } g.stroke(); }
    } else if (kind === 'rows' || kind === 'young' || kind === 'snowRows') {
      g.fillStyle = kind === 'snowRows' ? '#d4d6d4' : P.soil; g.fillRect(p.x, p.y, p.w, p.h);
      if (kind === 'snowRows') rowsIn(p, 'rgba(120,110,100,.35)', 5, 1.5, vert);
      else {
        rowsIn(p, kind === 'young' ? '#7f9a52' : P.crop, kind === 'young' ? 5 : 6, kind === 'young' ? 1.8 : 3.4, vert);
        g.fillStyle = 'rgba(255,255,220,.18)'; for (let i = 0; i < p.w * p.h / 30; i++) g.fillRect(p.x + R() * p.w, p.y + R() * p.h, 1.2, 1.2);
      }
    } else if (kind === 'plowed') {
      g.fillStyle = P.soil; g.fillRect(p.x, p.y, p.w, p.h); rowsIn(p, 'rgba(25,18,10,.35)', 3.2, 1.2, vert); rowsIn(p, 'rgba(160,130,90,.15)', 3.2, .6, vert);
    } else if (kind === 'pasture') {
      g.fillStyle = P.grass2; g.fillRect(p.x, p.y, p.w, p.h);
      for (let i = 0; i < 4 + R() * 6; i++) { const x = p.x + 6 + R() * (p.w - 12), y = p.y + 6 + R() * (p.h - 12); g.fillStyle = 'rgba(20,18,15,.3)'; g.fillRect(x + 1, y + 1, 3, 2); g.fillStyle = '#e8e4da'; g.fillRect(x, y, 3, 2); g.fillStyle = '#3a342c'; g.fillRect(x + 2.6, y + .4, 1, 1.2); }
    } else if (kind === 'snow') {
      g.fillStyle = '#e2e4e3'; g.fillRect(p.x, p.y, p.w, p.h); rowsIn(p, 'rgba(150,155,160,.22)', 6, 1, vert);
      for (let i = 0; i < 3; i++) smudge(p.x + R() * p.w, p.y + R() * p.h, 10 + R() * 14, 'rgba(255,255,255,.6)');
    } else if (kind === 'orchard') {
      g.fillStyle = P.grass2; g.fillRect(p.x, p.y, p.w, p.h);
      for (let y = p.y + 9; y < p.y + p.h - 5; y += 13) for (let x = p.x + 9 + ((y / 13) % 2) * 6; x < p.x + p.w - 5; x += 13) treeBlob(g, R, x, y, 4.2, P, SEA);
    } else { // farmyard: packed dirt with buildings
      g.fillStyle = SNOW ? '#c8c4bc' : '#8a7658'; g.fillRect(p.x, p.y, p.w, p.h);
      for (let i = 0; i < 6; i++) smudge(p.x + R() * p.w, p.y + R() * p.h, 6 + R() * 12, 'rgba(40,30,20,.2)');
      farmyard(p);
    }
    g.restore();
    // fence
    g.strokeStyle = P.fence; g.lineWidth = 1; g.setLineDash([3, 2]); rrect(g, p.x + .5, p.y + .5, p.w - 1, p.h - 1, 5); g.stroke(); g.setLineDash([]);
    // machines on the fields
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    if ((kind === 'rows' || kind === 'wheat' || kind === 'young') && R() < .3 && !busy(cx, cy, 30)) pivot(cx, cy, Math.min(p.w, p.h) / 2 - 4);
    if ((kind === 'plowed' || kind === 'rows' || kind === 'stubble' || kind === 'wheat') && R() < .35 && !SNOW) tractor(p.x + 10 + R() * (p.w - 20), p.y + 10 + R() * (p.h - 20), vert);
    if ((kind === 'stubble' || kind === 'wheat') && R() < .45 && SEA >= 2) bales(p.x + 8 + R() * (p.w - 24), p.y + 8 + R() * (p.h - 24));
  }
  // big ponds with reedy, uneven shores, a jetty with a rowboat and ducks (frozen in winter)
  const pondTry = R() < (L.ponds ? .85 : .55);
  for (let tries = 0; pondTry && tries < 6; tries++) {
    const x = 40 + R() * 280, y = 60 + R() * (CH - 120), rx = 45 + R() * 55, ry = 30 + R() * 35, rot = (R() - .5) * .8;
    if (busy(x, y, rx * .55) || reservedBox(WY, x - rx - 10, x + rx + 10, y - ry - 10, y + ry + 10)) continue;
    const shore = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; shore.push(.82 + .3 * vnoise(Math.cos(a) * 2 + x, Math.sin(a) * 2 + y, 7)); }
    const blob = (grow) => { g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, q = shore[i]; const px = Math.cos(a) * (rx * q + grow), py = Math.sin(a) * (ry * q + grow); g.lineTo(x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)); } g.closePath(); };
    g.fillStyle = SNOW ? '#d9dcdb' : P.grass2; blob(9); g.fill();                         // grassy bank
    g.fillStyle = SNOW ? '#c9cfcf' : '#6f6a54'; blob(3); g.fill();                        // muddy edge
    g.fillStyle = SNOW ? '#b8c6c9' : P.water; blob(0); g.fill();
    g.fillStyle = SNOW ? 'rgba(255,255,255,.35)' : 'rgba(20,30,30,.25)'; blob(-6); g.fill();   // deeper middle
    if (SNOW) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 5; i++) { const sx = x + (R() - .5) * rx, sy = y + (R() - .5) * ry; g.moveTo(sx, sy); g.quadraticCurveTo(sx + 10, sy - 6, sx + 20, sy + 2); } g.stroke(); }   // skate marks
    else {
      g.strokeStyle = P.waterHi; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const sx = x + (R() - .5) * rx, sy = y + (R() - .5) * ry * .8; g.beginPath(); g.moveTo(sx - 3, sy); g.quadraticCurveTo(sx, sy - 1.5, sx + 3, sy); g.stroke(); }
      // reeds and lily pads along the shore
      g.strokeStyle = SEA === 3 ? '#8a7a40' : '#5c6a3a'; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 70; i++) { const a = R() * 6.283, q = .86 + R() * .2, px = Math.cos(a) * rx * q, py = Math.sin(a) * ry * q, qx = x + px * Math.cos(rot) - py * Math.sin(rot), qy = y + px * Math.sin(rot) + py * Math.cos(rot); g.moveTo(qx, qy); g.lineTo(qx + (R() - .5) * 2, qy - 3 - R() * 3); }
      g.stroke();
      g.fillStyle = '#5f7a3e'; for (let i = 0; i < 7; i++) { const a = R() * 6.283, q = .5 + R() * .3; g.beginPath(); g.arc(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, 2 + R(), .4, 6.0); g.fill(); }
      for (let i = 0; i < 2 + R() * 4; i++) { const dx = x + (R() - .5) * rx, dy = y + (R() - .5) * ry * .6; g.fillStyle = '#f2efe6'; g.beginPath(); g.ellipse(dx, dy, 2, 1.3, 0, 0, 7); g.fill(); g.fillStyle = '#3f5a36'; g.beginPath(); g.arc(dx + 1.6, dy - .3, .8, 0, 7); g.fill(); }
    }
    // jetty and a rowboat
    const ja = R() * 6.283, jx = x + Math.cos(ja) * rx * .95, jy = y + Math.sin(ja) * ry * .95;
    g.save(); g.translate(jx, jy); g.rotate(ja + Math.PI);
    g.fillStyle = 'rgba(18,15,12,.3)'; g.fillRect(2, 2, 18, 5); g.fillStyle = '#6e5238'; g.fillRect(0, -2.5, 18, 5); g.strokeStyle = 'rgba(40,28,16,.6)'; g.lineWidth = .7; g.beginPath(); for (let q = 3; q < 18; q += 3) { g.moveTo(q, -2.5); g.lineTo(q, 2.5); } g.stroke();
    if (!SNOW) { g.fillStyle = '#5a3e28'; g.beginPath(); g.ellipse(14, 7, 6, 2.6, 0, 0, 7); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = .8; g.stroke(); g.fillStyle = '#8a6a4a'; g.fillRect(12.5, 5.5, 3, 3); }
    else { g.fillStyle = 'rgba(240,242,244,.7)'; g.fillRect(0, -2.5, 18, 2); }
    g.restore();
    break;
  }
  // hedges and trees along the tracks
  for (let i = 0; i < 14; i++) { const r = Math.floor(R() * (CH / RH + 1)), x = R() * 360, y = r * RH + (R() < .5 ? -8 : 8); if (busy(x, y, 4) || reservedBox(WY, x - 5, x + 5, y - 5, y + 5)) continue; for (let j = 0; j < 2 + R() * 3; j++) treeBlob(g, R, x + j * 7, y + (R() - .5) * 3, 3.5 + R() * 2.5, P, SEA); }

  function farmyard(p) {
    const items = ['barn', 'silos', 'glass', 'mill', 'barn', 'glass'];
    let x = p.x + 6;
    while (x < p.x + p.w - 20) {
      const it = pick(items), w = Math.min(p.x + p.w - 6 - x, it === 'glass' ? 46 + R() * 14 : it === 'barn' ? 26 + R() * 10 : 30), y = p.y + 8 + R() * Math.max(1, p.h - 66);
      if (w < 18) break;
      if (!busy(x + w / 2, y + 25, w / 2)) {
        if (it === 'barn') { const h = 18 + R() * 12; shade(x, y, w, h); g.fillStyle = pick(['#7a4a36', '#835241', '#6e4636']); rrect(g, x, y, w, h, 1.5); g.fill(); g.strokeStyle = 'rgba(50,26,18,.5)'; g.lineWidth = .8; g.beginPath(); for (let q = x + 3; q < x + w; q += 3) { g.moveTo(q, y + 1); g.lineTo(q, y + h - 1); } g.stroke(); g.fillStyle = 'rgba(255,220,190,.14)'; g.fillRect(x, y, w / 2, h); g.strokeStyle = '#9a6048'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + w / 2, y + 1); g.lineTo(x + w / 2, y + h - 1); g.stroke(); g.strokeStyle = '#2e1b13'; g.lineWidth = 1; rrect(g, x, y, w, h, 1.5); g.stroke(); if (SNOW) snowCap(g, R, x, y, w, h); g.fillStyle = '#3a2a20'; g.fillRect(x + w - 7, y + 3, 4, 4); steam(x + w - 5, y + 5); }
        else if (it === 'silos') { for (let i = 0; i < 3; i++) { const sx = x + 7 + (i % 2) * 13, sy = y + 7 + Math.floor(i / 2) * 13 + (i === 2 ? 0 : 0); g.fillStyle = 'rgba(18,15,12,.35)'; g.beginPath(); g.arc(sx + 3, sy + 3, 6.5, 0, 7); g.fill(); const gr = g.createRadialGradient(sx - 2.5, sy - 2.5, .5, sx, sy, 6.5); gr.addColorStop(0, SNOW ? '#ffffff' : '#c4c8c6'); gr.addColorStop(1, '#5d625f'); g.fillStyle = gr; g.beginPath(); g.arc(sx, sy, 6.5, 0, 7); g.fill(); g.strokeStyle = '#2f3230'; g.lineWidth = .8; g.stroke(); g.beginPath(); for (let a = 0; a < 6.28; a += .79) { g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * 6.5, sy + Math.sin(a) * 6.5); } g.strokeStyle = 'rgba(40,44,42,.35)'; g.stroke(); } g.fillStyle = '#8a5a36'; g.fillRect(x + 19, y + 12, 8, 2); }
        else if (it === 'glass') { // glasshouse with copper ribs, plants inside
          const h = 26 + R() * 14; shade(x, y, w, h, 8);
          g.fillStyle = SNOW ? '#5f7a5a' : '#4f6a3e'; rrect(g, x, y, w, h, 8); g.fill();
          g.fillStyle = 'rgba(120,150,90,.6)'; for (let q = y + 4; q < y + h - 3; q += 4) g.fillRect(x + 4, q, w - 8, 1.5);
          g.fillStyle = 'rgba(175,210,210,.45)'; rrect(g, x, y, w, h, 8); g.fill();
          g.strokeStyle = '#8a5a36'; g.lineWidth = 1; g.beginPath(); for (let q = x + 6; q < x + w - 2; q += 6) { g.moveTo(q, y + 1); g.lineTo(q, y + h - 1); } g.moveTo(x + 2, y + h / 2); g.lineTo(x + w - 2, y + h / 2); g.stroke();
          g.strokeStyle = '#5a3620'; g.lineWidth = 1.4; rrect(g, x, y, w, h, 8); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 4, y + h - 5); g.lineTo(x + w * .45, y + 4); g.stroke();
          if (SNOW) { g.fillStyle = 'rgba(240,242,244,.6)'; g.fillRect(x + 2, y + 1, w - 4, 3); }
        } else { // steam windmill: octagonal base, canvas sails, brass hub
          const mx = x + 14, my = y + 16, a = R() * 6.28;
          g.fillStyle = 'rgba(18,15,12,.35)'; g.beginPath(); g.arc(mx + 4, my + 4, 9, 0, 7); g.fill();
          g.fillStyle = '#4e4a44'; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i / 8 * 6.283 + .39; g.lineTo(mx + Math.cos(q) * 9, my + Math.sin(q) * 9); } g.closePath(); g.fill(); g.strokeStyle = '#2a2724'; g.lineWidth = 1; g.stroke();
          if (SNOW) { g.fillStyle = 'rgba(240,242,244,.7)'; g.beginPath(); g.arc(mx - 2, my - 2, 5, 0, 7); g.fill(); }
          g.save(); g.translate(mx, my); g.rotate(a);
          for (let i = 0; i < 4; i++) { g.rotate(1.5708); g.fillStyle = 'rgba(18,15,12,.3)'; g.fillRect(6, 3, 20, 6); g.fillStyle = '#d9d2c0'; g.fillRect(4, -3, 20, 6); g.strokeStyle = '#5a4632'; g.lineWidth = .8; g.strokeRect(4, -3, 20, 6); g.beginPath(); for (let q = 8; q < 24; q += 4) { g.moveTo(q, -3); g.lineTo(q, 3); } g.stroke(); }
          g.restore();
          g.fillStyle = '#9a7a48'; gearPath(g, mx, my, 4.5, 8, a); g.fill(); g.strokeStyle = '#2f2213'; g.stroke();
        }
      }
      x += w + 6;
    }
    // hay bales and a cart in the yard
    if (!SNOW) bales(p.x + 6 + R() * (p.w - 20), p.y + p.h - 18);
  }
  function pivot(cx, cy, r) { // center-pivot sprinkler: a long arm on wheels around a pump
    g.strokeStyle = 'rgba(60,64,66,.45)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    const a = R() * 6.28, ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
    g.strokeStyle = 'rgba(18,15,12,.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 3, cy + 3); g.lineTo(ex + 3, ey + 3); g.stroke();
    g.strokeStyle = '#6e7270'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = '#3a3a36'; for (let t = .25; t <= 1; t += .25) { g.beginPath(); g.arc(cx + (ex - cx) * t, cy + (ey - cy) * t, 1.6, 0, 7); g.fill(); }
    g.fillStyle = '#8a5a36'; g.beginPath(); g.arc(cx, cy, 3.5, 0, 7); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = 1; g.stroke();
  }
  function tractor(x, y, vert) { // little steam tractor with a plough, puffing
    g.save(); g.translate(x, y); if (!vert) g.rotate(1.5708);
    g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(-2, -5, 9, 16);
    g.fillStyle = '#3a342c'; g.fillRect(-5, 6, 10, 2.5); g.fillRect(-5, 9.5, 10, 1);   // plough
    g.fillStyle = '#26231f'; g.fillRect(-5, -4, 2.4, 5); g.fillRect(2.6, -4, 2.4, 5); g.fillRect(-4.5, 2, 2, 3.5); g.fillRect(2.5, 2, 2, 3.5);
    g.fillStyle = '#7a5a2e'; rrect(g, -3, -6, 6, 11, 2); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = .7; g.stroke();
    g.fillStyle = '#9a7a48'; g.beginPath(); g.arc(0, -3, 1.8, 0, 7); g.fill();
    g.restore(); steam(x, y - (vert ? 3 : 0));
    g.strokeStyle = 'rgba(40,28,16,.35)'; g.lineWidth = 3; g.beginPath(); if (vert) { g.moveTo(x, y + 10); g.lineTo(x, y + 30); } else { g.moveTo(x - 10, y); g.lineTo(x - 30, y); } g.stroke();
  }
  function bales(x, y) { for (let i = 0; i < 2 + R() * 4; i++) { const bx = x + (i % 3) * 5.5, by = y + Math.floor(i / 3) * 5.5; g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(bx + 1, by + 1, 5, 5); g.fillStyle = '#c9ac62'; g.fillRect(bx, by, 5, 5); g.strokeStyle = '#7a6230'; g.lineWidth = .6; g.strokeRect(bx, by, 5, 5); g.beginPath(); g.moveTo(bx, by + 2.5); g.lineTo(bx + 5, by + 2.5); g.stroke(); } }

  // dirt road
  const path = (fx, off, w, col, dash) => { g.beginPath(); for (let y = -10; y <= CH + 10; y += 8) { const x = fx(y) + off; y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  if (L.road) {
  path(roadAt, 0, 13, 'rgba(60,45,30,.25)'); path(roadAt, 0, 11, P.road); path(roadAt, -2.5, 1, P.rut); path(roadAt, 2.5, 1, P.rut);
  }
  if (L.canal) {
  // irrigation canal with grassy banks, round pump basins and wooden bridges
  const water = SNOW ? '#b6c3c6' : P.water;
  path(canalAt, 0, 26, SNOW ? '#bfc4c2' : '#66704a'); path(canalAt, 0, 20, '#5d5a52'); path(canalAt, 0, 16, water);
  g.strokeStyle = P.waterHi; g.lineWidth = 1; for (let y = 4; y < CH; y += 10) { const x = canalAt(y) + Math.sin(WY(y) * .6) * 3; g.beginPath(); g.moveTo(x - 2, y); g.quadraticCurveTo(x, y - 1.5, x + 2, y); g.stroke(); }
  for (let y = 40 + R() * 60; y < CH - 20; y += 150 + R() * 80) {
    const x = canalAt(y);
    g.fillStyle = 'rgba(18,15,12,.35)'; g.beginPath(); g.arc(x + 3, y + 3, 17, 0, 7); g.fill();
    g.fillStyle = '#7c7468'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.fillStyle = water; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
    g.strokeStyle = P.waterHi; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke();
    // pump house and a copper pipe out to the fields
    const sd = R() < .5 ? -1 : 1, px = x + sd * 24;
    g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(px - 4, y - 3, 11, 11);
    g.fillStyle = '#8a5a36'; rrect(g, px - 6, y - 6, 11, 11, 3); g.fill(); g.strokeStyle = '#2b1a0f'; g.lineWidth = 1; g.stroke(); steam(px, y - 2);
    const len = 50 + R() * 80;
    g.fillStyle = 'rgba(18,15,12,.3)'; g.fillRect(Math.min(px, px + sd * len), y + 6, len, 3); g.fillStyle = '#7a5236'; g.fillRect(Math.min(px, px + sd * len), y + 3, len, 3); g.fillStyle = '#b07e52'; g.fillRect(Math.min(px, px + sd * len), y + 3, len, .9);
    for (let q = 10; q < len; q += 20) { g.fillStyle = '#5a3a22'; g.fillRect(px + sd * q - 1, y + 2, 2, 5); }
  }
  for (let r = 0; r <= CH / RH + .01; r++) { // bridges where the tracks cross the canal
    const y = r * RH, x = canalAt(y);
    g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(x - 13, y - 3, 28, 10); g.fillStyle = '#6e5238'; g.fillRect(x - 14, y - 5, 28, 10);
    g.strokeStyle = 'rgba(40,28,16,.5)'; g.lineWidth = .7; g.beginPath(); for (let q = x - 12; q < x + 14; q += 3) { g.moveTo(q, y - 5); g.lineTo(q, y + 5); } g.stroke();
    g.fillStyle = '#3a2a1c'; g.fillRect(x - 14, y - 5, 28, 1.2); g.fillRect(x - 14, y + 3.8, 28, 1.2);
    if (SNOW) { g.fillStyle = 'rgba(240,242,244,.55)'; g.fillRect(x - 13, y - 3, 26, 5); }
  }
  }
  if (L.canal2) { path(canal2At, 0, 22, SNOW ? '#bfc4c2' : '#66704a'); path(canal2At, 0, 16, '#5d5a52'); path(canal2At, 0, 12, SNOW ? '#b6c3c6' : P.water); for (let r = 0; r <= CH / RH + .01; r++) { const y = r * RH, x = canal2At(y); g.fillStyle = '#6e5238'; g.fillRect(x - 11, y - 5, 22, 10); g.fillStyle = '#3a2a1c'; g.fillRect(x - 11, y - 5, 22, 1.2); g.fillRect(x - 11, y + 3.8, 22, 1.2); } }
  if (L.rail) {
  // railway with sleepers, the odd goods train (hay, logs, coal)
  path(railAt, 0, 18, SNOW ? '#b0aca4' : '#6e6252'); path(railAt, 0, 9, '#5e4a3a', [2, 2.6]); path(railAt, -3, 1.3, '#2e2c29'); path(railAt, 3, 1.3, '#2e2c29');
  if (R() < .4) {
    const y = 40 + R() * (CH - 150);
    for (let i = 0; i < 5; i++) {
      const yy = y + i * 19, xx = railAt(yy);
      g.fillStyle = 'rgba(18,15,12,.35)'; g.fillRect(xx - 3, yy - 6, 10, 17);
      g.fillStyle = i ? '#5b4636' : '#33302c'; rrect(g, xx - 5, yy - 8, 10, 16, 2); g.fill(); g.strokeStyle = '#1e1b18'; g.lineWidth = 1; g.stroke();
      if (!i) { g.fillStyle = '#8a5a36'; g.beginPath(); g.arc(xx, yy - 4, 3.4, 0, 7); g.fill(); steam(xx, yy - 4); }
      else { g.fillStyle = pick(['#c9ac62', '#6a4a32', '#26231f']); g.fillRect(xx - 3.5, yy - 6, 7, 12); }
    }
  }
  }
  drawAirfields(B, SNOW ? '#c4c0b8' : '#8a7c62', SEA);
  return keepChunk(k, c);
}

// ---------- mountains: terraced cliffs with a canyon river and waterfalls, snow by season, pine forests,
// a railway on the ledges with trestle bridges over the canyon, cable cars, open-pit mines and mining sheds ----------
function hash2(i, j, s) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s, oct = 4) { let t = 0, a = .5, f = 1, m = 0; for (let o = 0; o < oct; o++) { t += a * vnoise(x * f, y * f, s + o * 17); m += a; a *= .5; f *= 2.03; } return t / m; }
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const MSEAS = [ // winter, spring, summer, autumn
  { snow: .2, grass: [205, 209, 210], dirt: [196, 199, 200], rock: [130, 119, 110], cliff: [104, 94, 86], water: [150, 172, 178], tree: '#34443a', treeHi: '#e8eced' },
  { snow: .56, grass: [118, 132, 84], dirt: [142, 126, 102], rock: [130, 117, 102], cliff: [90, 79, 70], water: [62, 96, 102], tree: '#3c5034', treeHi: '#6c8a4c' },
  { snow: .8, grass: [112, 124, 72], dirt: [148, 130, 104], rock: [134, 119, 103], cliff: [92, 81, 72], water: [58, 94, 100], tree: '#364a30', treeHi: '#5f7c44' },
  { snow: .68, grass: [142, 120, 74], dirt: [146, 126, 100], rock: [130, 114, 99], cliff: [90, 79, 70], water: [62, 90, 94], tree: '#3a4632', treeHi: '#b97f3a', larch: true },
];
function* mountainChunk(k) {
  const B = chunkBase(k); B.k = k;
  const { c, g, R, s, Y, WY, steam, pick } = B, SEA = LV.season, P = MSEAS[SEA], SNOW = SEA === 0;
  const L = LV.lay, CWF = L.canyonW;
  const canyonW = wy => steer(180 + L.off + 100 * L.amp * Math.sin(wy / (820 * L.wig) + s) + 34 * Math.sin(wy / 260 + s * 1.7) + 14 * Math.sin(wy / 120 + s * 4.1), wy);
  const RH = 11 * CWF + 4;   // half width of the river
  const railW = L.rail ? wy => steer(180 - L.off * .6 + 138 * Math.sin(wy / (1050 * L.wig) + s * 2 + 1), wy) : () => -999;
  // on lake days the river opens up into wide lakes here and there
  const lakeW = L.lakes ? wy => 70 * smooth(.55, .8, vnoise(wy / 260, 3.3, s + 9)) : () => 0;
  const sd = s * 13 % 1000;
  function height(x, wy) {
    const n = .55 * fbm(x / L.hill + sd, wy / L.hill, s, 3) + .45 * (1 - Math.abs(2 * fbm(x / 95 + sd, wy / 95, s + 5, 3) - 1));   // big massifs + ridges
    const d = Math.max(0, Math.abs(x - canyonW(wy)) - lakeW(wy)), v = smooth(RH + 2, RH + 56 * CWF, d);   // steep canyon walls
    let h = .06 + .94 * (.25 * smooth(40, 190, d) + .75 * n * Math.sqrt(v));
    const t = h * L.terraces, f = t - Math.floor(t); h = (Math.floor(t) + smooth(.55, 1, f)) / L.terraces;   // ledges with steep walls
    const fw = fieldWeight(x, wy); if (fw > 0) h = h + (.4 - h) * fw;                     // flat ground for the airfields
    return h;
  }
  // relief: heights on a grid (2 px), shaded and coloured, then scaled up smoothly
  const CW = 180, CHH = 200, cw = 360 / CW, chh = CH / CHH;
  // one extra row above and below, so neighbouring tiles blend without a seam
  const RW = CW + 1, hs = new Float32Array(RW * (CHH + 3)), hd = new Float32Array(RW * (CHH + 3));
  for (let j = -1; j <= CHH + 1; j++) { if (j % 14 === 0) yield; for (let i = 0; i <= CW; i++) { const x = i * cw, wy = WY(j * chh), h = height(x, wy); hs[(j + 1) * RW + i] = h; hd[(j + 1) * RW + i] = h + .022 * (vnoise(x / 9, wy / 9, 31) - .5) + .011 * (vnoise(x / 4, wy / 4, 32) - .5); } }
  const small = document.createElement('canvas'); small.width = CW; small.height = CHH + 2;
  const sg = small.getContext('2d'), img = sg.createImageData(CW, CHH + 2), px = img.data;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let j = -1; j <= CHH; j++) { if (j % 30 === 0) yield; for (let i = 0; i < CW; i++) {
    const o0 = (j + 1) * RW + i, h = hs[o0], slope = Math.hypot(hs[o0 + 1] - h, hs[o0 + CW + 1] - h) * 60;
    const dx = hd[o0 + 1] - hd[o0], dy = hd[o0 + CW + 1] - hd[o0];
    const x = i * cw, wy = WY(j * chh), d = Math.max(0, Math.abs(x - canyonW(wy)) - lakeW(wy));
    const patch = vnoise(x / 34, wy / 34, 22);
    let col, isSnow = false;
    if (d < RH + 4 && fieldWeight(x, wy) < .5) col = SNOW ? [150, 152, 150] : [84, 76, 66];   // wet bank under the water
    else if (slope > .8) col = mix(P.cliff, P.rock, patch * .6);                          // rock wall
    else if (h > P.snow || (SNOW && patch > .2)) { col = [230, 233, 236]; isSnow = true; }
    else if (h < .28) col = mix(P.grass, P.dirt, patch * .5);
    else col = mix(P.dirt, P.rock, smooth(.25, .75, patch) * .7 + (h - .3) * .5);
    // light from the top left
    // light from the top left; snow uses the smooth shape (less grain), deep ground gets darker
    const sx = hs[o0 + 1] - h, sy2 = hs[o0 + CW + 1] - h;
    let light = isSnow ? 1.02 - (sx + sy2) * 16 - (dx + dy) * 4 : 1 - (dx + dy) * 22;
    light *= .86 + .22 * Math.min(1, h + .1);
    light = Math.max(isSnow ? .74 : .52, Math.min(1.16, light));
    const o = ((j + 1) * CW + i) * 4;
    px[o] = col[0] * light; px[o + 1] = col[1] * light; px[o + 2] = (col[2] + (isSnow ? 8 : 0)) * light; px[o + 3] = 255;
  } }
  yield;
  sg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(small, 0, 1, CW, CHH, 0, 0, 360, CH);
  // ---- chunky rock: lots of lumps, each lit from the top left with a shadow below ----
  {
    const hq = (x, y) => { const i = Math.max(0, Math.min(CW - 1, Math.round(x / cw))), j = Math.max(0, Math.min(CHH - 1, Math.round(y / chh))); return hs[(j + 1) * RW + i]; };
    for (let n = 0; n < 1500; n++) {
      if (n % 500 === 0) yield;
      const x = R() * 360, y = R() * CH, wy = WY(y), h = hq(x, y);
      if (fieldWeight(x, wy) > 0 || Math.abs(x - canyonW(wy)) < RH + lakeW(wy) + 3 || (h < .28 && !SNOW)) continue;
      const r = 2.2 + R() * 4.5, rot = R() * 3;
      const onSnow = SNOW || h > P.snow; g.fillStyle = onSnow ? 'rgba(60,70,90,.07)' : 'rgba(22,16,10,.18)'; g.beginPath(); g.ellipse(x + r * .35, y + r * .45, r, r * .75, rot, 0, 7); g.fill();
      g.fillStyle = SNOW || h > P.snow ? 'rgba(255,255,255,.28)' : 'rgba(255,240,220,.1)'; g.beginPath(); g.ellipse(x - r * .25, y - r * .3, r * .7, r * .5, rot, 0, 7); g.fill();
    }
    // the canyon gets darker the deeper you look into it
    const halfA = y => RH + lakeW(WY(y)), cxA = y => canyonW(WY(y));
    for (const [grow, a] of [[34, .08], [20, .1], [10, .12]]) { g.beginPath(); for (let y = -12; y <= CH + 12; y += 4) g.lineTo(cxA(y) - halfA(y) - grow, y); for (let y = CH + 12; y >= -12; y -= 4) g.lineTo(cxA(y) + halfA(y) + grow, y); g.closePath(); g.fillStyle = `rgba(16,12,9,${a})`; g.fill(); }
  }
  // ---- the river and its lakes: smooth water with stone banks, ripples, rapids; ice with cracks in winter ----
  {
    const half = y => RH + lakeW(WY(y)), cx = y => canyonW(WY(y));
    const band = (grow, fill) => { g.beginPath(); for (let y = -12; y <= CH + 12; y += 4) g.lineTo(cx(y) - half(y) - grow, y); for (let y = CH + 12; y >= -12; y -= 4) g.lineTo(cx(y) + half(y) + grow, y); g.closePath(); g.fillStyle = fill; g.fill(); };
    const wc = P.water, rgb = (c, k = 1, a = 1) => `rgba(${c[0] * k | 0},${c[1] * k | 0},${c[2] * k | 0},${a})`;
    band(4, SNOW ? 'rgba(120,118,112,.55)' : 'rgba(46,40,34,.55)');                 // stony bank
    if (SNOW) {
      band(0, '#c6d2d6'); band(-3, '#d4dee1');
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .8;                       // cracks in the ice
      for (let i = 0; i < 14; i++) { const y = R() * CH, x0 = cx(y) + (R() - .5) * half(y) * 1.4; g.beginPath(); g.moveTo(x0, y); let x = x0, yy = y; for (let q = 0; q < 4; q++) { x += (R() - .5) * 10; yy += 3 + R() * 6; g.lineTo(x, yy); } g.stroke(); }
      for (let i = 0; i < 6; i++) { const y = R() * CH; g.fillStyle = 'rgba(245,247,248,.7)'; g.beginPath(); g.ellipse(cx(y) + (R() - .5) * half(y), y, 4 + R() * 8, 2 + R() * 3, R(), 0, 7); g.fill(); }
    } else {
      band(0, rgb(wc)); band(-Math.max(2, 3 * CWF), rgb(wc, .82));                       // shallows and the deeper middle
      g.strokeStyle = 'rgba(210,225,222,.28)'; g.lineWidth = 1;                         // ripples
      for (let y = 3; y < CH; y += 7) { const w = half(y), x = cx(y) + Math.sin(WY(y) * .37) * w * .55; g.beginPath(); g.moveTo(x - 3, y); g.quadraticCurveTo(x, y - 1.6, x + 3, y); g.stroke(); }
      // rapids: white water across the river here and there
      for (let y = 0, last = -99; y < CH; y += 3) { const r = vnoise(WY(y) / 110, 7.7, s + 3); if (r > .82 && lakeW(WY(y)) < 4 && y - last > 60) { last = y; const w = half(y), x0 = cx(y);
          // a waterfall: a white step across the river, a pool of foam below and rising mist
          g.fillStyle = 'rgba(20,16,12,.35)'; g.fillRect(x0 - w - 3, y - 3, w * 2 + 6, 4);
          for (let q = 0; q < 3; q++) { g.fillStyle = `rgba(242,248,246,${.85 - q * .22})`; g.fillRect(x0 - w, y + q * 3, w * 2, 3); }
          g.fillStyle = 'rgba(240,246,244,.5)'; for (let q = 0; q < 14; q++) { g.beginPath(); g.arc(x0 + (R() - .5) * w * 1.8, y + 10 + R() * 8, 1 + R() * 2, 0, 7); g.fill(); }
          steam(x0, y + 12); steam(x0 + (R() - .5) * w, y + 6); }
        if (r > .68 && lakeW(WY(y)) < 4) { const w = half(y); g.strokeStyle = `rgba(240,246,244,${(r - .68) * 2.2})`; g.lineWidth = 1.3; g.beginPath(); for (let x = -w + 1; x < w - 1; x += 3) { g.moveTo(cx(y) + x, y + Math.sin(x + y) * 1.2); g.lineTo(cx(y) + x + 2, y - 1); } g.stroke(); } }
      g.strokeStyle = 'rgba(235,242,240,.35)'; g.lineWidth = 1;                         // foam along the banks
      for (const sd2 of [-1, 1]) { g.beginPath(); for (let y = -12; y <= CH + 12; y += 4) g.lineTo(cx(y) + sd2 * (half(y) - 1.2), y); g.stroke(); }
    }
  }
  // ---- steel truss bridges spanning the canyon ----
  for (let tries = 0; tries < 2; tries++) {
    if (R() > .45) continue;
    const y = 30 + R() * (CH - 60), wy = WY(y), c0 = canyonW(wy), hw = RH + lakeW(wy) + 30, ang = (R() - .5) * .5;
    if (fieldWeight(c0, wy) > 0 || lakeW(wy) > 20) continue;
    g.save(); g.translate(c0, y); g.rotate(ang);
    g.fillStyle = 'rgba(14,11,8,.35)'; g.fillRect(-hw + 10, 10, hw * 2, 10);                        // shadow far below in the canyon
    g.fillStyle = '#3a2e22'; g.fillRect(-hw, -5, hw * 2, 10);
    g.strokeStyle = '#6e5232'; g.lineWidth = 1.6; g.strokeRect(-hw, -5, hw * 2, 10);
    g.strokeStyle = '#8a6a42'; g.lineWidth = 1; g.beginPath(); for (let x = -hw; x < hw; x += 8) { g.moveTo(x, -5); g.lineTo(x + 8, 5); g.moveTo(x + 8, -5); g.lineTo(x, 5); } g.stroke();
    g.fillStyle = '#26201a'; for (const e of [-hw, hw - 6]) g.fillRect(e, -8, 6, 16);                // abutments
    g.restore();
    // a dusty track leading off both ends
    g.strokeStyle = SNOW ? 'rgba(200,198,192,.8)' : 'rgba(120,100,76,.75)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
    for (const sd2 of [-1, 1]) { const ex = c0 + sd2 * hw * Math.cos(ang), ey = y + sd2 * hw * Math.sin(ang); g.moveTo(ex, ey); g.quadraticCurveTo(ex + sd2 * 20, ey + 10, ex + sd2 * 34, ey + 30 * (R() - .5)); }
    g.stroke();
  }
  // rock texture strokes on the cliffs
  g.strokeStyle = 'rgba(30,24,20,.13)'; g.lineWidth = 1; g.beginPath();
  for (let n = 0; n < 1600; n++) { const i = Math.floor(R() * CW), j = Math.floor(R() * CHH), h = hs[(j + 1) * RW + i], sl = Math.hypot(hs[(j + 1) * RW + i + 1] - h, hs[(j + 2) * RW + i] - h) * 60; if (sl > .8) { const x = i * cw, y = j * chh; g.moveTo(x, y); g.lineTo(x + (R() - .5) * 3, y + 3 + R() * 3); } }
  g.stroke();
  const hAt = (x, y) => { const i = Math.max(0, Math.min(CW - 1, Math.round(x / cw))), j = Math.max(0, Math.min(CHH - 1, Math.round(y / chh))); const h = hs[(j + 1) * RW + i]; return { h, sl: Math.hypot(hs[(j + 1) * RW + i + 1] - h, hs[(j + 2) * RW + i] - h) * 60 }; };
  const nearCanyon = (x, y, d) => Math.abs(x - canyonW(WY(y))) < d + lakeW(WY(y));
  yield;

  // pine forests on the lower terraces (larches turn orange in autumn, snow on the tips in winter)
  for (let n = 0, nn = 800 * L.forest; n < nn; n++) {
    const x = R() * 360, y = R() * CH, q = hAt(x, y);
    if (q.sl > .6 || q.h > (SNOW ? .5 : P.snow - .12) || q.h < .2 || nearCanyon(x, y, 18) || fieldWeight(x, WY(y)) > 0 || vnoise(x / 40 + 5, WY(y) / 40, s + 3) < .45) continue;
    const r = 3 + R() * 2.4;
    g.fillStyle = 'rgba(15,14,12,.35)'; g.beginPath(); g.arc(x + r * .6, y + r * .7, r, 0, 7); g.fill();
    g.fillStyle = P.larch && R() < .35 ? '#9a6a30' : P.tree; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .785, rr2 = i % 2 ? r * .62 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill();
    g.fillStyle = SNOW ? P.treeHi : (P.larch && R() < .3 ? '#c48a42' : P.treeHi); g.beginPath(); g.arc(x - r * .2, y - r * .2, r * .35, 0, 7); g.fill();
  }
  yield;
  // open-pit mine: stepped rings dug into a terrace, a crane and a cart track
  if (R() < .35) {
    const x = 50 + R() * 260, y = 60 + R() * (CH - 120);
    if (!nearCanyon(x, y, 70) && fieldWeight(x, WY(y)) === 0 && Math.abs(x - railW(WY(y))) > 50) {
      for (let r = 34, i = 0; r > 6; r -= 7, i++) { g.fillStyle = `rgb(${120 - i * 12},${100 - i * 10},${78 - i * 8})`; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,22,16,.45)'; g.lineWidth = 1.2; g.stroke(); }
      if (SNOW) { g.strokeStyle = 'rgba(240,242,244,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 34, 27, 0, 3.4, 6); g.stroke(); }
      const a = R() * 6.28; g.strokeStyle = 'rgba(18,15,12,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 22 + 3, y + 3); g.lineTo(x + 22 + Math.cos(a) * 24 + 3, y + Math.sin(a) * 24 + 3); g.stroke();
      g.strokeStyle = '#7a5a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 22, y); g.lineTo(x + 22 + Math.cos(a) * 24, y + Math.sin(a) * 24); g.stroke();
      g.fillStyle = '#5a4632'; g.fillRect(x + 18, y - 4, 8, 8); g.strokeStyle = '#2b1a0f'; g.lineWidth = 1; g.strokeRect(x + 18, y - 4, 8, 8); steam(x + 22, y - 2);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#2b2622'; g.fillRect(x - 10 + i * 6, y + 6 - i * 3, 4, 3); }
    }
  }
  // mining sheds and workshops with verdigris and rusty roofs, steaming chimneys
  for (let n = 0; n < 34; n++) {
    const x = 20 + R() * 320, y = 20 + R() * (CH - 40), q = hAt(x, y), w = 16 + R() * 22, h = 12 + R() * 14;
    if (q.sl > .4 || nearCanyon(x, y, 34) || fieldWeight(x, WY(y)) > 0 || Math.abs(x - railW(WY(y))) < 24 || hAt(x + w, y + h).sl > .4) continue;
    g.fillStyle = 'rgba(15,14,12,.38)'; g.fillRect(x + 3, y + 3, w, h);
    const green = R() < .5;
    g.fillStyle = green ? '#5b7a70' : pick(['#7a4a36', '#6e4636', '#5a4a3e']); g.fillRect(x, y, w, h);
    g.strokeStyle = green ? 'rgba(38,58,52,.6)' : 'rgba(50,26,18,.5)'; g.lineWidth = .8; g.beginPath(); for (let qx = x + 3; qx < x + w; qx += 3) { g.moveTo(qx, y + 1); g.lineTo(qx, y + h - 1); } g.stroke();
    g.fillStyle = 'rgba(255,240,220,.14)'; g.fillRect(x, y, w, h / 2);
    g.strokeStyle = '#1e1a16'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
    if (SNOW) snowCap(g, R, x, y, w, h);
    if (R() < .7) { g.fillStyle = '#2f2a24'; g.beginPath(); g.arc(x + w - 4, y + 4, 2.2, 0, 7); g.fill(); steam(x + w - 4, y + 4); }
    if (R() < .4) { g.fillStyle = '#8a5a36'; g.fillRect(x - 10, y + h / 2 - 1.5, 10, 3); g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(x - 12, y + h / 2, 4, 0, 7); g.fill(); }
    // a copper pipe from the works down to the river now and then
    if (R() < .14) { const rx = canyonW(WY(y + h / 2)), tx = rx + (x < rx ? -1 : 1) * (RH + 1); if (Math.abs(tx - x) < 120) { g.strokeStyle = 'rgba(14,11,8,.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x + w / 2 + 2, y + h + 2); g.lineTo(x + w / 2 + 2, y + h + 14); g.lineTo(tx + 2, y + h + 14); g.stroke(); g.strokeStyle = '#8a5a36'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(x + w / 2, y + h); g.lineTo(x + w / 2, y + h + 12); g.lineTo(tx, y + h + 12); g.stroke(); g.strokeStyle = '#c08a5a'; g.lineWidth = 1.2; g.stroke(); for (let q = Math.min(x + w / 2, tx) + 10; q < Math.max(x + w / 2, tx); q += 18) { g.fillStyle = '#5a3a22'; g.fillRect(q, y + h + 9, 2.5, 6); } } }
    // a lattice crane beside it
    if (R() < .25) { const bx = x + w + 6, by = y + h * .5, a = R() * 6.28, len = 22 + R() * 16; g.fillStyle = '#2a2018'; g.fillRect(bx - 3, by - 3, 6, 6); g.strokeStyle = 'rgba(14,11,8,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx + 4, by + 5); g.lineTo(bx + 4 + Math.cos(a) * len, by + 5 + Math.sin(a) * len); g.stroke(); g.save(); g.translate(bx, by); g.rotate(a); g.strokeStyle = '#7a5a2e'; g.lineWidth = 1; g.strokeRect(0, -2, len, 4); g.beginPath(); for (let q = 0; q < len; q += 4) { g.moveTo(q, -2); g.lineTo(q + 4, 2); } g.stroke(); g.fillStyle = '#3a2a1c'; g.fillRect(len - 2, 2, 3, 5); g.restore(); }
  }
  if (L.rail) {
  // railway on the ledges; over the canyon it runs on a timber trestle
  const path = (fx, off, w, col, dash) => { g.beginPath(); for (let y = -10; y <= CH + 10; y += 6) { const x = fx(WY(y)) + off; y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  for (let y = -6; y <= CH + 6; y += 3) { // trestle where the track is over the canyon
    const wy = WY(y), x = railW(wy);
    if (Math.abs(x - canyonW(wy)) < 34) { g.fillStyle = 'rgba(15,14,12,.35)'; g.fillRect(x - 6 + 14, y + 10, 12, 3); g.fillStyle = '#4a3624'; g.fillRect(x - 8, y, 16, 3.2); g.strokeStyle = '#2b1e14'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y + 3); g.moveTo(x + 8, y); g.lineTo(x - 8, y + 3); g.stroke(); }
  }
  path(railW, 0, 14, SNOW ? 'rgba(200,198,192,.9)' : 'rgba(110,98,82,.9)');
  path(railW, 0, 9, '#5e4a3a', [2, 2.6]); path(railW, -3, 1.3, '#2e2c29'); path(railW, 3, 1.3, '#2e2c29');
  if (R() < .45) {
    const y = 30 + R() * (CH - 140);
    for (let i = 0; i < 6; i++) {
      const yy = y + i * 18, xx = railW(WY(yy));
      g.fillStyle = 'rgba(15,14,12,.35)'; g.fillRect(xx - 3, yy - 6, 10, 16);
      g.fillStyle = i ? '#4f3e30' : '#2f2c28'; rrect(g, xx - 5, yy - 8, 10, 15, 2); g.fill(); g.strokeStyle = '#1e1b18'; g.lineWidth = 1; g.stroke();
      if (!i) { g.fillStyle = '#8a5a36'; g.beginPath(); g.arc(xx, yy - 4, 3.4, 0, 7); g.fill(); steam(xx, yy - 4); }
      else { g.fillStyle = SNOW ? '#d8dadb' : '#26231f'; g.beginPath(); g.ellipse(xx, yy - 1, 3.4, 5, 0, 0, 7); g.fill(); }
    }
  }
  }
  // cable car across the canyon: two lattice towers, the rope and a couple of gondolas
  if (R() < .55) {
    const y1 = 40 + R() * (CH - 80), cx = canyonW(WY(y1)), x1 = cx - 60 - R() * 40, x2 = cx + 60 + R() * 40, y2 = y1 + (R() - .5) * 80;
    if (fieldWeight(x1, WY(y1)) === 0 && fieldWeight(x2, WY(y2)) === 0) {
      g.strokeStyle = 'rgba(15,14,12,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x1 + 10, y1 + 12); g.lineTo(x2 + 10, y2 + 12); g.stroke();
      g.strokeStyle = '#26231f'; g.lineWidth = .9; g.beginPath(); g.moveTo(x1, y1 - 1.5); g.lineTo(x2, y2 - 1.5); g.moveTo(x1, y1 + 1.5); g.lineTo(x2, y2 + 1.5); g.stroke();
      for (const t of [.3, .68]) { const gx = x1 + (x2 - x1) * t, gy = y1 + (y2 - y1) * t + (t < .5 ? -1.5 : 1.5); g.fillStyle = 'rgba(15,14,12,.35)'; g.fillRect(gx + 6, gy + 8, 6, 5); g.fillStyle = '#6a4a32'; g.fillRect(gx - 3, gy - 2.5, 6, 5); g.strokeStyle = '#1e1b18'; g.lineWidth = .7; g.strokeRect(gx - 3, gy - 2.5, 6, 5); }
      for (const [x, y] of [[x1, y1], [x2, y2]]) { g.fillStyle = 'rgba(15,14,12,.35)'; g.fillRect(x - 2, y - 2, 12, 12); g.strokeStyle = '#3a2a1c'; g.lineWidth = 1.2; g.strokeRect(x - 5, y - 5, 10, 10); g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); g.fillStyle = '#8a5a36'; g.fillRect(x - 2, y - 2, 4, 4); }
    }
  }
  drawAirfields(B, SNOW ? '#c4c2bc' : '#8a7e6c', SEA);
  return keepChunk(k, c);
}

// ---------- town ----------
function cityChunk(k) {
  let c = document.createElement('canvas'); c.width = Math.round(360 * S * DPR); c.height = Math.round(CH * S * DPR);
  c.em = [];
  const g = c.getContext('2d'); g.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  const R = rng((LV.seed + 7) * 1000 + k * 31 + 5000), y0 = k * CH, s = LV.seed;
  const Y = wy => CH - (wy - y0), WY = y => y0 + CH - y;
  const L = LV.lay; ROW = L.row;
  const canalAt = L.canal ? y => steer(riverX(WY(y), s), WY(y)) : () => -999, railAt = L.rail ? y => steer(roadX(WY(y), s), WY(y)) : () => -999;
  const free = (x, y, d) => Math.abs(x - canalAt(y)) > d * .5 + 18 && Math.abs(x - railAt(y)) > d * .5 + 14;   // canal and tracks are drawn on top, so lots may reach under them
  const steam = (x, y) => c.em.push({ x, wy: WY(y) });
  const pick = a => a[Math.floor(R() * a.length)];
  const SEA = LV.season, SNOW = SEA === 0, SP = SEAS[SEA];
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
  if (SNOW) { g.fillStyle = 'rgba(232,235,238,.42)'; g.fillRect(0, 0, 360, CH); for (let i = 0; i < 26; i++) smudge(R() * 360, R() * CH, 8 + R() * 20, 'rgba(245,247,248,.55)'); }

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
    if (SNOW) snowCap(g, R, x, y, w, h);
    roofDetail(x, y, w, h, true);
  }
  function roofRust(x, y, w, h) {
    shade(x, y, w, h);
    g.fillStyle = pick(['#7a4a36', '#6e4636', '#835241']); rrect(g, x, y, w, h, 1.5); g.fill();
    g.strokeStyle = 'rgba(50,26,18,.5)'; g.lineWidth = .8; g.beginPath(); for (let q = y + 3; q < y + h; q += 3) { g.moveTo(x + 1, q); g.lineTo(x + w - 1, q); } g.stroke();
    g.fillStyle = 'rgba(255,220,190,.12)'; g.fillRect(x, y, w, h / 2);
    g.strokeStyle = '#9a6048'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + 2, y + h / 2); g.lineTo(x + w - 2, y + h / 2); g.stroke();
    g.strokeStyle = '#2e1b13'; g.lineWidth = 1; rrect(g, x, y, w, h, 1.5); g.stroke();
    if (SNOW) snowCap(g, R, x, y, w, h);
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
  lots.forEach((l, i) => { l[1] *= L.mix[i]; });   // the day's own mix: more factories, more houses, more coal…
  const lotTot = lots.reduce((a, l) => a + l[1], 0);
  const pickLot = () => { let r = R() * lotTot; for (const [f, wt] of lots) if ((r -= wt) <= 0) return f; return roofRust; };

  // ---- city blocks: rows between the cross streets, random widths ----
  const blocks = [];
  for (let r = 0; r < CH / ROW - .01; r++) {
    const by = r * ROW + ST / 2, bh = ROW - ST;
    for (let x = ST / 2 - R() * 50; x < 360;) {
      const w = (64 + R() * 70) * L.size; blocks.push({ x, y: by, w, h: bh }); x += w + ST;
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
    // a little park now and then: lawn, gravel paths, trees and a fountain
    if (L.parks && R() < .16 && free(cx, cy, b.w / 3)) {
      g.fillStyle = SNOW ? '#d4d7d6' : SP.grass; rrect(g, b.x + 3, b.y + 3, b.w - 6, b.h - 6, 5); g.fill();
      g.strokeStyle = SNOW ? '#b8b5ae' : '#9a8f7c'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x + 4, cy); g.lineTo(b.x + b.w - 4, cy); g.moveTo(cx, b.y + 4); g.lineTo(cx, b.y + b.h - 4); g.stroke();
      for (let t = 0; t < b.w * b.h / 500; t++) { const tx = b.x + 9 + R() * (b.w - 18), ty = b.y + 9 + R() * (b.h - 18); if (Math.abs(tx - cx) > 6 && Math.abs(ty - cy) > 6) treeBlob(g, R, tx, ty, 3.5 + R() * 2.5, SP, SEA); }
      g.fillStyle = '#8a8275'; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill(); g.fillStyle = SNOW ? '#c6d1d3' : '#4b5355'; g.beginPath(); g.arc(cx, cy, 5.5, 0, 7); g.fill(); g.fillStyle = '#9a7a48'; g.beginPath(); g.arc(cx, cy, 1.8, 0, 7); g.fill();
      continue;
    }
    if (R() < L.gears && free(cx, cy, b.w / 2)) {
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
    if (R() < .35) { const tx = b.x + 8 + R() * (b.w - 16), ty = b.y + 8 + R() * (b.h - 16); if (free(tx, ty, 6)) for (let j = 0; j < 1 + R() * 3; j++) treeBlob(g, R, tx + j * 7, ty + (R() - .5) * 4, 3.5 + R() * 2, SP, SEA); }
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

  if (SEA === 3 || SEA === 1) for (let i = 0; i < 160; i++) { const x = R() * 360, y = R() * CH; g.fillStyle = SEA === 3 ? pick(['#9a6a30', '#7a4a26', '#b08040']) : 'rgba(226,196,200,.8)'; g.fillRect(x, y, 1.6, 1.2); }
  if (L.canal) {
  // ---- canal: stone walls, olive water, moored boats, bridges at the cross streets ----
  const canal = (w, col) => { g.beginPath(); for (let y = -10; y <= CH + 10; y += 8) { const x = canalAt(y); y === -10 ? g.moveTo(x, y) : g.lineTo(x, y); } g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  canal(42, '#7c7468'); canal(36, '#4a443c');
  if (SNOW) { canal(32, '#9fadb1'); canal(26, '#b4c1c4'); canal(14, '#c6d1d3'); } else { canal(32, '#3d4334'); canal(26, '#454b3b'); canal(14, '#4c5342'); }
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

  }
  if (L.rail) {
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
// a little white light that blinks (each one on its own beat), drawn in the current transform
// its colour shows the enemy's shield (see SHIELD_COL); set blinkCol before drawing an enemy
let blinkCol = '#ffffff';
function blink(x, y, ph) { if ((time * 1.6 + ph) % 1 > .28) return; ctx.globalAlpha = .4; ctx.fillStyle = blinkCol; ctx.beginPath(); ctx.arc(x, y, blinkCol === '#ffffff' ? 4 : 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = blinkCol === '#ffffff' ? '#fff' : blinkCol; ctx.beginPath(); ctx.arc(x, y, blinkCol === '#ffffff' ? 1.4 : 1.8, 0, 7); ctx.fill(); }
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
  blink(-14, -1, e.prop * .3); blink(14, -1, e.prop * .3 + .5); ctx.restore();
}
// kamikaze: black-and-red striped dart with a warhead nose; blinks red while it takes aim
function drawKami(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
  const fl = e.flash > 0; ctx.lineJoin = 'round'; ctx.strokeStyle = '#140c0a'; ctx.lineWidth = 1;
  if (e.mode === 'aim' && Math.sin(e.t * 40) > 0) { ctx.fillStyle = 'rgba(255,60,40,.35)'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); }
  ctx.fillStyle = fl ? '#fff' : '#2b2522'; ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(11, -4); ctx.lineTo(3, -3); ctx.lineTo(2, -10); ctx.lineTo(-2, -10); ctx.lineTo(-3, -3); ctx.lineTo(-11, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#b8281c'; for (const x of [-8, 6]) ctx.fillRect(x, -4, 2, 3);
  ctx.fillRect(-2, 0, 4, 2.4); ctx.fillRect(-2, 4.5, 4, 2.4);
  ctx.fillStyle = '#c9a04a'; ctx.beginPath(); ctx.arc(0, 11, 2.6, 0, 7); ctx.fill(); ctx.stroke();
  if (e.mode === 'dive') { ctx.fillStyle = 'rgba(255,170,60,.85)'; ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(0, -15 - Math.random() * 5); ctx.lineTo(2, -10); ctx.closePath(); ctx.fill(); }
  blink(-9, -3, .2); blink(9, -3, .7);
  ctx.restore();
}
// red hornet ace: slim dart with swept wings and a brass nose
function drawHornet(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.PI);
  const fl = e.flash > 0; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 1;
  ctx.fillStyle = fl ? '#fff' : '#9e2b1e';
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(14, 4); ctx.lineTo(4, 3); ctx.lineTo(3, 10); ctx.lineTo(-3, 10); ctx.lineTo(-4, 3); ctx.lineTo(-14, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fl ? '#fff' : '#d9a441'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(3, -6); ctx.lineTo(-3, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2a1410'; ctx.fillRect(-1, -4, 2, 9);
  ctx.strokeStyle = '#f0d9a0'; ctx.beginPath(); ctx.moveTo(-10, 3); ctx.lineTo(-5, 1); ctx.moveTo(10, 3); ctx.lineTo(5, 1); ctx.stroke();
  ctx.fillStyle = 'rgba(230,226,215,.45)'; ctx.beginPath(); ctx.ellipse(0, -13, 7, 1.4, 0, 0, 7); ctx.fill();
  blink(-13, 4, e.prop * .3); blink(13, 4, e.prop * .3 + .5);
  ctx.restore();
}
// ironclad bomber: riveted grey hull, four propellers, bomb bay
function drawIron(e) {
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = e.flash > 0; ctx.strokeStyle = '#1e1d1b'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
  ctx.fillStyle = fl ? '#fff' : '#55524c'; ctx.beginPath(); ctx.moveTo(-30, -4); ctx.lineTo(30, -4); ctx.lineTo(26, 6); ctx.lineTo(-26, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  const g2 = ctx.createLinearGradient(-9, 0, 9, 0); g2.addColorStop(0, '#45423d'); g2.addColorStop(.5, fl ? '#fff' : '#87827a'); g2.addColorStop(1, '#3e3b37');
  ctx.fillStyle = g2; rr(-9, -24, 18, 46, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9a7a48'; for (let y = -18; y <= 16; y += 6) for (const x of [-6, 6]) { ctx.beginPath(); ctx.arc(x, y, .9, 0, 7); ctx.fill(); }
  for (let x = -26; x <= 26; x += 6) { ctx.beginPath(); ctx.arc(x, 1, .8, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#2b2724'; rr(-4, 2, 8, 12, 2); ctx.fill();
  ctx.fillStyle = '#c8d4d2'; ctx.beginPath(); ctx.arc(0, -16, 2.6, 0, 7); ctx.fill();
  for (const x of [-22, -12, 12, 22]) { ctx.save(); ctx.translate(x, 8); ctx.fillStyle = 'rgba(230,226,215,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 1.6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,32,24,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); const a = e.prop + x; ctx.moveTo(-Math.cos(a) * 6, 0); ctx.lineTo(Math.cos(a) * 6, 0); ctx.stroke(); ctx.restore(); }
  blink(-30, -2, 0); blink(30, -2, .5);
  ctx.restore();
}
// dreadnought: a flying battleship – long hull, smoke stacks and three turrets
function drawDread(e) {
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = e.flash > 0; ctx.strokeStyle = '#1c1b19'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
  const g3 = ctx.createLinearGradient(-24, 0, 24, 0); g3.addColorStop(0, '#3d3a35'); g3.addColorStop(.5, fl ? '#fff' : '#7a756c'); g3.addColorStop(1, '#34312d');
  ctx.fillStyle = g3; ctx.beginPath(); ctx.moveTo(0, 52); ctx.quadraticCurveTo(26, 30, 24, -20); ctx.quadraticCurveTo(20, -44, 0, -50); ctx.quadraticCurveTo(-20, -44, -24, -20); ctx.quadraticCurveTo(-26, 30, 0, 52); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 2; ctx.beginPath(); for (const y of [-30, -10, 10, 30]) { const w = y > 20 ? 16 : 22; ctx.moveTo(-w, y); ctx.lineTo(w, y); } ctx.stroke();
  ctx.fillStyle = '#2b2724'; for (const x of [-9, 9]) { rr(x - 4, -36, 8, 12, 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(80,76,70,.45)'; for (const x of [-9, 9]) { ctx.beginPath(); ctx.arc(x + Math.sin(time * 3 + x) * 2, -42 - (time * 20 % 10), 5, 0, 7); ctx.fill(); }
  for (const [x, y] of [[-14, -10], [0, 10], [14, -10]]) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = fl ? '#fff' : '#7d6232'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b2116'; ctx.lineWidth = 1; ctx.stroke();
    ctx.rotate(P ? Math.atan2(P.y - e.y - y, P.x - e.x - x) : Math.PI / 2); ctx.fillStyle = '#3a3530'; ctx.fillRect(2, -1.8, 10, 3.6); ctx.restore();
  }
  ctx.fillStyle = '#c8d4d2'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-12 + i * 8, 34, 1.4, 0, 7); ctx.fill(); }
  blink(-24, 0, 0); blink(24, 0, .5); blink(0, 50, .25);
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
  blink(0, 9, e.lp ??= Math.random()); ctx.restore();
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
  ctx.rotate(-e.aim); blink(-9, -9, e.x * .01); blink(9, 9, e.x * .01 + .5);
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
  blink(0, 0, e.bob); ctx.restore();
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
  blink(0, 36, e.x * .01); blink(-14, 0, e.x * .01 + .33); blink(14, 0, e.x * .01 + .66); ctx.restore();
}
// clockwork bat: leathery wings flapping fast, brass body, red eyes
function drawBat(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.PI + clamp((e.dx || 0) * .006, -.5, .5));
  const fl = e.flash > 0, f = Math.sin(time * 26 + e.ph); ctx.lineJoin = 'round'; ctx.strokeStyle = '#140f0c'; ctx.lineWidth = .9;
  for (const sd of [-1, 1]) {
    ctx.fillStyle = fl ? '#fff' : '#3a2e28'; ctx.beginPath(); ctx.moveTo(0, -1);
    ctx.lineTo(sd * 6, -4 - f * 2); ctx.lineTo(sd * 12, -2 - f * 4); ctx.lineTo(sd * 10, 2 - f); ctx.lineTo(sd * 7, 0); ctx.lineTo(sd * 5, 3); ctx.lineTo(sd * 2, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,130,90,.6)'; ctx.beginPath(); ctx.moveTo(sd * 2, -1); ctx.lineTo(sd * 11, -2 - f * 4); ctx.stroke(); ctx.strokeStyle = '#140f0c';
  }
  ctx.fillStyle = fl ? '#fff' : '#8a6a3a'; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 4.2, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff4a2a'; for (const x of [-1, 1]) { ctx.beginPath(); ctx.arc(x, -3.4, .7, 0, 7); ctx.fill(); }
  blink(0, 2, e.ph); ctx.restore();
}
// sky mine: spiked iron ball hanging from a little patched balloon
function drawMine(e) {
  const b = Math.sin(time * 2 + e.ph) * 1.5;
  ctx.save(); ctx.translate(e.x, e.y + b);
  const fl = e.flash > 0; ctx.strokeStyle = '#1a1714'; ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(40,32,24,.8)'; ctx.beginPath(); ctx.moveTo(-3, -13); ctx.lineTo(-2, -7); ctx.moveTo(3, -13); ctx.lineTo(2, -7); ctx.stroke(); ctx.strokeStyle = '#1a1714';
  ctx.fillStyle = fl ? '#fff' : '#9a8a6a'; ctx.beginPath(); ctx.ellipse(0, -18, 6.5, 5.5, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(-2, -20, 2, 0, 7); ctx.fill();
  ctx.save(); ctx.rotate(time * .8 + e.ph);
  ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .785; ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5); } ctx.stroke();
  ctx.fillStyle = '#9a7a48'; for (let i = 0; i < 8; i++) { const a = i * .785; ctx.beginPath(); ctx.arc(Math.cos(a) * 10.5, Math.sin(a) * 10.5, 1.2, 0, 7); ctx.fill(); }
  ctx.restore();
  const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7.5); g.addColorStop(0, fl ? '#fff' : '#6a6560'); g.addColorStop(1, fl ? '#fff' : '#2e2b28');
  ctx.fillStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-7.5, 0); ctx.lineTo(7.5, 0); ctx.stroke();
  blink(0, 0, e.ph); ctx.restore();
}
// steam tank: riveted olive hull on clattering treads, a boiler stack and a stubby cannon
function drawTank(e, y) {
  ctx.save(); ctx.translate(e.x, y);
  ctx.fillStyle = 'rgba(15,13,10,.3)'; ctx.fillRect(-12, -11, 30, 26);
  ctx.rotate(e.vx < 0 ? Math.PI : 0);
  const fl = e.flash > 0; ctx.strokeStyle = '#1f1c16'; ctx.lineWidth = 1;
  for (const sd of [-1, 1]) {
    ctx.fillStyle = '#2b2824'; ctx.fillRect(-14, sd * 9 - 3.5, 28, 7); ctx.strokeRect(-14, sd * 9 - 3.5, 28, 7);
    ctx.strokeStyle = '#55504a'; ctx.beginPath(); for (let x = -13 + (e.tread % 4); x < 14; x += 4) { ctx.moveTo(x, sd * 9 - 3.5); ctx.lineTo(x, sd * 9 + 3.5); } ctx.stroke(); ctx.strokeStyle = '#1f1c16';
  }
  ctx.fillStyle = fl ? '#fff' : '#6a6440'; rr(-12, -7, 24, 14, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9a7a48'; for (const x of [-9, -3, 3, 9]) for (const yy of [-5, 5]) { ctx.beginPath(); ctx.arc(x, yy, .8, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#2b2724'; ctx.beginPath(); ctx.arc(-9, 0, 2.6, 0, 7); ctx.fill(); ctx.stroke();
  ctx.rotate(e.vx < 0 ? -Math.PI : 0); ctx.rotate(e.aim);
  ctx.fillStyle = '#3e3a34'; ctx.fillRect(2, -2, 13, 4); ctx.strokeRect(2, -2, 13, 4); ctx.fillStyle = '#9a7a48'; ctx.fillRect(13, -2.6, 3, 5.2);
  ctx.fillStyle = fl ? '#fff' : '#7d6232'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.rotate(-e.aim); blink(e.vx < 0 ? 12 : -12, 0, e.x * .02);
  ctx.restore();
}
// twin-boom gunship: two slim hulls joined by a wing, a gun pod in the middle and a pusher prop
function drawSweep(e) {
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.vx < 0 ? Math.PI / 2 : -Math.PI / 2);
  const fl = e.flash > 0; ctx.lineJoin = 'round'; ctx.strokeStyle = '#141c1c'; ctx.lineWidth = 1;
  ctx.fillStyle = fl ? '#fff' : '#4f6a66'; ctx.beginPath(); ctx.moveTo(-17, -2); ctx.lineTo(17, -2); ctx.lineTo(15, 4); ctx.lineTo(-15, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const x of [-8, 8]) { ctx.fillStyle = fl ? '#fff' : '#3c5450'; rr(x - 2.4, -10, 4.8, 24, 2.4); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9a7a48'; ctx.fillRect(x - 2.4, 9, 4.8, 1.6); }
  ctx.fillStyle = fl ? '#fff' : '#7d6232'; ctx.fillRect(-11, 12, 22, 2.4); ctx.strokeRect(-11, 12, 22, 2.4);
  ctx.fillStyle = fl ? '#fff' : '#2f3c3a'; rr(-3.4, -12, 6.8, 14, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8d4d2'; ctx.beginPath(); ctx.arc(0, -8, 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(230,226,215,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, 6, 1.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,28,.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-Math.cos(e.prop) * 6, 4); ctx.lineTo(Math.cos(e.prop) * 6, 4); ctx.stroke();
  blink(-17, 1, .1); blink(17, 1, .6); ctx.restore();
}
// drone carrier: a broad airship with a flight deck on its back and a hangar door at the nose
function drawCarrier(e) {
  shadow(e.x + 24, e.y + 30, 30, 40, .2);
  ctx.save(); ctx.translate(e.x, e.y);
  const fl = e.flash > 0; ctx.strokeStyle = '#1e1c19'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 30, -6); ctx.fillStyle = '#4a4540'; rr(-3, -8, 6, 16, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(230,226,215,.35)'; ctx.beginPath(); ctx.ellipse(0, -10, 8, 1.8, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,32,24,.7)'; ctx.beginPath(); ctx.moveTo(-Math.cos(e.prop + sd) * 8, -10); ctx.lineTo(Math.cos(e.prop + sd) * 8, -10); ctx.stroke(); ctx.restore(); }
  const g = ctx.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, '#4c463e'); g.addColorStop(.5, fl ? '#fff' : '#958c7e'); g.addColorStop(1, '#433e37');
  ctx.strokeStyle = '#1e1c19'; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 26, 40, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2b2824'; rr(-9, -34, 18, 62, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(240,235,220,.7)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 24); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = 2; ctx.beginPath(); for (const y of [-24, 24]) { const w = 26 * Math.sqrt(1 - (y / 40) ** 2); ctx.moveTo(-w, y); ctx.lineTo(-9, y); ctx.moveTo(9, y); ctx.lineTo(w, y); } ctx.stroke();
  ctx.fillStyle = e.door > 0 ? '#ffcf7a' : '#3a3530'; rr(-6, 28, 12, 6, 2); ctx.fill(); ctx.strokeStyle = '#1e1c19'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#c8d4d2'; for (const y of [-14, 0, 14]) for (const x of [-17, 17]) { ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 7); ctx.fill(); }
  blink(-26, 0, 0); blink(26, 0, .5); blink(0, -40, .25); ctx.restore();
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
  boom(e.x, y, e.k === 'kami' ? 1.4 : e.k === 'dread' ? 3.4 : e.k === 'iron' ? 2.4 : e.k === 'zep' ? 2.2 : e.k === 'carrier' ? 2.8 : e.k === 'mine' ? 2 : e.k === 'turret' || e.k === 'tank' ? 1.3 : e.k === 'bat' ? .6 : .9, !!e.ground);
  // a sky mine's blast hurts everything around it – Birdy included – and can set off the next mine
  if (e.k === 'mine') {
    fx.push({ k: 'ring', x: e.x, y, r: 55, life: .4, max: .4, col: '#ffd27a', grow: true });
    if (state === 'play' && Math.hypot(P.x - e.x, P.y - y) < 55) hurt(26 * LV.dmgx);
    for (const o of ents) if (o !== e && !o.dead && !o.ground && o.sy !== undefined && Math.hypot(o.x - e.x, o.sy - y) < 60) damage(o, 4, o.sy, o.x, o.sy);
  }
  if (e.k === 'iron' || e.k === 'dread' || e.k === 'carrier') { items.push({ k: 'can', x: e.x - 14, wy: dist + BASE() - y, bob: 0 }); items.push({ k: 'shield', x: e.x + 14, wy: dist + BASE() - y, bob: 1 }); if (e.k === 'dread') { boom(e.x - 24, y - 10, 1.6); boom(e.x + 24, y + 12, 1.6); } }
  dropGears(e.x, y, e.gears, e.ground);
  if (e.k === 'zep') items.push({ k: 'shield', x: e.x, wy: dist + BASE() - y, bob: 0 });
}
function crash(why) {
  if (state !== 'play' && state !== 'outro') return;
  state = 'crash'; crashT = 0; crashWhy = why; P.propOn = why !== 'fuel' && P.propOn; P.spin = 0;
  $('pauseBtn').hidden = true; sfx('hit'); if (why === 'fuel') engineOn(false);
}

// ---------- boss machines: the last day of every month ends with one of twelve machines ----------
// The level's waves stop about halfway, then the month's machine arrives. It has a health bar, smokes
// more and more as it gets hurt, and only when it goes down does the landing field come up.
const BOSS_NAMES = {
  de: ['Der Uhrwerk-Käfer', 'Die Dampf-Qualle', 'Die Libellen-Königin', 'Das Zahnrad-Fort', 'Der Kessel-Krake', 'Der Zwillings-Träger', 'Die Eisen-Eule', 'Der Himmels-Express', 'Die Donner-Orgel', 'Der Frost-Brecher', 'Der Uhrwerk-Drache', 'Die Große Maschine'],
  en: ['The Clockwork Beetle', 'The Steam Jellyfish', 'The Dragonfly Queen', 'The Cog Fortress', 'The Boiler Kraken', 'The Twin Carrier', 'The Iron Owl', 'The Sky Express', 'The Thunder Organ', 'The Frost Crusher', 'The Clockwork Dragon', 'The Great Engine'],
};
// a point (and heading) a given distance back along a recorded path
function along(tr, d) {
  let i = 0, acc = 0;
  while (i < tr.length - 1) { const s2 = Math.hypot(tr[i + 1][0] - tr[i][0], tr[i + 1][1] - tr[i][1]); if (acc + s2 >= d) { const u = s2 ? (d - acc) / s2 : 0; const x = tr[i][0] + (tr[i + 1][0] - tr[i][0]) * u, y = tr[i][1] + (tr[i + 1][1] - tr[i][1]) * u; return [x, y, Math.atan2(tr[i][1] - tr[i + 1][1], tr[i][0] - tr[i + 1][0]) - Math.PI / 2]; } acc += s2; i++; }
  const l = tr[tr.length - 1], k = tr[Math.max(0, tr.length - 2)]; return [l[0], l[1], Math.atan2(k[1] - l[1], k[0] - l[0]) - Math.PI / 2 || 0];
}
function pushTrail(B) { const t0 = B.trail[0]; if (!t0 || Math.hypot(t0[0] - B.x, t0[1] - B.y) >= 2) { B.trail.unshift([B.x, B.y]); if (B.trail.length > 320) B.trail.pop(); } }
const isBossDay = n => { const { m, d } = levelDate(n); return d === MDAYS[m]; };
let boss = null, bossBanner = 0, bossBannerName = '';

// --- drawing helpers for the big machines ---
function lg(x0, y0, x1, y1, cols) { const g = ctx.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; }
function rg(x, y, r0, r1, cols) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); return g; }
const BRASS = ['#e2b866', '#a77a33', '#5e3f16'], COPPER = ['#d49a68', '#9a5f36', '#4e2c16'], IRON = ['#9a968e', '#5e5b56', '#2e2c29'];
function bgear(x, y, r, n, rot, cols = BRASS) {
  ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * 6.283, q = i % 2 ? r * .8 : r, w = .5 / n * 3.1; ctx.lineTo(x + Math.cos(a - w) * q, y + Math.sin(a - w) * q); ctx.lineTo(x + Math.cos(a + w) * q, y + Math.sin(a + w) * q); }
  ctx.closePath(); ctx.fillStyle = rg(x - r * .3, y - r * .3, r * .1, r, cols); ctx.fill(); ctx.strokeStyle = '#24180c'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#2a2016'; ctx.beginPath(); ctx.arc(x, y, r * .55, 0, 7); ctx.fill();
  ctx.strokeStyle = cols[1]; ctx.lineWidth = Math.max(1.5, r * .13); ctx.beginPath(); for (let a = rot; a < rot + 6.28; a += 1.047) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * .58, y + Math.sin(a) * r * .58); } ctx.stroke();
  ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(x, y, Math.max(1.5, r * .18), 0, 7); ctx.fill();
}
function lens(x, y, r, col = '#ff5a2a', pulse = 1) {
  ctx.fillStyle = `rgba(255,90,40,${.22 * pulse})`; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#20160e'; ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, 7); ctx.fill();
  ctx.fillStyle = rg(x - r * .3, y - r * .3, 0, r, ['#ffe0a0', col, '#5a1408']); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function rivets(pts) { for (const [x, y] of pts) { ctx.fillStyle = '#3a2810'; ctx.beginPath(); ctx.arc(x + .4, y + .4, 1.4, 0, 7); ctx.fill(); ctx.fillStyle = '#f0d08a'; ctx.beginPath(); ctx.arc(x - .2, y - .2, .9, 0, 7); ctx.fill(); } }
function propBlur(x, y, r, a) { ctx.fillStyle = 'rgba(230,224,210,.3)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(40,32,20,.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
function hull(path, cols, x0, y0, x1, y1) { path(); ctx.fillStyle = lg(x0, y0, x1, y1, cols); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1.4; ctx.stroke(); }

// --- shooting helpers ---
const toP = (x, y) => Math.atan2(P.y - y, P.x - x);
// boss shots fly faster, more so every month
function bshot(x, y, a, v, big) { v *= boss ? 1.18 + boss.i * .025 : 1; eb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, big }); }
function fan(x, y, n, spread, v, a = toP(x, y), big) { for (let j = 0; j < n; j++) bshot(x, y, a + (n === 1 ? 0 : (j / (n - 1) - .5) * spread), v, big); }
function ring(x, y, n, v, rot = 0, big) { for (let j = 0; j < n; j++) bshot(x, y, rot + j / n * 6.283, v, big); }
function rocket(x, y, a, v) { eb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, big: true, home: 2.4, rocket: true }); }

// Each machine: hp factor, where it hovers, hit circles, smoke points, how it moves and attacks, how it looks.
// All numbers grow with i (0 = March … 11 = February) so every month's machine is harder than the last.
const BOSSES = [
  { // 0 March – the Clockwork Beetle: a brass beetle with a turning gear on its back; aimed fans, now and then a ring
    hp: 1, hits: B => [[B.x, B.y, 44], [B.x, B.y + 38, 22]], smoke: [[-20, -10], [20, -10], [0, 20]],
    move(B, dt) {
      // every few seconds it lowers its head and charges down at Birdy, then scuttles back up
      B.ch = (B.ch || 0) + dt; const c = B.ch % 6.5;
      if (c < 4.6) { B.x += (180 + Math.sin(B.t * 1.1) * 100 - B.x) * Math.min(1, dt * 3); B.y += (B.ty - B.y) * Math.min(1, dt * 3); B.tx = P.x; }
      else if (c < 5.4) { B.x += (B.tx - B.x) * Math.min(1, dt * 4); B.y += (H * .62 - B.y) * Math.min(1, dt * 3.2); }
    },
    attack(B, ev) { if (ev('fan', 1.5)) fan(B.x, B.y + 48, 5, .8, 155); if (ev('ring', 3.2)) ring(B.x, B.y, 12, 115, B.t); if (ev('mand', .9)) for (const s of [-1, 1]) fan(B.x + s * 10, B.y + 52, 1, 0, 190); },
    draw(B) {
      const { x, y, t } = B;
      ctx.strokeStyle = '#2a1e10'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let s = -1; s <= 1; s += 2) for (let l = 0; l < 3; l++) { const a = Math.sin(t * 8 + l * 2 + (s > 0 ? 1 : 0)) * .25, bx = x + s * 30, by = y - 16 + l * 18; ctx.beginPath(); ctx.moveTo(bx, by); const kx = bx + s * 22, ky = by - 6 + a * 20; ctx.lineTo(kx, ky); ctx.lineTo(kx + s * 12, ky + 14); ctx.stroke(); }
      hull(() => { ctx.beginPath(); ctx.ellipse(x, y + 40, 20, 16, 0, 0, 7); }, IRON, x - 20, y + 24, x + 20, y + 56);
      for (const s of [-1, 1]) { ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + s * 8, y + 52); ctx.quadraticCurveTo(x + s * 18, y + 64, x + s * 6 + Math.sin(t * 5) * s * 3, y + 70); ctx.stroke(); }
      hull(() => { ctx.beginPath(); ctx.ellipse(x, y, 40, 48, 0, 0, 7); }, BRASS, x - 40, y, x + 40, y);
      ctx.strokeStyle = '#3a2810'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 48); ctx.lineTo(x, y + 48); ctx.stroke();
      bgear(x, y - 6, 22, 12, t * 1.5, COPPER);
      lens(x - 9, y + 44, 3.5); lens(x + 9, y + 44, 3.5);
      rivets([[x - 30, y - 20], [x + 30, y - 20], [x - 34, y + 10], [x + 34, y + 10], [x - 24, y + 34], [x + 24, y + 34]]);
    },
  },
  { // 1 April – the Steam Jellyfish: a riveted dome with wriggling pipe tentacles; turning rings, dripping tentacles
    ty: 175, hp: 1.1, hits: B => [[B.x, B.y, 50]], smoke: [[-25, -15], [25, -10], [0, -30]],
    move(B) { B.x = 180 + Math.sin(B.t * .5) * 70; B.y = B.ty + Math.sin(B.t * 1.3) * 14; },
    attack(B, ev) { if (ev('ring', 2.3)) ring(B.x, B.y, 12, 105, B.t * .7); if (ev('drip', .55)) { const j = Math.floor(Math.random() * 6), a = (j / 5 - .5) * 2.2 + Math.PI / 2; bshot(B.x + Math.cos(a) * 70, B.y + Math.sin(a) * 70, Math.PI / 2, 120); } },
    draw(B) {
      const { x, y, t } = B;
      for (let j = 0; j < 6; j++) { const a0 = (j / 5 - .5) * 2.2 + Math.PI / 2; ctx.strokeStyle = '#4e2c16'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); let px = x + Math.cos(a0) * 40, py = y + Math.sin(a0) * 40; ctx.moveTo(px, py); for (let s = 1; s <= 5; s++) { const a = a0 + Math.sin(t * 3 + j + s * .8) * .25; px += Math.cos(a) * 8; py += Math.sin(a) * 8; ctx.lineTo(px, py); } ctx.stroke(); ctx.strokeStyle = '#c08a5a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#9a5f36'; ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fill(); }
      ctx.fillStyle = rg(x - 15, y - 15, 5, 52, ['#d8cfbf', '#8f877a', '#3e3a34']); ctx.beginPath(); ctx.arc(x, y, 48, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(40,30,20,.5)'; ctx.lineWidth = 1.2; for (let a = 0; a < 6.28; a += .52) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); ctx.lineTo(x + Math.cos(a) * 48, y + Math.sin(a) * 48); ctx.stroke(); }
      ctx.strokeStyle = '#a77a33'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.stroke();
      bgear(x, y, 14, 10, -t * 2, COPPER);
      for (let a = 0; a < 6.28; a += .785) lens(x + Math.cos(a + t * .4) * 34, y + Math.sin(a + t * .4) * 34, 2.4, '#ffb04a', .6);
    },
  },
  { // 2 May – the Dragonfly Queen: a long clockwork dragonfly with four huge wings; sends out ornithopters, aimed bursts, dives
    hp: 1.2, hits: B => [[B.x, B.y - 30, 16], [B.x, B.y, 18], [B.x, B.y + 28, 14], [B.x, B.y + 50, 10]], smoke: [[0, -20], [0, 10], [0, 40]],
    move(B) { const dive = Math.max(0, Math.sin(B.t * .45)) ** 6; B.x = 180 + Math.sin(B.t * .9) * 100; B.y = B.ty + dive * 170; },
    attack(B, ev) { if (ev('burst', 1.3)) fan(B.x, B.y + 40, 2, .14, 175); if (ev('kids', 5.5)) { for (const s of [-1, 1]) ents.push(fighter(B.x + s * 50, B.y, 1)); } },
    draw(B) {
      const { x, y, t } = B, f = Math.sin(t * 30);
      for (const [wy, len] of [[-22, 84], [-4, 72]]) for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y + wy); ctx.scale(s, 1); ctx.rotate(f * .12 - .06); ctx.fillStyle = 'rgba(210,205,190,.5)'; ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(6, -4); ctx.quadraticCurveTo(len * .6, -18, len, -3); ctx.quadraticCurveTo(len * .6, 10, 6, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (let q = .2; q < 1; q += .2) { ctx.moveTo(len * q, -12 * Math.sin(q * 3.1) - 1); ctx.lineTo(len * q + 4, 8 * Math.sin(q * 3.1)); } ctx.moveTo(8, 0); ctx.lineTo(len - 2, -2); ctx.stroke(); ctx.restore(); }
      for (let s = 0; s < 6; s++) { const sy = y + 8 + s * 9; hull(() => { ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 2 + s * .5) * s * .6, sy, 8 - s * .6, 5.5, 0, 0, 7); }, s % 2 ? IRON : BRASS, x - 8, sy, x + 8, sy); }
      hull(() => { ctx.beginPath(); ctx.ellipse(x, y - 12, 15, 22, 0, 0, 7); }, BRASS, x - 15, y, x + 15, y);
      bgear(x, y - 10, 9, 9, t * 3, COPPER);
      ctx.fillStyle = '#3a2a16'; ctx.beginPath(); ctx.arc(x, y - 36, 12, 0, 7); ctx.fill();
      lens(x - 6, y - 38, 5, '#ff5a2a'); lens(x + 6, y - 38, 5, '#ff5a2a');
    },
  },
  { // 3 June – the Cog Fortress: a giant turning gear with four guns on its rim; spirals of shots
    ty: 190, hp: 1.3, hits: B => [[B.x, B.y, 62]], smoke: [[-30, -30], [30, -20], [-20, 30], [25, 30]],
    move(B) { B.x = 180 + Math.sin(B.t * .35) * 50; B.rot = (B.rot || 0) + .016 * (1 + B.i * .05); },
    attack(B, ev) { if (ev('spiral', .2)) for (let j = 0; j < 4; j++) { const a = B.rot + j * 1.5708; bshot(B.x + Math.cos(a) * 58, B.y + Math.sin(a) * 58, a, 115); } if (ev('aim', 2.6)) fan(B.x, B.y, 5, .7, 140); },
    draw(B) {
      const { x, y } = B, r = B.rot || 0;
      bgear(x, y, 64, 24, r, IRON);
      ctx.fillStyle = lg(x - 40, y - 40, x + 40, y + 40, BRASS); ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.stroke();
      for (let j = 0; j < 4; j++) { const a = r + j * 1.5708, gx = x + Math.cos(a) * 52, gy = y + Math.sin(a) * 52; ctx.save(); ctx.translate(gx, gy); ctx.rotate(a); ctx.fillStyle = '#2e2a26'; ctx.fillRect(0, -3.5, 16, 7); ctx.fillStyle = '#a77a33'; ctx.fillRect(12, -4.5, 4, 9); ctx.restore(); ctx.fillStyle = lg(gx - 9, gy - 9, gx + 9, gy + 9, COPPER); ctx.beginPath(); ctx.arc(gx, gy, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.stroke(); }
      bgear(x, y, 18, 12, -r * 2, COPPER); lens(x, y, 6, '#ff5a2a', .8 + .2 * Math.sin(B.t * 6));
      rivets(Array.from({ length: 12 }, (_, j) => [x + Math.cos(j * .5236) * 30, y + Math.sin(j * .5236) * 30]));
    },
  },
  { // 4 July – the Boiler Kraken: a round boiler with eight swinging claw arms; sweeping fans from the claws
    ty: 185, hp: 1.45, hits: B => [[B.x, B.y, 44]].concat(B.claws || []), smoke: [[-20, -20], [20, -20], [0, 25]],
    move(B) { B.x = 180 + Math.sin(B.t * .6) * 80; B.y = B.ty + Math.sin(B.t * .9) * 18; },
    attack(B, ev) { if (ev('claw', .9)) { const c = (B.claws || [])[Math.floor(Math.random() * (B.claws || []).length)]; if (c) fan(c[0], c[1], 3, .35, 150); } if (ev('sweep', 4)) { for (let j = 0; j < 9; j++) setTimeout(() => boss === B && bshot(B.x, B.y + 40, Math.PI / 2 + (j / 8 - .5) * 1.8, 150), j * 70); } },
    draw(B) {
      const { x, y, t } = B; B.claws = [];
      for (let j = 0; j < 8; j++) { const a0 = j / 8 * 6.283 + .2; let px = x + Math.cos(a0) * 38, py = y + Math.sin(a0) * 38; const segs = []; for (let s = 0; s < 5; s++) { const a = a0 + Math.sin(t * 2.2 + j * .9 + s * .6) * .45; px += Math.cos(a) * 11; py += Math.sin(a) * 11; segs.push([px, py]); }
        ctx.strokeStyle = '#2a1e12'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a0) * 38, y + Math.sin(a0) * 38); for (const [qx, qy] of segs) ctx.lineTo(qx, qy); ctx.stroke(); ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 3; ctx.stroke();
        const [cx, cy] = segs[4]; B.claws.push([cx, cy, 8]); ctx.fillStyle = lg(cx - 6, cy - 6, cx + 6, cy + 6, IRON); ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = rg(x - 14, y - 14, 4, 46, COPPER); ctx.beginPath(); ctx.arc(x, y, 42, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = '#5e3f16'; ctx.lineWidth = 3; for (const r of [30, 18]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
      rivets(Array.from({ length: 14 }, (_, j) => [x + Math.cos(j * .449) * 37, y + Math.sin(j * .449) * 37]));
      ctx.fillStyle = '#20160e'; ctx.beginPath(); ctx.arc(x, y - 4, 10, 0, 7); ctx.fill(); lens(x - 9, y + 12, 5); lens(x + 9, y + 12, 5);
    },
  },
  { // 5 August – the Twin Carrier: two airships joined by a bridge; broadsides from both, copters launched
    ty: 200, hp: 1.6, hits: B => [[B.x - 52, B.y - 20, 24], [B.x - 52, B.y + 20, 24], [B.x + 52, B.y - 20, 24], [B.x + 52, B.y + 20, 24], [B.x, B.y, 18]], smoke: [[-52, -10], [52, -10], [-52, 25], [52, 25]],
    move(B) { B.x = 180 + Math.sin(B.t * .45) * 45; },
    attack(B, ev) { if (ev('broad', 1.5)) { const s = (B.side = -(B.side || 1)); for (let j = 0; j < 5; j++) bshot(B.x + s * 52, B.y - 30 + j * 15, Math.PI / 2 + s * .5, 130); } if (ev('aim', 2.2)) { fan(B.x - 52, B.y + 52, 2, .2, 165); fan(B.x + 52, B.y + 52, 2, .2, 165); } if (ev('copter', 6.5)) for (const s of [-1, 1]) ents.push({ k: 'gyro', x: B.x + s * 52, y: B.y + 40, vx: s * 70, vy: 30, hp: 2, r: 10, rot: 0, fire: 1, gears: 2 }); },
    draw(B) {
      const { x, y, t } = B;
      ctx.fillStyle = lg(x - 40, y - 8, x + 40, y + 8, IRON); ctx.fillRect(x - 40, y - 10, 80, 20); ctx.strokeStyle = '#1e150c'; ctx.strokeRect(x - 40, y - 10, 80, 20);
      ctx.strokeStyle = 'rgba(30,22,14,.6)'; ctx.beginPath(); for (let q = x - 36; q < x + 40; q += 8) { ctx.moveTo(q, y - 10); ctx.lineTo(q + 8, y + 10); } ctx.stroke();
      for (const s of [-1, 1]) { const cx = x + s * 52;
        propBlur(cx, y - 52, 12, t * 30 * s);
        hull(() => { ctx.beginPath(); ctx.ellipse(cx, y, 26, 54, 0, 0, 7); }, ['#5e5850', '#b7ad9c', '#4a443c'], cx - 26, y, cx + 26, y);
        ctx.strokeStyle = '#a77a33'; ctx.lineWidth = 2.5; ctx.beginPath(); for (const q of [-34, -12, 12, 34]) { const w = 26 * Math.sqrt(1 - (q / 54) ** 2); ctx.moveTo(cx - w, y + q); ctx.quadraticCurveTo(cx, y + q + 4, cx + w, y + q); } ctx.stroke();
        ctx.fillStyle = '#3a2a1c'; rr(cx - 7, y - 16, 14, 34, 3); ctx.fill(); for (let q = 0; q < 4; q++) lens(cx, y - 10 + q * 8, 2, '#ffb04a', .4);
        for (const f of [-1, 1]) { ctx.fillStyle = '#4a443c'; ctx.beginPath(); ctx.moveTo(cx + f * 6, y + 42); ctx.lineTo(cx + f * 22, y + 62); ctx.lineTo(cx + f * 5, y + 58); ctx.closePath(); ctx.fill(); }
      }
      bgear(x, y, 9, 9, t * 2, COPPER);
    },
  },
  { // 6 September – the Iron Owl: spread iron wings, two great lenses; double bolts, sweeping eye beams, swoops
    ty: 185, hp: 1.75, hits: B => [[B.x, B.y, 36], [B.x - 60, B.y - 6, 22], [B.x + 60, B.y - 6, 22]], smoke: [[-50, -5], [50, -5], [0, 20]],
    move(B) { const sw = Math.max(0, Math.sin(B.t * .4 - 1)) ** 8; B.x = 180 + Math.sin(B.t * .8) * 70; B.y = B.ty + sw * 200; },
    attack(B, ev) {
      if (ev('eyes', 1.1)) { for (const s of [-1, 1]) fan(B.x + s * 12, B.y - 6, 1, 0, 185); }
      B.beam = (B.beam || 0) - B.dt; if (ev('beamOn', 5.5)) B.beam = 1.4;
      if (B.beam > 0 && ev('beam', .06)) { const a = Math.PI / 2 + Math.sin(B.t * 2.6) * .9; for (const s of [-1, 1]) bshot(B.x + s * 12, B.y - 6, a, 230); }
    },
    draw(B) {
      const { x, y, t } = B, flap = Math.sin(t * 3) * .06;
      for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + s * 22, y - 8); ctx.scale(s, 1); ctx.rotate(flap);
        for (let f = 0; f < 6; f++) { ctx.fillStyle = lg(0, 0, 80, 0, f % 2 ? IRON : ['#7a746a', '#4e4a44', '#2e2c29']); ctx.beginPath(); ctx.moveTo(0, -10 + f * 4); ctx.lineTo(78 - f * 6, -4 + f * 7); ctx.lineTo(70 - f * 8, 4 + f * 7); ctx.lineTo(0, 4 + f * 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.restore(); }
      hull(() => { ctx.beginPath(); ctx.ellipse(x, y + 4, 30, 40, 0, 0, 7); }, IRON, x - 30, y, x + 30, y);
      ctx.strokeStyle = 'rgba(200,190,170,.35)'; ctx.lineWidth = 1; for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(x, y + 14 + q * 5, 14 - q, .3, 2.84); ctx.stroke(); }
      for (const s of [-1, 1]) { ctx.fillStyle = '#5e5b56'; ctx.beginPath(); ctx.moveTo(x + s * 10, y - 26); ctx.lineTo(x + s * 26, y - 46); ctx.lineTo(x + s * 22, y - 22); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      for (const s of [-1, 1]) { ctx.fillStyle = lg(x + s * 12 - 13, y - 19, x + s * 12 + 13, y + 7, BRASS); ctx.beginPath(); ctx.arc(x + s * 12, y - 6, 13, 0, 7); ctx.fill(); ctx.stroke(); lens(x + s * 12, y - 6, 8, B.beam > 0 ? '#ffe08a' : '#ff5a2a', 1 + (B.beam > 0 ? 1 : 0)); }
      ctx.fillStyle = '#a77a33'; ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x + 4, y + 6); ctx.lineTo(x, y + 16); ctx.closePath(); ctx.fill();
    },
  },
  { // 7 October – the Sky Express: a flying locomotive pulling gun wagons along a snaking track in the air
    hp: 1.9, hits: B => (B.cars || []).map(c => [c[0], c[1], 20]), smoke: [[0, 0]],
    move(B) { B.trail = B.trail || []; B.x = 180 + Math.sin(B.t * .9) * 110; B.y = B.ty + Math.sin(B.t * 1.8) * 30; pushTrail(B); },
    attack(B, ev) { if (ev('loco', 1.6)) fan(B.x, B.y + 24, 5, .9, 150, Math.PI / 2); for (let j = 1; j < (B.cars || []).length; j++) if (ev('car' + j, 2.2 + j * .3)) { const c = B.cars[j]; fan(c[0], c[1], 1, 0, 160); } },
    draw(B) {
      const tr = B.trail || [[B.x, B.y]]; B.cars = [];
      for (let j = 4; j >= 0; j--) { const p = j ? along(tr, j * 44) : [B.x, B.y, along(tr, 4)[2]], a = p[2]; B.cars[j] = [p[0], p[1]];
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a);
        if (j === 0) { hull(() => { rr(-15, -26, 30, 52, 6); }, IRON, -15, 0, 15, 0); ctx.fillStyle = lg(-11, 0, 11, 0, COPPER); rr(-11, -6, 22, 30, 10); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.stroke(); ctx.fillStyle = '#1e1a16'; ctx.beginPath(); ctx.arc(0, 16, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#a77a33'; ctx.fillRect(-15, 22, 30, 5); lens(-8, 26, 2.6, '#ffd07a'); lens(8, 26, 2.6, '#ffd07a'); propBlur(0, -30, 14, B.t * 30); }
        else { hull(() => { rr(-14, -18, 28, 36, 4); }, j % 2 ? ['#6e4a32', '#5a3a26', '#2e1c12'] : IRON, -14, 0, 14, 0); ctx.fillStyle = '#2e2a26'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#a77a33'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); rivets([[-10, -14], [10, -14], [-10, 14], [10, 14]]); }
        ctx.restore();
        if (j === 0 && Math.random() < .5) fx.push({ k: 'smoke', x: p[0], y: p[1] + 14, vx: rand(-10, 10), vy: rand(40, 70), r: rand(3, 5), life: 1, max: 1, dark: true });
      }
    },
  },
  { // 8 November – the Thunder Organ: a hull carrying a row of brass pipes that thunder out volleys in waves
    ty: 200, hp: 2.05, hits: B => [[B.x, B.y + 10, 46], [B.x - 70, B.y, 24], [B.x + 70, B.y, 24]], smoke: [[-60, -10], [60, -10], [0, 20]],
    move(B) { B.x = 180 + Math.sin(B.t * .5) * 40; },
    attack(B, ev) {
      if (ev('wave', 3)) for (let j = 0; j < 9; j++) setTimeout(() => { if (boss !== B) return; const px = B.x - 80 + j * 20; fan(px, B.y + 34, 2, .25, 140, Math.PI / 2); }, j * 120);
      if (ev('chord', 4.4)) setTimeout(() => boss === B && ring(B.x, B.y, 16, 100, B.t, true), 300);
      if (ev('aim', 1.4)) fan(B.x, B.y + 30, 3, .3, 170);
    },
    draw(B) {
      const { x, y, t } = B;
      hull(() => { rr(x - 96, y - 6, 192, 40, 10); }, ['#6e4a32', '#4a3022', '#22160e'], x, y - 6, x, y + 34);
      for (let j = 0; j < 9; j++) { const px = x - 80 + j * 20, len = 46 + Math.abs(4 - j) * -6 + 24, beat = Math.max(0, Math.sin(t * 6 - j * .5)) * 3; ctx.fillStyle = lg(px - 7, 0, px + 7, 0, BRASS); rr(px - 7, y - len + 6 - beat, 14, len, 4); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#20160e'; ctx.beginPath(); ctx.ellipse(px, y - len + 10 - beat, 5, 2.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#20160e'; ctx.fillRect(px - 4, y + 12, 8, 6); }
      rivets(Array.from({ length: 10 }, (_, j) => [x - 90 + j * 20, y + 28]));
      bgear(x - 70, y + 14, 12, 10, t * 2, COPPER); bgear(x + 70, y + 14, 12, 10, -t * 2, COPPER);
      lens(x, y + 16, 7, '#ff5a2a', .8 + .2 * Math.sin(t * 8));
    },
  },
  { // 9 December – the Frost Crusher: an ice-breaker hull with a turning drill; homing rockets, shards of ice
    ty: 180, hp: 2.2, hits: B => [[B.x, B.y, 48], [B.x, B.y + 52, 18]], smoke: [[-30, -20], [30, -20], [0, 10]],
    move(B) { B.x = 180 + Math.sin(B.t * .55) * 85; B.y = B.ty + Math.sin(B.t * .8) * 15; },
    attack(B, ev) { if (ev('rk', 3)) for (const s of [-1, 1]) rocket(B.x + s * 40, B.y - 10, Math.PI / 2 + s * .6, 95); if (ev('shard', 1.25)) fan(B.x, B.y + 60, 7, 1.2, 135, Math.PI / 2); },
    draw(B) {
      const { x, y, t } = B;
      hull(() => { ctx.beginPath(); ctx.moveTo(x - 46, y - 50); ctx.lineTo(x + 46, y - 50); ctx.lineTo(x + 50, y + 20); ctx.lineTo(x + 20, y + 44); ctx.lineTo(x - 20, y + 44); ctx.lineTo(x - 50, y + 20); ctx.closePath(); }, ['#c8d2d6', '#6e7a80', '#2e3438'], x - 50, y, x + 50, y);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); for (let q = -40; q <= 40; q += 10) { ctx.moveTo(x + q, y - 48); ctx.lineTo(x + q * .9, y + 18); } ctx.stroke();
      ctx.save(); ctx.translate(x, y + 54); ctx.rotate(t * 12); for (let j = 0; j < 4; j++) { ctx.rotate(1.5708); ctx.fillStyle = j % 2 ? '#9aa6ac' : '#5e686e'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -5); ctx.lineTo(16, 5); ctx.closePath(); ctx.fill(); } ctx.restore();
      ctx.fillStyle = lg(x - 12, y + 40, x + 12, y + 60, IRON); ctx.beginPath(); ctx.moveTo(x - 12, y + 42); ctx.lineTo(x + 12, y + 42); ctx.lineTo(x, y + 72); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.stroke();
      for (const s of [-1, 1]) { ctx.fillStyle = '#2e3438'; rr(x + s * 40 - 6, y - 30, 12, 26, 4); ctx.fill(); ctx.fillStyle = '#c0301e'; ctx.fillRect(x + s * 40 - 3, y - 32, 6, 5); }
      bgear(x, y - 18, 15, 12, t * 2, IRON);
      for (const s of [-1, 1]) lens(x + s * 18, y + 18, 4, '#7ad0ff');
    },
  },
  { // 10 January – the Clockwork Dragon: a serpent of brass segments with clockwork wings; fire breath, tail spikes
    hp: 2.4, hits: B => (B.segs || []).slice(0, 7).map((s, j) => [s[0], s[1], j ? 15 : 20]), smoke: [[0, 0]],
    move(B) { B.trail = B.trail || []; B.x = 180 + Math.sin(B.t * .8) * 115 + Math.sin(B.t * 2.1) * 20; B.y = B.ty + Math.sin(B.t * 1.1) * 45; pushTrail(B); },
    attack(B, ev) {
      B.breath = (B.breath || 0) - B.dt; if (ev('breathOn', 4)) B.breath = 1.2;
      if (B.breath > 0 && ev('fire', .07)) bshot(B.x, B.y + 18, toP(B.x, B.y) + (Math.random() - .5) * .6, 170 + Math.random() * 40);
      if (ev('tail', 2.4)) { const s = (B.segs || [])[9]; if (s) ring(s[0], s[1], 10, 110, B.t); }
    },
    draw(B) {
      const tr = B.trail || [[B.x, B.y]], { t } = B; B.segs = [];
      for (let j = 10; j >= 0; j--) { const p = j ? along(tr, j * 21) : [B.x, B.y, along(tr, 4)[2]], a = p[2]; B.segs[j] = p;
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a);
        if (j === 2) for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(Math.sin(t * 5) * .15); ctx.fillStyle = 'rgba(160,140,110,.55)'; ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(62, -24); ctx.lineTo(54, -4); ctx.lineTo(60, 10); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(60, -22); ctx.moveTo(10, 2); ctx.lineTo(54, -2); ctx.stroke(); ctx.restore(); }
        const r = j ? 15 - j * .8 : 19;
        if (j === 0) { hull(() => { ctx.beginPath(); ctx.moveTo(-16, -14); ctx.lineTo(16, -14); ctx.lineTo(12, 18); ctx.lineTo(0, 30); ctx.lineTo(-12, 18); ctx.closePath(); }, BRASS, -16, 0, 16, 0); for (const s of [-1, 1]) { ctx.fillStyle = '#5e3f16'; ctx.beginPath(); ctx.moveTo(s * 10, -12); ctx.lineTo(s * 20, -30); ctx.lineTo(s * 14, -10); ctx.fill(); } lens(-7, 6, 3.5, B.breath > 0 ? '#ffe08a' : '#ff5a2a'); lens(7, 6, 3.5, B.breath > 0 ? '#ffe08a' : '#ff5a2a'); }
        else { hull(() => { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); }, j % 2 ? BRASS : COPPER, -r, -r, r, r); ctx.fillStyle = '#3a2a16'; ctx.beginPath(); ctx.moveTo(-4, -r); ctx.lineTo(0, -r - 7); ctx.lineTo(4, -r); ctx.fill(); bgear(0, 0, r * .5, 8, t * 3 * (j % 2 ? 1 : -1), IRON); }
        ctx.restore(); }
    },
  },
  { // 11 February – the Great Engine: a vast round flying works with six cannons, a turning ring and a burning core; three phases
    ty: 205, hp: 2.7, hits: B => [[B.x, B.y, 84]], smoke: [[-50, -40], [50, -40], [-60, 30], [60, 30], [0, 0]],
    move(B) { B.x = 180 + Math.sin(B.t * .3) * 30; B.rot = (B.rot || 0) + .01; },
    attack(B, ev) {
      const f = B.hp / B.max;
      if (ev('guns', f > .6 ? 1.8 : 1.3)) for (let j = 0; j < 6; j++) { const a = B.rot + j * 1.047, gx = B.x + Math.cos(a) * 76, gy = B.y + Math.sin(a) * 76; if (gy > B.y - 10) fan(gx, gy, 1, 0, 160); }
      if (f < .6 && ev('spin', .16)) { const a = B.t * 2.2; bshot(B.x, B.y, a, 120); bshot(B.x, B.y, a + Math.PI, 120); }
      if (f < .6 && ev('rk', 4.2)) for (const s of [-1, 1]) rocket(B.x + s * 70, B.y + 20, Math.PI / 2 + s * .7, 100);
      if (f < .3 && ev('mins', 6)) for (const s of [-1, 1]) ents.push(fighter(B.x + s * 60, B.y + 40, 1));
      if (f < .3 && ev('nova', 3.6)) ring(B.x, B.y, 20, 105, B.t, true);
    },
    draw(B) {
      const { x, y, t } = B, r = B.rot || 0, f = B.hp / B.max;
      for (let j = 0; j < 4; j++) propBlur(x + Math.cos(j * 1.5708 + .785) * 92, y + Math.sin(j * 1.5708 + .785) * 92, 16, t * 25 + j);
      bgear(x, y, 88, 30, -r * .5, IRON);
      ctx.fillStyle = rg(x - 30, y - 30, 10, 76, ['#b7ad9c', '#6e665a', '#2e2a24']); ctx.beginPath(); ctx.arc(x, y, 70, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1.5; ctx.stroke();
      for (let j = 0; j < 6; j++) { const a = r + j * 1.047, gx = x + Math.cos(a) * 76, gy = y + Math.sin(a) * 76; ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.atan2(P.y - gy, P.x - gx)); ctx.fillStyle = '#2e2a26'; ctx.fillRect(0, -4, 18, 8); ctx.fillStyle = '#a77a33'; ctx.fillRect(14, -5, 4, 10); ctx.restore(); ctx.fillStyle = lg(gx - 10, gy - 10, gx + 10, gy + 10, BRASS); ctx.beginPath(); ctx.arc(gx, gy, 10, 0, 7); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = 1; ctx.stroke(); }
      for (let j = 0; j < 8; j++) { const a = -r * 2 + j * .785; ctx.fillStyle = j % 2 ? '#7a5a36' : '#5e4630'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); ctx.arc(x, y, 54, a, a + .6); ctx.closePath(); ctx.fill(); }
      rivets(Array.from({ length: 16 }, (_, j) => [x + Math.cos(j * .3927) * 62, y + Math.sin(j * .3927) * 62]));
      bgear(x, y, 30, 16, r * 3, BRASS);
      const pulse = .8 + .2 * Math.sin(t * (f < .3 ? 14 : 6));
      lens(x, y, 14, f < .3 ? '#ffe08a' : '#ff5a2a', pulse * (f < .6 ? 1.6 : 1));
    },
  },
];

// --- moving fine parts for the machines: meshing gear trains, pistons, gauges, chains, valves, lights ---
// a chain of gears that mesh: each turns the opposite way, smaller ones faster
function gearTrain(list, t, speed = 1.4, cols = BRASS) {
  let dir = 1, r0 = list[0][2];
  for (const [x, y, r] of list) { bgear(x, y, r, Math.max(7, Math.round(r * 1.1)), dir * t * speed * r0 / r + (dir < 0 ? .2 : 0), cols); dir = -dir; }
}
// a piston: a cylinder with a rod that slides in and out
function piston(x, y, a, len, t, ph = 0) {
  const e = (Math.sin(t * 7 + ph) * .5 + .5) * len * .45;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = lg(0, -3, 0, 3, IRON); rr(0, -3.2, len * .55, 6.4, 2); ctx.fill(); ctx.strokeStyle = '#1e150c'; ctx.lineWidth = .8; ctx.stroke();
  ctx.fillStyle = '#c9c2b4'; ctx.fillRect(len * .5, -1.3, len * .3 + e, 2.6);
  ctx.fillStyle = lg(0, -3, 0, 3, BRASS); rr(len * .78 + e, -3, 6, 6, 1.5); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// a little pressure gauge with a twitching needle
function gaugeDial(x, y, r, t, ph = 0) {
  ctx.fillStyle = lg(x - r, y - r, x + r, y + r, BRASS); ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#efe6d0'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2a1e12'; ctx.lineWidth = .6; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = 2.4 + i * .75; ctx.moveTo(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7); ctx.lineTo(x + Math.cos(a) * r * .92, y + Math.sin(a) * r * .92); } ctx.stroke();
  const a = 2.4 + 4.5 * (.55 + .3 * Math.sin(t * 1.7 + ph) + .06 * Math.sin(t * 23 + ph));
  ctx.strokeStyle = '#b0301e'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * .85, y + Math.sin(a) * r * .85); ctx.stroke();
  ctx.fillStyle = '#2a1e12'; ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill();
}
// a chain running between two sprockets
function chain(x1, y1, x2, y2, t) {
  ctx.strokeStyle = '#2a2622'; ctx.lineWidth = 2.6; ctx.setLineDash([2.2, 1.6]); ctx.lineDashOffset = -t * 30;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
  bgear(x1, y1, 4, 8, t * 6, IRON); bgear(x2, y2, 4, 8, t * 6, IRON);
}
// a turning valve wheel
function valve(x, y, r, t) { ctx.strokeStyle = '#7a1d12'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); for (let a = t * 2; a < t * 2 + 6.28; a += 1.57) { ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); }
// lights that run round in a chase
function chase(pts, t, col = '#ffd27a') { pts.forEach(([x, y], i) => { const on = Math.floor(t * 8) % pts.length === i; ctx.fillStyle = on ? col : '#3a2a1a'; ctx.beginPath(); ctx.arc(x, y, on ? 2.2 : 1.5, 0, 7); ctx.fill(); if (on) { ctx.fillStyle = 'rgba(255,210,120,.35)'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); } }); }
// a flicker of exhaust flame
function flame(x, y, a, s = 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); const l = (8 + Math.random() * 6) * s; ctx.fillStyle = 'rgba(255,140,40,.8)'; ctx.beginPath(); ctx.moveTo(-3 * s, 0); ctx.lineTo(0, l); ctx.lineTo(3 * s, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,230,160,.9)'; ctx.beginPath(); ctx.moveTo(-1.4 * s, 0); ctx.lineTo(0, l * .55); ctx.lineTo(1.4 * s, 0); ctx.fill(); ctx.restore(); }

// the fine moving parts, one set per machine (drawn on top of its body); vents puff steam
const BOSS_EXTRA = [
  { vents: [[-14, -46], [14, -46]], draw(B) { const { x, y, t } = B; // beetle: gear trains beside the big back gear, leg pistons, feelers with gauges
      gearTrain([[x - 22, y + 18, 8], [x - 30, y + 6, 5], [x - 33, y - 4, 4]], t); gearTrain([[x + 22, y + 18, 8], [x + 30, y + 6, 5], [x + 33, y - 4, 4]], -t);
      for (const s of [-1, 1]) for (let l = 0; l < 3; l++) piston(x + s * 26, y - 16 + l * 18, s > 0 ? 0 : Math.PI, 18, t, l + (s > 0 ? 1 : 0));
      for (const s of [-1, 1]) { ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + s * 6, y + 54); ctx.quadraticCurveTo(x + s * 20, y + 80, x + s * 26 + Math.sin(t * 3) * 3, y + 86); ctx.stroke(); gaugeDial(x + s * 26 + Math.sin(t * 3) * 3, y + 88, 3.6, t, s); }
      chase([[x - 18, y - 36], [x - 8, y - 40], [x + 8, y - 40], [x + 18, y - 36]], t); } },
  { vents: [[0, -44], [-30, -30], [30, -30]], draw(B) { const { x, y, t } = B; // jellyfish: gears orbiting the dome, valve wheels on every tentacle, gauges
      for (let j = 0; j < 6; j++) { const a = t * .6 + j * 1.047; bgear(x + Math.cos(a) * 44, y + Math.sin(a) * 44, 6, 8, -t * 4, IRON); }
      for (let j = 0; j < 6; j++) { const a = (j / 5 - .5) * 2.2 + Math.PI / 2; valve(x + Math.cos(a) * 40, y + Math.sin(a) * 40, 3.6, t + j); }
      gaugeDial(x - 14, y - 22, 4.5, t, 1); gaugeDial(x + 14, y - 22, 4.5, t, 2); gearTrain([[x, y - 30, 5], [x + 8, y - 34, 3.5], [x - 8, y - 34, 3.5]], t * 2); } },
  { vents: [[0, 50]], draw(B) { const { x, y, t } = B; // dragonfly queen: a gear in every body segment, wing-hinge pistons, tail rotor
      for (let s = 0; s < 6; s++) bgear(x + Math.sin(t * 2 + s * .5) * s * .6, y + 8 + s * 9, 3.6, 7, t * (s % 2 ? 5 : -5), COPPER);
      for (const s of [-1, 1]) { piston(x + s * 8, y - 22, s > 0 ? -.3 : Math.PI + .3, 16, t * 4, s); piston(x + s * 8, y - 4, s > 0 ? .3 : Math.PI - .3, 14, t * 4, s + 2); }
      propBlur(x, y + 62, 8, t * 40); gaugeDial(x, y - 22, 3.8, t); chase([[x - 4, y - 46], [x + 4, y - 46]], t, '#ff7a4a'); } },
  { vents: [[-20, -20], [20, 20]], draw(B) { const { x, y, t } = B, r = B.rot || 0; // cog fortress: gear trains from the core out to the rim, chains between guns, recoil pistons
      for (let j = 0; j < 4; j++) { const a = r + j * 1.5708 + .785; gearTrain([[x + Math.cos(a) * 24, y + Math.sin(a) * 24, 7], [x + Math.cos(a) * 36, y + Math.sin(a) * 36, 5]], t * 2, 1.4, IRON); }
      for (let j = 0; j < 4; j++) { const a1 = r + j * 1.5708, a2 = a1 + 1.5708; chain(x + Math.cos(a1) * 44, y + Math.sin(a1) * 44, x + Math.cos(a2) * 44, y + Math.sin(a2) * 44, t); }
      for (let j = 0; j < 4; j++) { const a = r + j * 1.5708; gaugeDial(x + Math.cos(a + .4) * 30, y + Math.sin(a + .4) * 30, 3.5, t, j); }
      chase(Array.from({ length: 12 }, (_, j) => [x + Math.cos(j * .5236 - r) * 62, y + Math.sin(j * .5236 - r) * 62]), t); } },
  { vents: [[-18, -30], [18, -30], [0, -40]], draw(B) { const { x, y, t } = B; // boiler kraken: pistons driving every arm, a gear ring round the boiler, valves
      for (let j = 0; j < 8; j++) { const a = j / 8 * 6.283 + .2; piston(x + Math.cos(a) * 26, y + Math.sin(a) * 26, a, 18, t, j); }
      for (let j = 0; j < 10; j++) { const a = -t * .8 + j * .628; bgear(x + Math.cos(a) * 46, y + Math.sin(a) * 46, 4, 7, t * 5, BRASS); }
      valve(x - 16, y - 18, 4.5, t); valve(x + 16, y - 18, 4.5, -t); gaugeDial(x, y - 20, 5, t); } },
  { vents: [[-52, -48], [52, -48]], draw(B) { const { x, y, t } = B; // twin carrier: a chain conveyor across the bridge, side propellers, gear trains, running lights
      chain(x - 36, y - 6, x + 36, y - 6, t); chain(x + 36, y + 6, x - 36, y + 6, t);
      for (const s of [-1, 1]) { propBlur(x + s * 82, y - 10, 9, t * 34 * s); propBlur(x + s * 82, y + 22, 9, -t * 34 * s); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + s * 74, y - 10); ctx.lineTo(x + s * 82, y - 10); ctx.moveTo(x + s * 74, y + 22); ctx.lineTo(x + s * 82, y + 22); ctx.stroke();
        gearTrain([[x + s * 52, y + 26, 6], [x + s * 52 + s * 9, y + 32, 4]], t * s); chase([[x + s * 52, y - 44], [x + s * 52 - 8, y - 30], [x + s * 52 + 8, y - 30]], t + s); } } },
  { vents: [[-30, -30], [30, -30]], draw(B) { const { x, y, t } = B; // iron owl: a gear train in the open chest, wing-hinge gears, iris shutters, feather pistons
      ctx.fillStyle = '#1e1810'; ctx.beginPath(); ctx.ellipse(x, y + 22, 13, 15, 0, 0, 7); ctx.fill();
      gearTrain([[x, y + 22, 8], [x - 9, y + 30, 5], [x + 9, y + 30, 5], [x, y + 11, 4]], t * 1.5);
      for (const s of [-1, 1]) { bgear(x + s * 24, y - 8, 7, 10, t * 3 * s, BRASS); piston(x + s * 30, y + 4, s > 0 ? .5 : Math.PI - .5, 22, t, s); }
      for (const s of [-1, 1]) { const ex = x + s * 12, ey = y - 6; ctx.strokeStyle = 'rgba(30,20,10,.85)'; ctx.lineWidth = 1.2; for (let k = 0; k < 6; k++) { const a = k * 1.047 + t * (B.beam > 0 ? 6 : 1); ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8); ctx.lineTo(ex + Math.cos(a + 1.6) * 3.5, ey + Math.sin(a + 1.6) * 3.5); ctx.stroke(); } } } },
  { vents: [], draw(B) { const t = B.t; // sky express: driving rods on the locomotive, turning gears and glowing coal in the wagons
      const c = B.cars || []; if (!c[0]) return;
      for (let j = 0; j < c.length; j++) { const [px, py] = c[j]; if (j === 0) { for (const s of [-1, 1]) { const a = t * 9; ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + s * 16, py - 8 + Math.cos(a) * 4); ctx.lineTo(px + s * 16, py + 10 + Math.cos(a) * 4); ctx.stroke(); bgear(px + s * 17, py - 10, 4, 8, a * s, IRON); bgear(px + s * 17, py + 12, 4, 8, a * s, IRON); } }
        else { bgear(px, py, 5, 8, t * 4 * (j % 2 ? 1 : -1), BRASS); if (j === 1) { ctx.fillStyle = `rgba(255,${120 + Math.random() * 60 | 0},40,.8)`; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(px - 6 + q * 4, py + 10, 1.4, 0, 7); ctx.fill(); } } } }
      const [hx, hy] = c[0]; if (Math.random() < .6) fx.push({ k: 'steam', x: hx + rand(-3, 3), y: hy - 4, vx: rand(-10, 10), vy: rand(30, 50), r: 2.5, life: .9, max: .9, rise: true }); } },
  { vents: [[-80, -60], [-40, -66], [0, -70], [40, -66], [80, -60]], draw(B) { const { x, y, t } = B; // thunder organ: keys going up and down, a pumping bellows, gear trains, valve wheels
      for (let k = 0; k < 16; k++) { const down = Math.sin(t * 9 + k * 1.7) > .6; ctx.fillStyle = k % 3 === 1 ? '#22160e' : '#efe6d0'; ctx.fillRect(x - 64 + k * 8, y + 22 + (down ? 1.5 : 0), 6, 9 - (down ? 1.5 : 0)); }
      const bl = 1 + .25 * Math.sin(t * 4); ctx.fillStyle = '#6e4a32'; ctx.save(); ctx.translate(x, y + 42); ctx.scale(1, bl); for (let q = 0; q < 4; q++) { ctx.fillStyle = q % 2 ? '#5a3a26' : '#7a5236'; ctx.fillRect(-18, q * 3, 36, 3); } ctx.restore();
      gearTrain([[x - 86, y + 22, 7], [x - 92, y + 10, 4.5]], t); gearTrain([[x + 86, y + 22, 7], [x + 92, y + 10, 4.5]], -t);
      for (let j = 0; j < 9; j += 2) valve(x - 80 + j * 20, y - 2, 3.4, t + j); gaugeDial(x - 30, y + 10, 4.2, t, 1); gaugeDial(x + 30, y + 10, 4.2, t, 2); } },
  { vents: [[-30, -48], [30, -48]], draw(B) { const { x, y, t } = B; // frost crusher: running treads, a turning radar dish, gear train, blinking rocket racks
      for (const s of [-1, 1]) { ctx.fillStyle = '#2e3438'; rr(x + s * 50 - (s > 0 ? 0 : 10), y - 44, 10, 60, 3); ctx.fill(); ctx.strokeStyle = '#8a969c'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.moveTo(x + s * 55, y - 42); ctx.lineTo(x + s * 55, y + 14); ctx.stroke(); ctx.setLineDash([]); }
      ctx.save(); ctx.translate(x, y - 34); ctx.rotate(t * 2); ctx.fillStyle = '#c8d2d6'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#2e3438'; ctx.stroke(); ctx.fillStyle = '#c0301e'; ctx.fillRect(8, -1, 3, 2); ctx.restore();
      gearTrain([[x - 16, y + 4, 6], [x - 25, y + 8, 4]], t * 2, 1.4, IRON); gearTrain([[x + 16, y + 4, 6], [x + 25, y + 8, 4]], -t * 2, 1.4, IRON);
      for (const s of [-1, 1]) chase([[x + s * 36, y - 30], [x + s * 40, y - 30], [x + s * 44, y - 30]], t + s, '#ff5a3a');
      for (const s of [-1, 1]) flame(x + s * 24, y - 50, Math.PI, .8); } },
  { vents: [], draw(B) { const t = B.t, sg = B.segs || []; if (!sg[0]) return; // clockwork dragon: piston ribs on every segment, a spinning jaw gear, smoking nostrils
      for (let j = 1; j < sg.length; j++) { const [px, py, a] = sg[j]; ctx.save(); ctx.translate(px, py); ctx.rotate(a || 0); for (const s of [-1, 1]) piston(s * 6, 0, s > 0 ? 0 : Math.PI, 12, t * 1.3, j * .7 + s); ctx.restore(); }
      const [hx, hy, ha] = sg[0]; ctx.save(); ctx.translate(hx, hy); ctx.rotate(ha || 0); bgear(0, 20, 5, 9, t * 8, IRON); for (const s of [-1, 1]) gaugeDial(s * 11, -6, 3, t, s); ctx.restore();
      if (Math.random() < .5) fx.push({ k: 'smoke', x: hx + rand(-4, 4), y: hy + 24, vx: rand(-10, 10), vy: rand(20, 40), r: 2.5, life: .7, max: .7, dark: true });
      if (B.breath > 0) flame(hx, hy + 26, Math.atan2(P.y - hy, P.x - hx) - Math.PI / 2, 1.6); } },
  { vents: [[-60, -60], [60, -60], [-75, 10], [75, 10]], draw(B) { const { x, y, t } = B, r = B.rot || 0; // great engine: counter-turning gear rings, pistons round the core, chains, chasing lights, gauges
      for (let j = 0; j < 8; j++) { const a = -r * 2 + j * .785 + .39; piston(x + Math.cos(a) * 32, y + Math.sin(a) * 32, a, 20, t, j); }
      for (let j = 0; j < 6; j++) { const a = r + j * 1.047 + .52; gearTrain([[x + Math.cos(a) * 60, y + Math.sin(a) * 60, 6], [x + Math.cos(a) * 68, y + Math.sin(a) * 68, 4]], t * 2, 1.4, IRON); }
      for (let j = 0; j < 6; j++) { const a1 = r + j * 1.047, a2 = a1 + 1.047; chain(x + Math.cos(a1) * 76, y + Math.sin(a1) * 76, x + Math.cos(a2) * 76, y + Math.sin(a2) * 76, t); }
      chase(Array.from({ length: 16 }, (_, j) => [x + Math.cos(j * .3927 + r * 2) * 46, y + Math.sin(j * .3927 + r * 2) * 46]), t, B.hp / B.max < .3 ? '#ff5a3a' : '#ffd27a');
      for (let j = 0; j < 3; j++) gaugeDial(x + Math.cos(j * 2.09 - 1.57) * 22, y + Math.sin(j * 2.09 - 1.57) * 22, 4, t, j); } },
];

function spawnBoss() {
  const i = LV.boss, D = BOSSES[i], max = Math.round((170 + 48 * i) * (1 + (D.hp - 1) * .6) * (LV.hard ? 1.3 : 1));
  boss = { i, D, x: 180, y: -130, ty: SAFE + (D.ty || 160), t: 0, hp: max, max, flash: 0, cd: {}, dying: 0, entered: false, aid: 0 };
  if (i === 7 || i === 10) boss.trail = Array.from({ length: 230 }, (_, j) => [180, -130 - j * 1.7]);
  bossBanner = 3.2; bossBannerName = BOSS_NAMES[LG === 'de' ? 'de' : 'en'][i] || ''; sfx('crash');
}
function updateBoss(dt) {
  const B = boss; if (!B) return;
  B.t += dt; B.dt = dt; B.flash = Math.max(0, B.flash - dt);
  // fly in from the top, then do its own moves
  if (!B.entered) { const oy = B.y; B.y += (B.ty - B.y) * Math.min(1, dt * 1.4); B.x += (180 - B.x) * Math.min(1, dt * 2); if (B.trail) for (const q of B.trail) q[1] += B.y - oy; if (B.ty - B.y < 6) { B.entered = true; B.t = 0; } }   // long machines slide in as one piece
  else if (!B.dying) B.D.move(B, dt);
  const hits = B.D.hits(B);
  if (B.dying) {
    // breaking apart: a chain of explosions, then one big blast and a rain of gears
    B.dying += dt; B.y += dt * 12;
    if (Math.random() < dt * 9) { const h = hits[Math.floor(Math.random() * hits.length)]; boom(h[0] + rand(-h[2], h[2]) * .7, h[1] + rand(-h[2], h[2]) * .7, .9 + Math.random() * .6); }
    if (B.dying > 2.6) { boom(B.x, B.y, 3.2); shake = 14; dropGears(B.x, B.y, 24 + 4 * B.i, false); items.push({ k: 'shield', x: B.x - 30, wy: dist + BASE() - B.y, bob: 0 }); items.push({ k: 'can', x: B.x + 30, wy: dist + BASE() - B.y, bob: 0 }); endBoss(); }
    return;
  }
  if (!B.entered || state !== 'play') return;
  // attacks, faster and tougher with every month (and when badly hurt)
  const rage = 1.6 + B.i * .06 + (1 - B.hp / B.max) * .6;
  const ev = (key, every) => { const cd = B.cd; if (cd[key] === undefined) cd[key] = every * (.4 + Math.random() * .6); cd[key] -= dt * rage; if (cd[key] <= 0) { cd[key] += every; return true; } return false; };
  B.D.attack(B, ev);
  // on top of its own attacks every machine fires quick aimed bursts of three
  if (ev('burst3', Math.max(1.4, 3 - B.i * .12))) for (let q = 0; q < 3; q++) setTimeout(() => { if (boss === B && !B.dying && state === 'play') fan(B.x, B.y + 30, 1, 0, 175); }, q * 110);
  // shots from Birdy
  for (const b of pb) { if (b.dead) continue; for (const h of hits) if (Math.hypot(b.x - h[0], b.y - h[1]) < h[2]) { b.dead = true; B.hp -= b.dmg || 1; B.flash = .06; fx.push({ k: 'spark', x: b.x, y: b.y, vx: rand(-50, 50), vy: rand(-70, 0), life: .22, max: .22 }); sfx('hit'); break; } }
  // ramming the machine hurts
  if (P.inv <= 0) for (const h of hits) if (Math.hypot(P.x - h[0], P.y - h[1]) < h[2] + 8) { hurt(42 * LV.dmgx); P.y = Math.min(H - 40, P.y + 30); break; }
  // the more it's hurt the more it smokes: grey wisps, then thick black smoke, sparks and small fires
  const f = B.hp / B.max, dmg = 1 - f;
  for (const [ox, oy] of B.D.smoke) {
    const sx = (B.segs || B.cars) ? (B.segs || B.cars)[Math.min((B.segs || B.cars).length - 1, Math.floor(Math.random() * 6))] : null;
    const px = sx ? sx[0] : B.x + ox, py = sx ? sx[1] : B.y + oy;
    if (Math.random() < dt * (dmg * dmg * 60 + dmg * 10)) fx.push({ k: 'smoke', x: px + rand(-8, 8), y: py + rand(-8, 8), vx: rand(-10, 10), vy: rand(30, 60), r: rand(3, 6) + dmg * 7, life: rand(1, 1.8), max: 1.8, dark: f < .65 });
    if (f < .45 && Math.random() < dt * (1 - f) * 10) fx.push({ k: 'spark', x: px + rand(-6, 6), y: py + rand(-6, 6), vx: rand(-60, 60), vy: rand(-60, 30), life: .3, max: .3 });
    if (f < .25 && Math.random() < dt * 6) fx.push({ k: 'flash', x: px + rand(-6, 6), y: py + rand(-6, 6), r: rand(4, 8), life: .15, max: .15 });
  }
  for (const [vx, vy] of BOSS_EXTRA[B.i].vents) if (Math.random() < dt * 2.2) fx.push({ k: 'steam', x: B.x + vx, y: B.y + vy, vx: rand(-8, 8), vy: rand(-30, -10), r: rand(2, 3.5), life: 1, max: 1, rise: true });
  // the long fight needs supplies: a fuel can and now and then a shield kit drift down
  B.aid += dt; if (B.aid > 13) { B.aid = 0; const sh = Math.random() < .45; items.push({ k: sh ? 'shield' : 'can', x: rand(50, 310), wy: dist + BASE() + 30, bob: 0 }); }
  if (B.hp <= 0) { B.hp = 0; B.dying = .001; sfx('crash'); shake = 8; for (const b of eb) b.dead = true; }
}
function endBoss() {
  boss = null; LV.bossDone = true; LV.victoryAt = time + 3;   // a few seconds to catch the gears, then the victory loop
}
function drawBoss() {
  const B = boss; if (!B) return;
  ctx.save();
  if (B.dying) { ctx.globalAlpha = Math.max(0, 1 - B.dying / 2.8); ctx.translate(Math.sin(B.dying * 40) * 3, 0); }
  // shadow on the ground
  ctx.save(); ctx.globalAlpha *= .22; ctx.fillStyle = '#0f0d0a'; const hs = B.D.hits(B); for (const h of hs) { ctx.beginPath(); ctx.arc(h[0] + 30, h[1] + 40, h[2] * .9, 0, 7); ctx.fill(); } ctx.restore();
  B.D.draw(B);
  BOSS_EXTRA[B.i].draw(B);
  if (B.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,210,.35)'; for (const h of hs) { ctx.beginPath(); ctx.arc(h[0], h[1], h[2], 0, 7); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}
function drawBossHud(top) {
  const B = boss;
  if (B) {
    const f = B.hp / B.max, y = top + 34;
    plate(20, y, 320, 26);
    crt(26, y + 5, 308, 16);
    if (f > 0) { const g = ctx.createLinearGradient(0, y + 6, 0, y + 20); g.addColorStop(0, '#ffb070'); g.addColorStop(1, '#b0301e'); ctx.fillStyle = g; rr(28, y + 7, 304 * f, 12, 3); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let q = 28 + 30.4; q < 332; q += 30.4) ctx.fillRect(q, y + 7, 1, 12);
    crtText((BOSS_NAMES[LG === 'de' ? 'de' : 'en'][B.i] || '').toUpperCase(), 180, y + 13.5, 14, 'center');
  }
  if (bossBanner > 0) {
    // the arrival: a warning plate in the middle of the screen
    const a = Math.min(1, bossBanner * 2, (3.2 - bossBanner) * 4);
    ctx.save(); ctx.globalAlpha = a;
    plate(30, H * .36, 300, 70); crt(40, H * .36 + 9, 280, 52);
    crtText(LG === 'de' ? '!! ACHTUNG !!' : '!! WARNING !!', 180, H * .36 + 24, 20, 'center', true);
    crtText(bossBannerName.toUpperCase(), 180, H * .36 + 46, 22, 'center');
    ctx.restore();
  }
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
    const sp = 255, lf = P.fuel / P.tank < .22 ? 1 - P.fuel / P.tank / .22 : 0; P.lf = lf;
    if (lf > 0) {
      // low fuel: the plane wobbles, drifts in gusts and reacts sluggishly, worse the emptier the tank
      const resp = 14 - 10 * lf;
      P.vx = (P.vx || 0) + (inp.x * sp * (1 - .2 * lf) - (P.vx || 0)) * Math.min(1, dt * resp);
      P.vy = (P.vy || 0) + (inp.y * sp * (1 - .2 * lf) - (P.vy || 0)) * Math.min(1, dt * resp);
      P.x = clamp(P.x + (P.vx + (Math.sin(time * 2.7) * 30 + Math.sin(time * 7.3) * 12) * lf) * dt, 18, W - 18);
      P.y = clamp(P.y + (P.vy + Math.cos(time * 2.1) * 16 * lf) * dt, 70 + SAFE, H - 40);
    } else {
      P.vx = inp.x * sp; P.vy = inp.y * sp;
      P.x = clamp(P.x + inp.x * sp * dt, 18, W - 18); P.y = clamp(P.y + inp.y * sp * dt, 70 + SAFE, H - 40);
    }
    // low shield: dark smoke pours off the plane, thicker the lower it gets
    const sh = P.shield / P.max;
    if (sh < .3 && Math.random() < dt * (8 + 40 * (1 - sh / .3))) fx.push({ k: 'smoke', x: P.x + rand(-5, 5), y: P.y + rand(0, 8), vx: rand(-8, 8), vy: rand(40, 70), r: rand(2.5, 4.5), life: rand(.8, 1.3), max: 1.3, dark: true });
    P.bank += (inp.x - P.bank) * Math.min(1, dt * 8);
    // fuel
    P.fuel = Math.max(0, P.fuel - LV.burn * BURN * dt);
    if (P.fuel / P.tank < .22 && !warned.lf) { warned.lf = 1; toast(T.lowFuel); }
    engineSputter(P.lf || 0);
    if (P.fuel <= 0) crash('fuel');
    // spawning
    while (LV.i < LV.ev.length && LV.ev[LV.i].d <= dist) spawn(LV.ev[LV.i++]);
    // the month's machine arrives once the last wave has mostly cleared (or after 6 s at most)
    if (LV.boss != null && !boss && !LV.bossDone && dist >= LV.bossAt) spawnBoss();
    if (LV.bossDone && time >= LV.victoryAt) { state = 'victory'; P.vT = 0; P.vy0 = P.y; for (const b of eb) b.dead = true; }
    if (dist >= LV.L) { state = 'outro'; endT = 0; toast(T.field); }
    if (LV.n === 1 && hintT >= 0) hintT += dt;
  } else if (state === 'victory') {
    // a loop: up, over onto its back, down and round again – then full throttle off the top of the screen
    // climb (0–.55 s), a big loop (to 2.35 s), a barrel roll (to 3.1 s), then afterburner off the top
    P.vT += dt; P.bank *= .9; const v = P.vT, T1 = .55, T2 = 2.35, T3 = 3.1;
    P.x += (180 - P.x) * Math.min(1, dt * 1.5);
    if (v < T1) { P.y -= 70 * dt; P.vyL = P.y; }
    else if (v < T2) { const a = (v - T1) / (T2 - T1) * 6.283; P.y = P.vyL - Math.sin(a) * 105 + (1 - Math.cos(a)) * 6; if (!P.topFx && a > 3) { P.topFx = 1; for (let q = 0; q < 26; q++) { const r = Math.random() * 6.28, sp = rand(40, 140); fx.push({ k: q % 3 ? 'spark' : 'cog', x: P.x, y: P.y, vx: Math.cos(r) * sp, vy: Math.sin(r) * sp, rot: r, vr: rand(-10, 10), r: rand(2, 3.4), life: rand(.5, .9), max: .9 }); } } }
    else if (v < T3) P.y -= (90 + (v - T2) * 160) * dt;
    else { P.y -= (240 + (v - T3) * 900) * dt; if (Math.random() < .8) fx.push({ k: 'smoke', x: P.x + rand(-3, 3), y: P.y + 18, vx: rand(-10, 10), vy: rand(60, 120), r: rand(2.5, 4), life: .8, max: .8 }); }
    if (engine) engine.o.frequency.value = 58 + Math.min(1, v / T3) * 30 + (v > T3 ? 25 : 0);
    // wing-tip contrails
    const sx = P.vsx || 1; (P.ct = P.ct || []).unshift([P.x - 20 * sx * (P.vsc || 1), P.y + 2, P.x + 20 * sx * (P.vsc || 1), P.y + 2]); if (P.ct.length > 40) P.ct.pop();
    if (P.y < -90) finish();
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
  // weather by season: snowflakes in winter, blossom petals in spring, falling leaves in autumn
  { const rate = [22, 3, 0, 6][LV.season]; if (Math.random() < dt * rate && weather.length < 70) weather.push({ x: rand(-10, W + 10), y: -8, vx: rand(-10, 10), vy: rand(25, 55), r: rand(.8, 1.9), rot: rand(0, 6), vr: rand(-4, 4), col: LV.season === 3 ? ['#9a6a30', '#b5803c', '#7a4a26'][Math.floor(Math.random() * 3)] : null });
    for (const w of weather) { w.x += (w.vx + Math.sin(time * 1.4 + w.rot) * 12) * dt; w.y += (w.vy + scroll * .5) * dt; w.rot += w.vr * dt; }
    weather = weather.filter(w => w.y < H + 10); }
  // clouds (low ones, under the plane) drift with the wind and the scroll
  for (const c of clouds) { c.y += scroll * dt * c.sp; c.x += dt * 4; }
  clouds = clouds.filter(c => c.y < H + 80);
  if (flying && Math.random() < dt * .35 && clouds.length < 6) clouds.push(newCloud(-70));

  // player bullets
  for (const b of pb) b.y -= 470 * dt;
  pb = pb.filter(b => b.y > -10 && !b.dead);
  // enemy bullets
  for (const b of eb) {
    if (b.home > 0) { // rockets steer towards Birdy for a while
      b.home -= dt; const sp = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx); let d = toP(b.x, b.y) - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
      const na = cur + clamp(d, -2 * dt, 2 * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      if (Math.random() < dt * 30) fx.push({ k: 'smoke', x: b.x, y: b.y, vx: rand(-6, 6), vy: rand(-6, 6), r: rand(1.5, 2.5), life: .6, max: .6 });
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
  }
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
      e.fire -= dt; if (LV.shootLv && e.fire <= 0 && e.y > 30 && e.y < H * .7 && state === 'play') { e.fire = LV.gyroRate; aim(e.x, e.y, 150); }
      ey = e.y;
    } else if (e.k === 'zep') {
      e.y += e.vy * dt;
      e.fire -= dt; if (e.fire <= 0 && e.y > 20 && e.y < H * .75 && state === 'play') { e.fire = 2.4; for (const a of [-.35, 0, .35]) shoot(e.x, e.y + 30, Math.sin(a), Math.cos(a), 120); }
      ey = e.y;
    } else if (e.k === 'kami') {
      e.t += dt;
      if (e.mode === 'drop') { e.y += e.vy * dt; if (e.y > 70) { e.mode = 'aim'; e.t = 0; } }
      else if (e.mode === 'aim') { e.y += 20 * dt; e.x += Math.sin(e.t * 30) * .6; if (e.t > .55) { e.mode = 'dive'; const a = Math.atan2(P.y - e.y, P.x - e.x); e.vx = Math.cos(a) * 140; e.vy = Math.sin(a) * 140; } }
      else {
        // homing with a limited turn rate, speeding up; once past Birdy it just keeps going
        e.sp = Math.min(340, e.sp + 260 * dt);
        let a = Math.atan2(e.vy, e.vx);
        if (state === 'play' && e.y < P.y - 20) { const want = Math.atan2(P.y - e.y, P.x - e.x); let d = want - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += clamp(d, -2.1 * dt, 2.1 * dt); }
        e.vx = Math.cos(a) * e.sp; e.vy = Math.sin(a) * e.sp; e.x += e.vx * dt; e.y += e.vy * dt;
        if (Math.random() < dt * 40) fx.push({ k: 'steam', x: e.x - e.vx * .03, y: e.y - e.vy * .03, vx: rand(-8, 8), vy: rand(-8, 8), r: rand(1.5, 2.6), life: .45, max: .45 });
        if (e.x < -40 || e.x > W + 40) e.dead = true;
      }
      ey = e.y;
    } else if (e.k === 'hornet') {
      e.y += e.vy * dt; if (state === 'play') e.x += clamp(P.x - e.x, -70 * dt, 70 * dt);
      e.fire -= dt; if (e.fire <= 0 && e.y > 30 && e.y < H * .65 && state === 'play') { e.burst = 3; e.fire = 2.2; }
      if (e.burst > 0 && (e.bt = (e.bt || 0) - dt) <= 0) { e.burst--; e.bt = .12; aim(e.x, e.y + 10, 210); }
      ey = e.y;
    } else if (e.k === 'iron') {
      e.y += e.vy * dt; e.prop += dt * 30;
      e.fire -= dt; if (e.fire <= 0 && e.y > 10 && e.y < H * .7 && state === 'play') { e.fire = 2; for (const a of [-.5, -.25, 0, .25, .5]) shoot(e.x, e.y + 20, Math.sin(a), Math.cos(a), 95, 1); }
      e.side -= dt; if (e.side <= 0 && e.y > 10 && e.y < H * .8 && state === 'play') { e.side = 1.4; for (const sd of [-1, 1]) shoot(e.x + sd * 26, e.y, sd, .25, 160); }
      ey = e.y;
    } else if (e.k === 'dread') {
      e.y += e.vy * (e.y < 150 ? 2.5 : .35) * dt; e.rot += dt; e.x += Math.sin(time * .6) * 18 * dt;
      e.fire = e.fire.map((f, i) => {
        f -= dt; if (f <= 0 && state === 'play' && e.y > 0) {
          const tx = e.x + (i - 1) * 14, ty = e.y + (i === 1 ? 10 : -10);
          if (i === 1) for (let q = 0; q < 8; q++) { const a = e.rot * 2 + q * .785; shoot(tx, ty, Math.cos(a), Math.sin(a), 110); }
          else { aim(tx, ty, 170); setTimeout(() => state === 'play' && P && aim(tx, ty, 170), 150); }
          f = [1.4, 2.6, 1.4][i];
        } return f; });
      ey = e.y;
    } else if (e.k === 'bat') {
      e.t += dt; e.y += e.vy * dt; const dx = Math.sin(e.t * 5 + e.ph) * 80 + (state === 'play' ? clamp(P.x - e.x, -45, 45) : 0); e.dx = dx; e.x = clamp(e.x + dx * dt, 10, 350);
      ey = e.y;
    } else if (e.k === 'mine') {
      e.y += e.vy * dt; e.x += Math.sin(time * .8 + e.ph) * 12 * dt;
      ey = e.y;
    } else if (e.k === 'sweep') {
      e.t += dt; e.x += e.vx * dt; e.y += 12 * dt; e.prop += dt * 30;
      e.fire -= dt; if (e.fire <= 0 && e.x > 10 && e.x < W - 10 && state === 'play') { e.fire = 1.1 - Math.min(.4, LV.ne * .02); aim(e.x, e.y + 10, 175); fx.push({ k: 'muzzle', x: e.x, y: e.y + 10, life: .06, max: .06 }); }
      if (e.t > 1.5 && (e.x < -60 || e.x > W + 60)) e.dead = true;
      ey = e.y;
    } else if (e.k === 'carrier') {
      e.y += e.vy * (e.y < 100 ? 2.5 : .4) * dt; e.prop += dt * 24; e.door -= dt; e.x += Math.sin(time * .5) * 10 * dt;
      e.launch -= dt; if (e.launch <= 0 && e.y > 20 && e.y < H * .6 && state === 'play') {
        e.launch = Math.max(2.2, 3.6 - LV.ne * .08); e.door = .5;
        for (const sd of [-1, 1]) { const f = fighter(e.x + sd * 6, e.y + 32, 1); f.amp = 40; f.ph = sd; f.x0 = e.x + sd * 30; f.vy = 120; ents.push(f); }
      }
      e.fire -= dt; if (e.fire <= 0 && e.y > 20 && e.y < H * .7 && state === 'play') { e.fire = 2.2; for (const sd of [-1, 1]) aim(e.x + sd * 24, e.y, 150); }
      ey = e.y;
    } else { // ground-fixed: turret, balloon, tank
      ey = sy(e.wy);
      if (e.k === 'tank') {
        e.x += e.vx * dt; e.tread += Math.abs(e.vx) * dt; if (e.x < 30 || e.x > 330) { e.vx = -e.vx; e.x = clamp(e.x, 30, 330); }
        const want = Math.atan2(P.y - ey, P.x - e.x); let d = want - e.aim; d = Math.atan2(Math.sin(d), Math.cos(d)); e.aim += d * Math.min(1, dt * 2);
        if (Math.random() < dt * 4) fx.push({ k: 'smoke', x: e.x - Math.sign(e.vx) * 9, y: ey, vx: rand(-6, 6), vy: rand(-10, -2), r: rand(2, 3), life: .8, max: .8, ground: true });
        e.fire -= dt; if (e.fire <= 0 && ey > 20 && ey < H - 60 && state === 'play') { e.fire = Math.max(1.6, 2.8 - LV.ne * .06); shoot(e.x + Math.cos(e.aim) * 16, ey + Math.sin(e.aim) * 16, Math.cos(e.aim), Math.sin(e.aim), 115, 1); fx.push({ k: 'muzzle', x: e.x + Math.cos(e.aim) * 17, y: ey + Math.sin(e.aim) * 17, life: .1, max: .1, ground: true }); }
      }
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
      if (hit && ey > -10) { b.dead = true; damage(e, b.dmg || 1, ey, b.x, b.y); if (e.dead) break; }
    }
    // collisions with Birdy (ground turrets are below us, can't be hit)
    e.shHit = (e.shHit || 0) - dt;
    if (!e.dead && !(e.ground && !e.air) && state === 'play') {
      const hit = e.k === 'zep' ? ((P.x - e.x) / 24) ** 2 + ((P.y - ey) / 46) ** 2 < 1 : Math.hypot(P.x - e.x, P.y - ey) < e.r + 10;
      const big = e.k === 'zep' || e.k === 'iron' || e.k === 'dread' || e.k === 'carrier';
      if (hit && P.inv <= 0) { hurt((big ? 30 : e.k === 'kami' || e.k === 'mine' ? 34 : e.k === 'bat' ? 14 : 22) * LV.dmgx); if (!big) { kill(e, ey); } else { P.y = Math.min(H - 40, P.y + 20); } }
    }
  }
  ents = ents.filter(e => !e.dead);
  updateBoss(dt); bossBanner = Math.max(0, bossBanner - dt);
  // enemy bullets hit Birdy
  if (state === 'play') for (const b of eb) { if (Math.hypot(b.x - P.x, b.y - P.y) < (b.big ? 10 : 8)) { b.dead = true; hurt((b.big ? 16 : 10) * LV.dmgx); } }

  // items
  for (const it of items) {
    if (it.vx !== undefined) { it.x += it.vx * dt; it.wy -= it.vy * dt; it.vx *= Math.pow(.05, dt); it.vy *= Math.pow(.05, dt); }
    it.wy += (it.dropped ? scroll * .0 : 0);
    const y = sy(it.wy), dx = P.x - it.x, dy = P.y - y, d = Math.hypot(dx, dy);
    if (state === 'play' || state === 'outro' || state === 'victory') {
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
function shoot(x, y, dx, dy, v, big) { const d = Math.hypot(dx, dy) || 1; eb.push({ x, y, vx: dx / d * v, vy: dy / d * v, big: !!big }); }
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
  for (const e of ents) if (e.k === 'turret' || e.k === 'tank') { blinkCol = SHIELD_COL[shieldLayers(e)]; if (e.k === 'tank') drawTank(e, e.sy ?? sy(e.wy)); else drawTurret(e, e.sy ?? sy(e.wy)); shieldGlow(e); }
  blinkCol = '#ffffff';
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
    if (e.k === 'hornet' || e.k === 'kami' || e.k === 'sweep') shadow(e.x + 14, e.y + 18, 10, 6, .16);
    if (e.k === 'bat') shadow(e.x + 12, e.y + 16, 7, 4, .12);
    if (e.k === 'mine') shadow(e.x + 14, e.y + 20, 8, 8, .14);
    if (e.k === 'iron') shadow(e.x + 20, e.y + 26, 26, 16, .2);
    if (e.k === 'dread') shadow(e.x + 26, e.y + 34, 40, 28, .22);
  }
  for (const e of ents) {
    if (e.ground && !e.air) continue;
    blinkCol = SHIELD_COL[shieldLayers(e)];
    if (e.k === 'bat') drawBat(e); else if (e.k === 'mine') drawMine(e); else if (e.k === 'sweep') drawSweep(e); else if (e.k === 'carrier') drawCarrier(e);
    if (e.k === 'kami') drawKami(e);
    if (e.k === 'hornet') drawHornet(e); else if (e.k === 'iron') drawIron(e); else if (e.k === 'dread') drawDread(e);
    if (e.k === 'balloon') drawBalloon(e, e.sy ?? sy(e.wy));
    else if (e.k === 'fighter') drawFighter(e);
    else if (e.k === 'gyro') drawGyro(e);
    else if (e.k === 'zep') drawZep(e);
    shieldGlow(e);
  }
  blinkCol = '#ffffff';
  drawBoss();
  for (const c of clouds) drawCloud(c, false);
  for (const w of weather) {
    if (LV.season === 0) { ctx.fillStyle = 'rgba(250,251,252,.9)'; ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, 7); ctx.fill(); }
    else { ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.rot); ctx.fillStyle = w.col || 'rgba(236,206,210,.95)'; ctx.beginPath(); ctx.ellipse(0, 0, w.r * 1.6, w.r * .8, 0, 0, 7); ctx.fill(); ctx.restore(); }
  }
  // bullets
  // shots: black bolts with a soft white halo, visible on every ground (ours long and slim, theirs short and round-ended)
  const halo = (x, y, r) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const b of pb) { halo(b.x, b.y, 8); ctx.fillStyle = '#111'; rr(b.x - 1.3, b.y - 4.6, 2.6, 8.4, 1.3); ctx.fill(); }
  // enemy shots
  for (const b of eb) { if (b.rocket) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); halo(0, 0, 10); ctx.fillStyle = '#1a1816'; rr(-2.6, -6, 5.2, 12, 2.6); ctx.fill(); ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(0, -10 - Math.random() * 3); ctx.lineTo(2, -6); ctx.fill(); ctx.restore(); continue; }
    if (b.big) { halo(b.x, b.y, 12); ctx.fillStyle = '#1a1816'; ctx.beginPath(); ctx.arc(b.x, b.y, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#ff9a3a'; ctx.beginPath(); ctx.arc(b.x + Math.sin(time * 30) * .8, b.y - 4.5, 1.4, 0, 7); ctx.fill(); continue; } halo(b.x, b.y, 8.5); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) - Math.PI / 2); ctx.fillStyle = '#111'; rr(-2, -4, 4, 8, 2); ctx.fill(); ctx.restore(); }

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
  const alt = crashing ? Math.max(2, 14 * (1 - crashT / 2.4)) : intro ? 2 + Math.max(0, introT - 2.2) * 10 : state === 'outro' ? Math.max(2, 14 - Math.max(0, endT - 2) * 6) : state === 'victory' ? 14 + 34 * (1 - Math.cos(Math.min(1, P.vT / 1.9) * 6.283)) / 2 + Math.max(0, P.vT - 1.9) * 40 : 14;
  // shadow on the ground: further away the higher we fly
  ctx.save(); ctx.translate(P.x + alt * .9, P.y + alt * 1.1); ctx.rotate(P.spin || 0); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(15,13,10,.26)'; rr(-19, -6, 38, 8, 3); ctx.fill(); ctx.fillRect(-4, -13, 8, 30); rr(-8, 12, 16, 4, 2); ctx.fill();
  ctx.restore();
  if (P.glow > 0) { ctx.strokeStyle = `rgba(240,232,210,${P.glow * 1.4})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(P.x, P.y, 26 - P.glow * 10, 0, 7); ctx.stroke(); }
  const blink = P.inv > 0 && state === 'play' && Math.floor(P.inv * 16) % 2 === 0;
  if (state === 'victory') {
    const v = P.vT, T1 = .55, T2 = 2.35, T3 = 3.1;
    // contrails behind the wing tips
    const ct = P.ct || []; ctx.lineCap = 'round';
    for (let i = 1; i < ct.length; i++) { ctx.strokeStyle = `rgba(250,250,248,${.55 * (1 - i / ct.length)})`; ctx.lineWidth = 2.2 * (1 - i / ct.length) + .5; ctx.beginPath(); ctx.moveTo(ct[i - 1][0], ct[i - 1][1]); ctx.lineTo(ct[i][0], ct[i][1]); ctx.moveTo(ct[i - 1][2], ct[i - 1][3]); ctx.lineTo(ct[i][2], ct[i][3]); ctx.stroke(); }
    // pitch (the plane turns onto its back over the top of the loop), roll, and how big it looks (closer = bigger)
    let pitch = 1, roll = 1, s = 1 + Math.min(1, v / T1) * .25;
    if (v >= T1 && v < T2) { const a = (v - T1) / (T2 - T1) * 6.283; pitch = Math.cos(a); s = 1.25 + .45 * (1 - Math.cos(a)) / 2; }
    else if (v >= T2 && v < T3) { roll = Math.cos((v - T2) / (T3 - T2) * 6.283); s = 1.25; }
    else if (v >= T3) s = 1.25 + (v - T3) * .3;
    P.vsx = roll; P.vsc = s;
    const py = Math.abs(pitch) < .1 ? .1 * Math.sign(pitch || 1) : pitch, rx = Math.abs(roll) < .1 ? .1 * Math.sign(roll || 1) : roll;
    ctx.save(); ctx.translate(P.x, P.y); ctx.scale(s * rx, s * py);
    if (pitch < 0 || roll < 0) ctx.filter = 'brightness(.62) saturate(.8)';   // seeing the underside
    drawPlane(0, 0, { sc: 1, bank: 0, ang: 0, propOn: true, prop: P.prop, pilot: pitch > 0 && roll > 0, scarf: time * 9 });
    ctx.filter = 'none'; ctx.restore();
    if (v > T3) flame(P.x, P.y + 20 * s, 0, 1.2);   // afterburner
    // the victory plate
    if (v > .3) { const al = Math.min(1, (v - .3) * 3); ctx.save(); ctx.globalAlpha = al; plate(70, H * .3, 220, 50); crt(78, H * .3 + 8, 204, 34); crtText(LG === 'de' ? 'GESCHAFFT!' : 'VICTORY!', 180, H * .3 + 25, 26, 'center'); ctx.restore(); }
  } else if (!blink) drawPlane(P.x, P.y, { sc, bank: P.bank, ang: (P.spin || 0) + (state === 'play' && P.lf ? (Math.sin(time * 11) * .1 + Math.sin(time * 3.7) * .08) * P.lf : 0), propOn: P.propOn, prop: P.prop, pilot: !intro || introT > 1.5, scarf: time * 9, flash: P.hit > 0 ? P.hit * 3 : 0 });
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
// a struck shield flickers up as a coloured bubble around the ship
function shieldGlow(e) {
  if (!(e.shHit > 0)) return;
  const y = e.sy ?? e.y, r = (e.k === 'zep' ? 38 : e.r) + 5, a = e.shHit / .14;
  ctx.save(); ctx.globalAlpha = .55 * a; ctx.strokeStyle = e.shCol; ctx.lineWidth = 2;
  if (e.k === 'zep') { ctx.beginPath(); ctx.ellipse(e.x, y, 20, 42, 0, 0, 7); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(e.x, y, r, 0, 7); ctx.stroke(); }
  ctx.globalAlpha = .12 * a; ctx.fillStyle = e.shCol; ctx.fill(); ctx.restore();
}
function drawFx(f) {
  const a = Math.max(0, f.life / f.max);
  if (f.k === 'smoke') { ctx.fillStyle = f.dark ? `rgba(30,28,26,${a * .55})` : `rgba(70,67,62,${a * .6})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.6 - a * .6), 0, 7); ctx.fill(); }
  else if (f.k === 'steam') { ctx.fillStyle = `rgba(236,232,222,${a * .7})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.8 - a * .8), 0, 7); ctx.fill(); }
  else if (f.k === 'cog') { f.rot += f.vr * .016; drawGear(f.x, f.y, f.r, f.rot, a); }
  else if (f.k === 'spark') { if (f.col) { ctx.globalAlpha = a; ctx.fillStyle = f.col; } else ctx.fillStyle = `rgba(255,214,140,${a})`; ctx.fillRect(f.x - 1, f.y - 1, 2.2, 2.2); ctx.globalAlpha = 1; }
  else if (f.k === 'ring') { const x = f.ent ? f.ent.x : f.x, y = f.ent ? (f.ent.sy ?? f.y) : f.y; ctx.globalAlpha = a; ctx.strokeStyle = f.col; ctx.lineWidth = 2.5 * a + .5; ctx.beginPath(); ctx.arc(x, y, f.r * (f.grow ? 1.2 - a * .8 : 1.5 - a * .5), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  else if (f.k === 'flash') { ctx.fillStyle = `rgba(255,244,214,${a * .9})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.4 - a * .4), 0, 7); ctx.fill(); }
  else if (f.k === 'muzzle') { ctx.fillStyle = `rgba(255,236,190,${a})`; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, 7); ctx.fill(); }
  else if (f.k === 'plus') { ctx.fillStyle = `rgba(250,244,228,${a})`; ctx.font = '800 11px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText(f.txt, f.x, f.y - 10); }
}

// ---------- HUD: shield, fuel, gears, progress ----------
// HUD: a riveted brass panel with the shield and fuel gauges, a brass plaque with the gears and the day
function rivet(x, y) { ctx.fillStyle = '#5a3f1a'; ctx.beginPath(); ctx.arc(x + .4, y + .4, 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#e8c77a'; ctx.beginPath(); ctx.arc(x - .2, y - .2, 1.1, 0, 7); ctx.fill(); }
function plate(x, y, w, h) {
  ctx.fillStyle = 'rgba(10,8,6,.35)'; rr(x + 1.5, y + 2.5, w, h, 6); ctx.fill();                       // drop shadow
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#c99a4a'); g.addColorStop(.45, '#a77a33'); g.addColorStop(1, '#7a5520');
  ctx.fillStyle = g; rr(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = '#2b1c0e'; ctx.lineWidth = 1.2; rr(x, y, w, h, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,170,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 6, y + 1.5); ctx.lineTo(x + w - 6, y + 1.5); ctx.stroke();
  rivet(x + 3.8, y + 3.8); rivet(x + w - 3.8, y + 3.8); rivet(x + 3.8, y + h - 3.8); rivet(x + w - 3.8, y + h - 3.8);
}
function gauge(x, y, w, v, c1, c2, low) {
  // dark inset glass tube with tick marks, the level as a glowing fill
  ctx.fillStyle = '#1e1813'; rr(x, y, w, 9, 4.5); ctx.fill();
  const hi = Math.floor(time * 4) % 2 === 0;   // a low gauge pulses between bright and dark red
  if (v > 0) {
    const g = ctx.createLinearGradient(0, y, 0, y + 9); g.addColorStop(0, low ? (hi ? '#ffb0a0' : '#a84a3e') : c1); g.addColorStop(1, low ? (hi ? '#d8402e' : '#5e1e16') : c2);
    ctx.fillStyle = g; rr(x + 1.5, y + 1.5, Math.max(4, (w - 3) * v), 6, 3); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 4, y + 2.5); ctx.lineTo(x + w - 4, y + 2.5); ctx.stroke();   // glass shine
  ctx.strokeStyle = 'rgba(20,14,8,.55)'; ctx.beginPath(); for (let i = 1; i < 4; i++) { const tx = x + w * i / 4; ctx.moveTo(tx, y + 6); ctx.lineTo(tx, y + 9); } ctx.stroke();
  ctx.strokeStyle = '#2b1c0e'; ctx.lineWidth = 1; rr(x, y, w, 9, 4.5); ctx.stroke();
}
// green phosphor readout like Birdy's computer (VT323)
function crt(x, y, w, h) { ctx.fillStyle = '#06140a'; rr(x, y, w, h, 3); ctx.fill(); ctx.strokeStyle = '#2b1c0e'; ctx.lineWidth = 1; rr(x, y, w, h, 3); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = y + 2; yy < y + h; yy += 2) ctx.fillRect(x + 1, yy, w - 2, .7); }
function crtText(t, x, y, size, align = 'left', low = false) {
  ctx.font = `${size}px VT323, monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  const col = low ? (Math.floor(time * 4) % 2 ? '#ff6a50' : '#ffb0a0') : '#6dff8a';
  ctx.shadowColor = low ? 'rgba(255,90,60,.8)' : 'rgba(109,255,138,.75)'; ctx.shadowBlur = 4; ctx.fillStyle = col; ctx.fillText(t, x, y); ctx.shadowBlur = 0;
}
try { document.fonts && document.fonts.load('16px VT323'); } catch (_) {}   // make sure the canvas gets the computer font
let pauseHit = null;   // where the pause button sits in the HUD (canvas coordinates)
function drawHud() {
  if (!P || state === 'card') return;
  const top = SAFE + 6;
  // left: shield and fuel gauges on a slim brass plate
  plate(8, top, 112, 30);
  const sv = P.shield / P.max, fv = P.fuel / P.tank;
  ctx.save(); ctx.translate(18, top + 9.5); ctx.scale(.82, .82);
  ctx.fillStyle = '#e4ddcc'; ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -5.5); ctx.lineTo(5.2, -3.6); ctx.lineTo(4.4, 2.6); ctx.lineTo(0, 6.2); ctx.lineTo(-4.4, 2.6); ctx.lineTo(-5.2, -3.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#7a5a26'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 3.5); ctx.moveTo(-2.6, -.2); ctx.lineTo(2.6, -.2); ctx.stroke();
  ctx.restore();
  gauge(27, top + 5, 85, sv, '#f4f1ea', '#a9a397', sv < .3);
  ctx.save(); ctx.translate(18, top + 21); ctx.scale(.82, .82);
  ctx.fillStyle = '#5e4a35'; ctx.strokeStyle = '#2a2018'; ctx.lineWidth = 1.2; rr(-4.2, -5, 8.4, 10.5, 1.5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#e4d6b4'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-2.3, -2.2); ctx.lineTo(2.3, 3.2); ctx.moveTo(2.3, -2.2); ctx.lineTo(-2.3, 3.2); ctx.stroke();
  ctx.fillStyle = '#2a2018'; ctx.fillRect(-3.6, -7.2, 2.6, 2.4);
  ctx.restore();
  gauge(27, top + 16.5, 85, fv, '#f3d27a', '#b07a22', fv < .22);
  // right: green screen with the gear total, brass pause button
  const pw = 112, px = W - 8 - pw;
  plate(px, top, pw, 30);
  crt(px + 6, top + 5, 72, 20);
  drawGear(px + 15, top + 15, 5, time * .6, 1, true);
  crtText(String(bank) + (KIDS ? ' ☺' : '') + (LV.hard ? ' ☠' : ''), px + 74, top + 15.5, 16, 'right');   // all the gears you own
  const bx = px + pw - 17, by = top + 15, br = 11;
  ctx.fillStyle = 'rgba(10,8,6,.4)'; ctx.beginPath(); ctx.arc(bx + 1, by + 2, br, 0, 7); ctx.fill();
  const bg = ctx.createRadialGradient(bx - 3, by - 4, 2, bx, by, br); bg.addColorStop(0, '#e7c27a'); bg.addColorStop(.6, '#b08238'); bg.addColorStop(1, '#6e4c1a');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b1c0e'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#2b1c0e'; ctx.fillRect(bx - 4, by - 5, 2.8, 10); ctx.fillRect(bx + 1.2, by - 5, 2.8, 10);
  pauseHit = { x: bx, y: by, r: br + 10 };
  drawBossHud(top);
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
  // remember how the day was flown (the calendar marks it blue for easy, red for hard; hard stays hard)
  { const md = store.get('theend.modes', {}) || {}; if (store.get('theend.hard', false) === true) md[LV.n] = 'h'; else if (!md[LV.n]) md[LV.n] = 'e'; store.set('theend.modes', md); }
  if (LV.n === unlocked) { unlocked = Math.min(MAXLV, LV.n + 1); store.set('theend.level', LV.n + 1); }
  else if (LV.n > unlocked) {
    // a day away from the normal run: mark it flown and open just the next day
    const w = wonSet(); if (!w.includes(LV.n)) { w.push(LV.n); store.set('theend.won', w); }
    const o = openSet(); if (LV.n < MAXLV && !o.includes(LV.n + 1)) { o.push(LV.n + 1); store.set('theend.open', o); }
  }
  store.set('theend.sel', Math.min(MAXLV, LV.n + 1)); $('nextBtn').hidden = LV.n >= MAXLV;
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
// coming back with the browser's back button can show a cached copy of this page: reload so bought/sold upgrades count
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.04, (now - last) / 1000); last = now;
  if (LV && state !== 'paused' && state !== 'card') update(dt);
  if (LV) planAhead();
  render(); syncHangar();
  requestAnimationFrame(frame);
}
layout();
// a flight is always started from the card; show the next unplayed level, or ?level=n
{ const q = +new URLSearchParams(location.search).get('level'); if (isOpen(q)) sel = q; }
if (!isOpen(sel)) sel = unlocked; startLevel(sel);
requestAnimationFrame(frame);
window.__theend = { get boss() { return boss; }, get state() { return state; }, get P() { return P; }, get LV() { return LV; }, get dist() { return dist; }, startLevel, set dist(v) { dist = v; }, ents: () => ents, items: () => items };
})();
