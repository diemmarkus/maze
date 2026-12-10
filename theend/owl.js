// The End – intro scene. Everything moves from one requestAnimationFrame loop (no CSS animation).
(() => {
const $ = id => document.getElementById(id);
const svg = $('s'), body = document.body, say = $('say'), hint = $('hint'), plate = $('plate');
const owlPos = $('owlPos'), headG = $('headG'), browsG = $('browsG');
const wL = $('wL'), wR = $('wR'), tail = $('tail');
const pup = { L: $('pupL'), R: $('pupR') }, lid = { L: $('lidL'), R: $('lidR') };
const lever = $('lever'), clack = $('clack'), arm = $('arm'), r = [$('r1'), $('r2'), $('r3')], hand = $('hand');
const needle = $('needle'), steamG = $('steamG'), valve = $('valve'), bulb = $('bulb'), stub = $('stub'), light = $('light'), boom = $('boom'), flash = $('flash');
const NS = 'http://www.w3.org/2000/svg';
const winClouds = $('winClouds');
const blinds = $('blinds'), blindSlats = $('blindSlats'), blindBar = $('blindBar'), blindCords = $('blindCords');
const BLIND_DOWN = 540, BLIND_UP = -96; let blindY = BLIND_DOWN, blindT = BLIND_DOWN;
const blindsUp = (ms = 700) => { const r = run; setTimeout(() => { if (r !== run || body.classList.contains('dark')) return; blindT = BLIND_UP; if (typeof pcBoot === 'function') pcBoot(400); }, ms); };
const steam = Array.from({ length: 9 }, () => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', 150); c.setAttribute('cy', 92); steamG.appendChild(c); return c; });
const sparkG = document.createElementNS(NS, 'g'); sparkG.setAttribute('pointer-events', 'none'); svg.appendChild(sparkG);
// falling window glass lives behind Birdy
const glassG = document.createElementNS(NS, 'g'); glassG.setAttribute('pointer-events', 'none'); svg.insertBefore(glassG, owlPos);
let sparks = [], fizzleUntil = 0;
function spark(x, y, vx, vy, life = 1) {
  const el = document.createElementNS(NS, 'line'); el.setAttribute('stroke-linecap', 'round');
  sparkG.appendChild(el); sparks.push({ el, x, y, vx, vy, life, max: life, bounced: 0 });
}
function stepSparks() {
  if (performance.now() < fizzleUntil && Math.random() < .35) spark(198 + Math.random() * 6, 50, (Math.random() - .5) * 3, Math.random() * 1.5, .7 + Math.random() * .6);
  sparks = sparks.filter(p => {
    const px = p.x, py = p.y;
    p.vy += .22; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.life -= .011;
    if (p.y > 616 && p.vy > 0 && p.bounced < 2) { p.y = 616; p.vy *= -.35; p.vx *= .6; p.bounced++; }
    const a = Math.max(0, p.life / p.max), hot = a > .6 ? '#fff1b8' : a > .3 ? '#ffc04a' : '#ff7a2a';
    p.el.setAttribute('x1', px.toFixed(1)); p.el.setAttribute('y1', py.toFixed(1)); p.el.setAttribute('x2', (p.x + p.vx * .6).toFixed(1)); p.el.setAttribute('y2', (p.y + p.vy * .6).toFixed(1));
    p.el.setAttribute('stroke', hot); p.el.setAttribute('stroke-width', (1 + a * 2).toFixed(1)); p.el.setAttribute('opacity', Math.min(1, a * 1.4).toFixed(2));
    if (p.life <= 0) { p.el.remove(); return false; }
    return true;
  });
}
let valveOpen = false, valveAng = 0, valveTo = 0, steamRate = 1, steamPhase = 0, gauge = 42, quake = 0, bulbSwing = 0, bulbSwingV = 0;

// owl placement in the room (owl art is drawn in a 600×720 box, feet at y≈632)
const DROP = 49; // Birdy stands a bit lower in the room
const K = .62, OX = 205 - 300 * K, OY = 616 + DROP - 632 * K;
const toOwl = (x, y) => ({ x: (x - OX) / K, y: (y - OY) / K });

// eye geometry in owl coordinates
const EYE = { L: { cx: 225, cy: 290, bx: 260, by: 296 }, R: { cx: 375, cy: 290, bx: 378, by: 298 } };
const RX = 42, RY = 68;

// ---------- springs ----------
const spring = (v = 0, k = .12, d = .72) => ({ v, x: v, t: v, s: 0, k, d });
const step = sp => { sp.s = (sp.s + (sp.t - sp.x) * sp.k) * sp.d; sp.x += sp.s; return sp.x; };
const S = {
  squash: spring(0, .2, .68), tilt: spring(0, .08, .78), brow: spring(0, .15, .7),
  wingL: spring(0, .14, .7), wingR: spring(0, .14, .7), tail: spring(0, .05, .9),
  lidL: spring(0, .45, .5), lidR: spring(0, .45, .5),
  pLx: spring(0, .22, .62), pLy: spring(0, .22, .62), pRx: spring(0, .22, .62), pRy: spring(0, .22, .62),
};
let quaking = false, hopY = 0, hopV = 0, shake = 0, armLen = 0, armOn = false;

// ---------- state ----------
let stage = 'dark', run = 0, darkLoop, hintT;
let target = null, forced = null, held = false, lastMove = 0;
const lidBase = { L: 0, R: 0 }, blinkUntil = { L: 0, R: 0 }, squintUntil = { L: 0, R: 0 };

function hop(power = 6) { if (hopY === 0) { hopV = -power; S.squash.s += .12; } }
function wiggle() { S.wingL.s += 6; S.wingR.s -= 6; S.tail.s += 4; }
function blink(side, ms = 140) { const t = performance.now() + ms; if (side !== 'R') blinkUntil.L = t; if (side !== 'L') blinkUntil.R = t; }

// ---------- main loop ----------
let t0 = performance.now(), last = t0;
function frame(now) {
  const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
  const dark = body.classList.contains('dark');

  // bounce / breathe / hop
  if (dark && stage === 'dark') S.squash.t = Math.sin(t * 3.6) * .035;
  else S.squash.t = Math.sin(t * 1.7) * .012;
  if (hopY < 0 || hopV < 0) { hopV += .55; hopY += hopV; if (hopY >= 0) { hopY = 0; hopV = 0; S.squash.s += .14; } }
  const bob = dark && stage === 'dark' ? Math.sin(t * 3.6) * 9 : 0;
  const q = step(S.squash), sx = 1 + q * .7, sy = 1 - q;
  owlPos.setAttribute('transform', `translate(${OX} ${OY + bob + hopY}) scale(${K}) translate(300 632) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-300 -632)`);

  // where to look
  let L = forced || (held && target) || (typeof flyPt === 'function' && flyPt()) || target || (idleGaze.user ? null : idleGaze.pt);
  const o = L ? toOwl(L.x, L.y) : { x: 300, y: 290 };
  for (const side of ['L', 'R']) {
    const e = EYE[side], dx = o.x - e.cx, dy = o.y - e.cy, d = Math.hypot(dx, dy) || 1, s = L ? Math.min(1, d / 160) : 0;
    // looking at you = the pupils sit where they are drawn in the art
    S['p' + side + 'x'].t = L ? e.cx + dx / d * RX * s - e.bx : 0;
    S['p' + side + 'y'].t = L ? e.cy + dy / d * RY * s - e.by : 0;
    pup[side].setAttribute('transform', `translate(${step(S['p' + side + 'x']).toFixed(1)} ${step(S['p' + side + 'y']).toFixed(1)})`);
    const lt = now < blinkUntil[side] ? 1 : now < squintUntil[side] ? .62 : lidBase[side];
    S['lid' + side].t = lt;
    const a = Math.max(0, Math.min(1, step(S['lid' + side])));
    lid[side].setAttribute('transform', `translate(0 ${(-270 + a * 262).toFixed(1)})`);
  }

  // head tilts toward the finger, shakes when hurt
  S.tilt.t = forced ? -6 : Math.max(-8, Math.min(8, (o.x - 300) / 28));
  const sh = shake > 0 ? Math.sin(now / 28) * shake : 0; shake = Math.max(0, shake - .25);
  headG.setAttribute('transform', `rotate(${(step(S.tilt) + sh).toFixed(2)} 300 430)`);
  browsG.setAttribute('transform', `translate(0 ${step(S.brow).toFixed(1)})`);

  // wings, scarf tail
  S.wingL.t = armOn ? 28 : Math.sin(t * 1.7) * 2; S.wingR.t = -Math.sin(t * 1.7) * 2;
  wL.setAttribute('transform', `rotate(${step(S.wingL).toFixed(2)} 234 460)`);
  wR.setAttribute('transform', `rotate(${step(S.wingR).toFixed(2)} 366 460)`);
  S.tail.t = Math.sin(t * 1.3) * 4;
  tail.setAttribute('transform', `rotate(${step(S.tail).toFixed(2)} 343 452)`);

  // telescopic arm
  const tip = { x: OX + 156 * K, y: OY + 492 * K + hopY }, goal = { x: 19, y: 461 };
  const ang = Math.atan2(goal.y - tip.y, goal.x - tip.x) * 180 / Math.PI, full = Math.hypot(goal.x - tip.x, goal.y - tip.y);
  armLen += ((armOn ? full : 0) - armLen) * .14;
  arm.setAttribute('opacity', armLen > 2 ? 1 : 0);
  arm.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
  const seg = armLen / 3;
  r.forEach((el, i) => { el.setAttribute('x', (i * seg * .94 - (i ? 0 : 4)).toFixed(1)); el.setAttribute('width', Math.max(0, seg + 4).toFixed(1)); });
  hand.setAttribute('transform', `translate(${armLen.toFixed(1)} 0)`);

  // blinds glide up or down
  blindY += (blindT - blindY) * .022;
  if (body.classList.contains('winvis') && blindY > BLIND_DOWN - 4) body.classList.remove('winvis'); // shade is down: now it is really dark
  { const top = -90, h = Math.max(0, blindY - top);
    blindSlats.setAttribute('height', h.toFixed(1)); blindBar.setAttribute('y', (blindY - 4).toFixed(1));
    blindCords.setAttribute('d', `M120 ${top}V${(blindY - 4).toFixed(1)}M280 ${top}V${(blindY - 4).toFixed(1)}`);
    blinds.setAttribute('opacity', blindY < -80 ? 0 : 1); }
  // outside the factory window: clouds drift past the parked biplane
  winClouds.setAttribute('transform', `translate(${(((t * 2) % 120) - 60).toFixed(1)} 0)`);
  // room: steam puffs and a twitchy gauge
  steamRate += ((valveOpen ? 4.5 : 1) - steamRate) * .04; steamPhase += dt * steamRate / 3.2;
  const live = valveOpen ? 9 : 3;
  steam.forEach((c, i) => {
    const p = (steamPhase + i / live) % 1, on = i < live, big = valveOpen ? 1.8 : 1;
    c.setAttribute('transform', `translate(${(p * (14 + (i % 3) * 10 * (big - 1))).toFixed(1)} ${(-p * 60 * big).toFixed(1)})`);
    c.setAttribute('r', ((5 + p * 10) * big).toFixed(1));
    c.setAttribute('opacity', on ? (p < .2 ? p * 2.5 : (1 - p) * (valveOpen ? .8 : .6)).toFixed(2) : 0);
  });
  gauge += ((valveOpen ? 118 : 42) - gauge) * .03;
  needle.setAttribute('transform', `rotate(${(gauge + Math.sin(t * 2.6) * (valveOpen ? 4 : 8) + Math.sin(t * (valveOpen ? 23 : 7.3)) * 3).toFixed(1)} 352 214)`);
  valveAng += (valveTo - valveAng) * .08;
  valve.setAttribute('transform', `translate(96 104) rotate(${valveAng.toFixed(1)})`);
  bulbSwingV = (bulbSwingV - bulbSwing * .02) * .97; bulbSwing += bulbSwingV;
  bulb.setAttribute('transform', `rotate(${bulbSwing.toFixed(2)} 200 30)`);
  quake *= .9; if (quake > .3) { svg.style.transform = `translate(${((Math.random() - .5) * quake).toFixed(1)}px,${((Math.random() - .5) * quake).toFixed(1)}px)`; quaking = true; } else if (quaking) { svg.style.transform = ''; quaking = false; }

  stepSparks();
  stepGlass();
  stepEngine(t);
  stepFly(t, dt);
  // the line in the picture glows on after the light goes out, fading away over a few seconds
  if (dark !== wasDark) { if (dark && litOnce) glowFrom = t; wasDark = dark; if (!dark) { glowFrom = -99; litOnce = true; } }
  { const k = dark ? (t - glowFrom) / 8 : 1, o = k < 1 ? (1 - k) ** 1.6 * (.9 + Math.random() * .1) : 0;
    lineGlow.setAttribute('opacity', o.toFixed(3)); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// idle gaze: keeps coming back to look straight at you, with glances around in between
const idleGaze = { user: true, pt: null };
(function gaze() {
  if (idleGaze.user) { idleGaze.user = false; idleGaze.pt = { x: 205 + (Math.random() < .5 ? -1 : 1) * (60 + Math.random() * 120), y: OY + 290 * K + (Math.random() - .5) * 30 }; setTimeout(gaze, 1200 + Math.random() * 1600); }
  else { idleGaze.user = true; blink(); setTimeout(gaze, 2200 + Math.random() * 2600); }
})();

// random blinks
(function loop() { if (stage !== 'ouch') blink(Math.random() < .8 ? 'both' : (Math.random() < .5 ? 'L' : 'R')); setTimeout(loop, 1600 + Math.random() * 2800); })();

// ---------- input ----------
const toSvg = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
svg.addEventListener('pointermove', ev => { target = toSvg(ev); lastMove = performance.now(); });
addEventListener('pointerup', () => { held = false; lastMove = performance.now(); });
addEventListener('pointercancel', () => { held = false; });
setInterval(() => { if (!held && target && performance.now() - lastMove > 2600) target = null; }, 500);

// ---------- language: German / English (shared with Jonas' other games) ----------
const DE = {"Hello?": "Hallo?","Hi there…": "Hallöchen…","Is someone there?": "Ist da jemand?","Ouch! That hurt!": "Autsch! Das tat weh!","Phew…": "Puh…","Hang on. The switch…": "Moment. Der Schalter…","Ah. That’s better.": "Ah. Schon besser.","Forgive the state of me. Long war. Longer parties.": "Verzeih meinen Zustand. Langer Krieg. Noch längere Feiern.","Pop. Lucky you – the gas went out the window.": "Plopp. Glück gehabt – das Gas ist durchs Fenster raus.","Pop. That was my last bulb.": "Plopp. Das war meine letzte Birne.","WHOA!": "WOAH!","Thanks for nothing.": "Danke für nichts.","Careful. That’s old glass.": "Vorsicht. Das ist altes Glas.","Don’t you dare.": "Wag es ja nicht.","Hey. Hands off the window.": "He. Finger weg vom Fenster.","It’s holding… barely.": "Hält noch… gerade so.","Stop knocking.": "Hör auf zu klopfen.","That one’s tougher than it looks.": "Die ist zäher, als sie aussieht.","Oh, wonderful. Now there’s a draught.": "Na wunderbar. Jetzt zieht’s.","There goes another one.": "Da geht die nächste.","I’m sending you the bill.": "Die Rechnung schick ich dir.","Who taught you manners?": "Wer hat dir Manieren beigebracht?","Fine. Smash it all. See if I care.": "Schön. Hau alles kaputt. Ist mir doch egal.","Link copied. Send it to a friend.": "Link kopiert. Schick ihn einem Freund.","…oh. Not again.": "…oh. Nicht schon wieder.","Easy on the pressure, friend…": "Langsam mit dem Druck, Freundchen…","Thank you.": "Danke.","It’s already broken. Happy now?": "Die ist schon kaputt. Zufrieden?","Ah, the old clock. Settings.": "Ah, die alte Uhr. Einstellungen.","The flight calendar. Pick a day.": "Der Flugkalender. Such dir einen Tag aus.","Extra protection turned on!": "Extra-Schutz eingeschaltet!","Extra protection off. Brave.": "Extra-Schutz aus. Mutig.","Again?! Seriously?": "Schon wieder?! Im Ernst?","Hey! Watch it.": "He! Pass doch auf.","Mind the eyes. They’re the only originals.": "Vorsicht, die Augen. Die sind noch original.","Steady on.": "Immer langsam.","Twelve campaigns. Thirteen hangovers.": "Zwölf Feldzüge. Dreizehn Kater.","Do you mind? I was brooding.": "Darf ich bitten? Ich hab gerade gegrübelt.","I see you. Both of you. Wait…": "Ich seh dich. Euch beide. Moment…","As an app: Share ⬆︎ → “Add to Home Screen”": "Als App: Teilen ⬆︎ → „Zum Home-Bildschirm“","As an app: browser menu ⋮ → “Install app”": "Als App: Browser-Menü ⋮ → „App installieren“","Back in one piece!": "Heil zurück!","Still flying, then.": "Fliegst also noch.","Nice landing. Mostly.": "Schöne Landung. Größtenteils.", "Hey! Who’s starting my plane?!": "He! Wer startet da mein Flugzeug?!", "Well. At least she still runs.": "Na. Wenigstens läuft sie noch.", "She’s already running, thank you.": "Die läuft schon, danke.", "The old terminal. Still works.": "Das alte Terminal. Läuft noch.", "Patience. It’s booting.": "Geduld. Er fährt hoch.", "It’s off.": "Der ist aus.", "Got it!": "Erwischt!", "Nice catch.": "Guter Fang.", "Bless you.": "Gesundheit.", "That one won’t bother us again.": "Die nervt uns nicht mehr.", "Seven flies! That’s worth 100 gears.": "Sieben Fliegen! Das sind 100 Zahnräder wert.", "…and that was the last of the fuel.": "…und das war der letzte Sprit.", "Tank’s dry. She won’t run.": "Tank ist leer. Die springt nicht an.", "Were you playing on my console?": "Hast du etwa auf meiner Konsole gespielt?"};
let LANGC = 'de';
try { const v = localStorage.getItem('irrgarten.lang'); if (v === 'de' || v === 'en') LANGC = v; else if (!(navigator.language || 'de').startsWith('de')) LANGC = 'en'; } catch (_) {}
const tr = t => (LANGC === 'de' && DE[t]) || t;
function applyLang() {
  if (typeof syncPC === 'function') try { syncPC(); } catch (_) {}
  document.documentElement.lang = LANGC;
  const st = document.getElementById('setTitle'); if (st) st.textContent = LANGC === 'de' ? 'EINSTELLUNGEN' : 'SETTINGS';
  const tag = document.getElementById('langTag'); if (tag) tag.textContent = LANGC.toUpperCase();
  const lab = { setShare: ['Spiel teilen', 'Share the game'], setReload: ['Spiel neu laden', 'Reload the game'] };
  for (const id in lab) { const b = document.getElementById(id); if (b) b.setAttribute('aria-label', lab[id][LANGC === 'de' ? 0 : 1]); }
  const hint = document.getElementById('hint'); if (hint) hint.textContent = LANGC === 'de' ? 'tipp auf die Augen' : 'tap the eyes';
}
// ---------- speech ----------
let sayT;
function talk(text, loud) {
  text = tr(text);
  say.textContent = text; say.classList.toggle('loud', !!loud);
  const p = svg.createSVGPoint(); p.x = 205; p.y = 250 + DROP; const qq = p.matrixTransform(svg.getScreenCTM());
  say.style.left = qq.x + 'px'; say.style.top = Math.max(qq.y, say.offsetHeight + 64) + 'px';
  say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), 2600);
}

// ---------- story ----------
const sleep = ms => new Promise(res => setTimeout(res, ms));
const lit = on => body.classList.toggle('dark', !on);
const darkLines = ['Hello?', 'Hi there…', 'Hello?', 'Is someone there?'];

function start() {
  run++; if (typeof pcOff === 'function') pcOff(); if (typeof stopEngine === 'function') stopEngine(); blindY = blindT = BLIND_DOWN; body.classList.remove('winvis'); bulb.setAttribute('opacity', 1); bulbBroken = false; $('bulbGlass').setAttribute('opacity', 1); stub.setAttribute('opacity', 0); light.setAttribute('opacity', 1); svg.style.transform = ''; stage = 'dark'; lit(false); plate.style.display = 'none'; showInstall(false); forced = null; armOn = false; if (typeof clearFlies === 'function') clearFlies();
  lever.removeAttribute('transform'); S.brow.t = 0;
  let i = 0; clearInterval(darkLoop); talk(darkLines[i++]);
  darkLoop = setInterval(() => talk(darkLines[i++ % darkLines.length]), 2600);
  clearTimeout(hintT); hint.classList.remove('on');
  hintT = setTimeout(() => stage === 'dark' && hint.classList.add('on'), 180000); // only after 3 minutes in the dark
}

async function ouch() {
  const id = run; stage = 'ouch'; clearInterval(darkLoop); hint.classList.remove('on');
  lidBase.L = lidBase.R = 1; shake = 7; S.squash.s += .1; S.brow.t = 8;
  talk('Ouch! That hurt!', 1); await sleep(1500); if (id !== run) return;
  lidBase.L = lidBase.R = 0; S.brow.t = 0;
  talk('Phew…'); await sleep(1200); if (id !== run) return;
  talk('Hang on. The switch…'); forced = { x: 19, y: 440 }; await sleep(1100); if (id !== run) return;
  armOn = true; await sleep(800); if (id !== run) return;
  lever.setAttribute('transform', 'rotate(180 30 428)'); clack.setAttribute('opacity', '1');
  for (const [on, ms] of [[1, 60], [0, 140], [1, 40], [0, 240], [1, 0]]) { lit(on); if (ms) await sleep(ms); }
  setTimeout(() => clack.setAttribute('opacity', '0'), 800);
  blindsUp(900);
  setTimeout(() => { if (id === run) { plate.style.display = 'block'; showInstall(true); } }, 500);
  armOn = false; forced = null; S.brow.t = -10; hop(7); wiggle();
  talk('Ah. That’s better.'); await sleep(1500); if (id !== run) return;
  S.brow.t = 0; await sleep(600);
  talk('Forgive the state of me. Long war. Longer parties.'); await sleep(2800); if (id !== run) return;
  stage = 'lit';
}

// the bulb just pops: glass rains down, the bare filament keeps glowing, the light stays on
let bulbBroken = false;
function burst(gasOut) {
  bulbBroken = true;
  $('bulbGlass').setAttribute('opacity', 0); stub.setAttribute('opacity', 1);
  flash.setAttribute('opacity', .25); setTimeout(() => flash.setAttribute('opacity', 0), 80);
  for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3.5; spark(200, 60, Math.cos(a) * v, Math.sin(a) * v - 1, .7 + Math.random() * .6); }
  for (let i = 0; i < 10; i++) {
    const el = document.createElementNS(NS, 'path'), sz = 2 + Math.random() * 4;
    el.setAttribute('d', `M0 0l${sz} ${sz * .4}l-${sz * .6} ${sz}z`); el.setAttribute('fill', '#fff3d0'); el.setAttribute('fill-opacity', '.8'); el.setAttribute('stroke', '#fff'); el.setAttribute('stroke-width', '.5'); glassG.appendChild(el);
    glass.push({ el, x: 194 + Math.random() * 12, y: 50 + Math.random() * 20, vx: (Math.random() - .5) * 3, vy: -Math.random() * 2, rot: Math.random() * 360, vr: (Math.random() - .5) * 20, life: 1, rest: 0 });
  }
  shake = 2; S.brow.t = -8; blink(); setTimeout(() => S.brow.t = 0, 900);
  if (gasOut) { valveOpen = false; valveTo = Math.round(valveTo / 360) * 360; }
  talk(gasOut ? 'Pop. Lucky you – the gas went out the window.' : 'Pop. That was my last bulb.');
}

// easter egg: full pressure + bulb = boom
async function explode() {
  const id = ++run; stage = 'boom'; plate.style.display = 'none'; showInstall(false); pcSkull(false);
  flash.setAttribute('opacity', 1); quake = 26;
  bulb.setAttribute('opacity', 0); stub.setAttribute('opacity', 1); light.setAttribute('opacity', 0);
  // shards, sparks and smoke flying out of the bulb
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9, kind = i < 12 ? 'shard' : i < 20 ? 'spark' : 'smoke';
    const el = document.createElementNS(NS, kind === 'shard' ? 'path' : 'circle');
    if (kind === 'shard') { el.setAttribute('d', 'M0 -5l3 8l-6 0z'); el.setAttribute('fill', '#e8f0ee'); }
    else if (kind === 'spark') { el.setAttribute('r', 2.5); el.setAttribute('fill', '#ffb347'); }
    else { el.setAttribute('r', 10); el.setAttribute('fill', '#6b625a'); }
    boom.appendChild(el); parts.push({ el, kind, x: 200, y: 58, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (kind === 'smoke' ? 1 : 2), rot: Math.random() * 360, vr: (Math.random() - .5) * 30, life: 1 });
  }
  for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 10; spark(200, 58, Math.cos(a) * v, Math.sin(a) * v - 3, 1.4 + Math.random() * 1.6); }
  fizzleUntil = performance.now() + 4500; // the broken socket keeps fizzling in the dark
  const ring = document.createElementNS(NS, 'circle'); ring.setAttribute('cx', 200); ring.setAttribute('cy', 58); ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', '#ffd27a'); boom.appendChild(ring);
  lidBase.L = lidBase.R = 0; S.brow.t = -16; hop(10); shake = 6; S.wingL.s += 14; S.wingR.s -= 14;
  talk('WHOA!', 1);
  const t1 = performance.now();
  await new Promise(res => (function anim(now) {
    const k = (now - t1) / 1000;
    if (k > .12 && !body.classList.contains('dark')) lit(false); // lamp is gone: room goes dark at once
    flash.setAttribute('opacity', Math.max(0, 1 - k * 2.2).toFixed(2));
    ring.setAttribute('r', (k * 420).toFixed(0)); ring.setAttribute('stroke-width', Math.max(0, 18 - k * 30).toFixed(1)); ring.setAttribute('opacity', Math.max(0, 1 - k * 1.8).toFixed(2));
    for (const p of parts) {
      p.vy += p.kind === 'smoke' ? -.02 : .35; p.vx *= p.kind === 'smoke' ? .95 : .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= p.kind === 'smoke' ? .008 : .012;
      p.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(0)})${p.kind === 'smoke' ? ` scale(${(1 + (1 - p.life) * 3).toFixed(2)})` : ''}`);
      p.el.setAttribute('opacity', Math.max(0, p.kind === 'smoke' ? p.life * .7 : p.life).toFixed(2));
    }
    k < 1.6 ? requestAnimationFrame(anim) : res();
  })(t1));
  boom.replaceChildren();
  if (id !== run) return;
  valveOpen = false; valveTo = Math.round(valveTo / 360) * 360;
  start(); pcSkull(true); talk('Thanks for nothing.');
}

// ---------- flight calendar (levels) and the kids-mode helmet ----------
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
const cal = $('cal'), calOv = $('calOv'), kidhelm = $('kidhelm');
// 365 levels, one for every day of the year. Each month has its own landscape (farmland, mountains,
// town in turn) and the four seasons go round the year.
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MAXLV = 365;
const MONTHS = { de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const SEASONS = { de: ['Winter', 'Frühling', 'Sommer', 'Herbst'], en: ['Winter', 'Spring', 'Summer', 'Autumn'] };
const LANDS = { de: ['Felder', 'Berge', 'Stadt'], en: ['Farmland', 'Mountains', 'Town'] };
const WK = { de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] };
// the flying year runs from 1 March to 28 February; months stay real months (0 = January)
const MORDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1], posOf = m => (m + 10) % 12;
const levelOf = (m, d) => MORDER.slice(0, posOf(m)).reduce((a, mm) => a + MDAYS[mm], 0) + d;
const dateOf = n => { let p = 0; n = Math.max(1, Math.min(MAXLV, n)); while (n > MDAYS[MORDER[p]]) { n -= MDAYS[MORDER[p]]; p++; } return { m: MORDER[p], d: n }; };
const seasonOfMonth = m => m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
// "theend.level" is the next day in the normal run of the year; single days opened by the cheat
// ("level <month>") and finished away from that run live in "theend.open" / "theend.won"
const isOpen = n => n <= Math.min(MAXLV, store.get('theend.level', 1)) || (store.get('theend.open', []) || []).includes(n);
const wonHard = n => (store.get('theend.modes', {}) || {})[n] === 'h';   // days flown before this was kept count as easy
const EASY_INK = '#2c4f86', HARD_INK = '#a3271a';
const isWon = n => n < store.get('theend.level', 1) || (store.get('theend.won', []) || []).includes(n);
const progress = () => { const unlocked = Math.min(MAXLV, store.get('theend.level', 1)), want = store.get('theend.sel', unlocked); return { unlocked, sel: isOpen(want) ? Math.max(1, Math.min(MAXLV, want)) : unlocked }; };
// demo mode: 'theend.demo' holds the real game while it runs (settings like kids mode stay as they are)
const DEMO_KEEP = ['theend.demo', 'theend.kids'];
const demoOn = () => { try { return localStorage.getItem('theend.demo') !== null; } catch (_) { return false; } };
// ---------- medals: one for every finished month, pinned to Birdy's chest under the scarf ----------
const RIBBON = ['#2f5d8a', '#c9c2b4', '#4f8a3a', '#d8a23a', '#a3271a', '#6b3d8a', '#2f7a7a', '#c25a2a', '#8a6a2a', '#3a4a6a', '#7a2a3a', '#5a6a3a']; // March … February
const monthDone = m => { for (let d = 1; d <= MDAYS[m]; d++) if (!isWon(levelOf(m, d))) return false; return true; };
const medalsWon = () => MORDER.filter(monthDone);
function syncMedals() {
  let g = $('medals');
  if (!g) { g = document.createElementNS(NS, 'g'); g.id = 'medals'; g.setAttribute('stroke', '#24170E'); g.setAttribute('stroke-linejoin', 'round'); $('lower').appendChild(g); }
  g.replaceChildren();
  // two rows of six on the left of the chest, clear of the hanging scarf; later rows overlap the earlier ones a little
  medalsWon().forEach((m, i) => {
    const row = i / 6 | 0, col = i % 6, x = 252 + col * 13 + row * 6, y = 478 + row * 30, c = RIBBON[posOf(m)];
    const one = document.createElementNS(NS, 'g');
    one.innerHTML = `<path d="M${x - 5} ${y}h10l-2 14h-6z" fill="${c}" stroke-width="2.4"/>`
      + `<path d="M${x - 1} ${y + 1}v12" stroke="#f4ead2" stroke-width="1.4" opacity=".7"/>`
      + `<circle cx="${x}" cy="${y + 20}" r="7.5" fill="#e7c27a" stroke-width="2.6"/>`
      + `<path d="M${x} ${y + 15.5}l1.4 3h3.2l-2.6 2l1 3.2l-3-1.9l-3 1.9l1-3.2l-2.6-2h3.2z" fill="#b8893a" stroke="none"/>`;
    g.appendChild(one);
  });
}
// a month that was finished since the last visit: Birdy is told about his new medal
function announceMedals() {
  const got = medalsWon(), had = store.get('theend.medals', []) || [], fresh = got.filter(m => !had.includes(m));
  store.set('theend.medals', got);
  if (!fresh.length) return false;
  const de = LANGC === 'de', names = fresh.map(m => MONTHS[LANGC][m]).join(de ? ' und ' : ' and ');
  talk(de ? `Eine Medaille! Für den ${names}!` : `A medal! For ${names}!`, 1); hop(9); wiggle();
  return true;
}
function syncWall() {
  const { unlocked, sel } = progress(), { m, d } = dateOf(sel);
  $('calNum').textContent = d;
  $('calMonS').textContent = MONTHS[LANGC][m].slice(0, 3).toUpperCase();
  plate.href = 'fly/?level=' + sel;
  // a week of little days around the chosen one; finished days are crossed off
  const g = $('calGrid'); g.replaceChildren();
  for (let i = 0; i < 14; i++) {
    const n = sel - 6 + i; if (n < 1 || n > MAXLV) continue;
    const x = 237 + (i % 7) * 8.5, y = 210 + Math.floor(i / 7) * 10, r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 6.5); r.setAttribute('height', 7);
    r.setAttribute('fill', isWon(n) ? '#d9c9a6' : '#f4ead2'); r.setAttribute('stroke', n === sel ? '#a3271a' : '#6b543a'); r.setAttribute('stroke-width', n === sel ? 1.4 : .8); g.appendChild(r);
    if (isWon(n)) { const xx = document.createElementNS(NS, 'path'); xx.setAttribute('d', `M${x + 1} ${y + 1}l4.5 5m0 -5l-4.5 5`); xx.setAttribute('stroke', wonHard(n) ? HARD_INK : EASY_INK); xx.setAttribute('stroke-width', 1.1); g.appendChild(xx); }
  }
  kidhelm.classList.toggle('on', store.get('theend.kids', false) === true);
}
let calM = 0;
function drawMonth() {
  const { unlocked, sel } = progress(), days = $('days'), m = calM, now = new Date();
  $('calMon').textContent = MONTHS[LANGC][m].toUpperCase();
  $('calSub').textContent = SEASONS[LANGC][seasonOfMonth(m)] + ' · ' + LANDS[LANGC][posOf(m) % 3];
  $('calPrev').disabled = posOf(m) <= 0; $('calNext').disabled = posOf(m) >= 11;
  $('wk').replaceChildren(...WK[LANGC].map(t => { const e = document.createElement('span'); e.textContent = t; return e; }));
  days.replaceChildren();
  const y0 = now.getMonth() >= 2 ? now.getFullYear() : now.getFullYear() - 1, year = m >= 2 ? y0 : y0 + 1;   // March–Feb of the current flying year
  const first = (new Date(year, m, 1).getDay() + 6) % 7;   // Monday first
  for (let i = 0; i < first; i++) days.appendChild(document.createElement('i'));
  for (let d = 1; d <= MDAYS[m]; d++) {
    const n = levelOf(m, d), b = document.createElement('button'); b.textContent = d;
    b.setAttribute('aria-label', 'Level ' + n);
    if (!isOpen(n)) b.disabled = true;
    if (isWon(n)) b.classList.add('done', wonHard(n) ? 'hard' : 'easy');
    if (n === sel) b.classList.add('now');
    if (d === MDAYS[m]) { b.classList.add('boss'); b.title = LANGC === 'de' ? 'Boss-Maschine' : 'Boss machine'; }   // the month ends with a boss machine
    if (now.getMonth() === m && now.getDate() === d) b.classList.add('today');
    b.onclick = () => { store.set('theend.sel', n); location.href = 'fly/?level=' + n; };
    days.appendChild(b);
  }
  let done = 0; for (let d = 1; d <= MDAYS[m]; d++) if (isWon(levelOf(m, d))) done++;
  // easy / hard switch
  const hard = store.get('theend.hard', false) === true;
  for (const b of $('diff').children) { const d = b.dataset.d === '1'; b.textContent = d ? (LANGC === 'de' ? 'SCHWER' : 'HARD') : (LANGC === 'de' ? 'LEICHT' : 'EASY'); b.setAttribute('aria-checked', d === hard); }
  $('calFoot').innerHTML = (LANGC === 'de' ? `${done} von ${MDAYS[m]} Tagen geflogen` : `${done} of ${MDAYS[m]} days flown`)
    + `<span class="lg"><b style="color:${EASY_INK}">✕</b> ${LANGC === 'de' ? 'leicht' : 'easy'} <b style="color:${HARD_INK}">✕</b> ${LANGC === 'de' ? 'schwer' : 'hard'}</span>`;
}
for (const b of $('diff').children) b.onclick = () => {
  const hard = b.dataset.d === '1'; if (hard === (store.get('theend.hard', false) === true)) return;
  store.set('theend.hard', hard); drawMonth();
  if (hard) { talk(LANGC === 'de' ? 'Schwer? Dann zieh ich den Helm fester.' : 'Hard? Then I’ll strap my helmet tighter.'); hop(5); }
  else talk(LANGC === 'de' ? 'Leicht. Gemütlich fliegen.' : 'Easy. A nice gentle flight.');
};
function openCal() { calM = dateOf(progress().sel).m; drawMonth(); calOv.hidden = false; }
$('calPrev').onclick = () => { if (posOf(calM) > 0) { calM = MORDER[posOf(calM) - 1]; drawMonth(); } };
$('calNext').onclick = () => { if (posOf(calM) < 11) { calM = MORDER[posOf(calM) + 1]; drawMonth(); } };
$('calX').onclick = () => { calOv.hidden = true; };
calOv.addEventListener('pointerdown', e => { if (e.target === calOv) calOv.hidden = true; });
syncWall();
addEventListener('pageshow', syncWall);

// ---------- factory window: tap a pane once and it cracks, twice and it shatters ----------
const WIN = { x0: 40, x1: 360, y0: -70, yb: 540, cols: 8, rh: 40 };
const panesG = $('panes'), panes = [], glass = [];
{
  const cw = (WIN.x1 - WIN.x0) / WIN.cols; let m = '';
  for (let c = 1; c < WIN.cols; c++) m += `M${WIN.x0 + c * cw} ${WIN.y0}V${WIN.yb}`;
  for (let y = WIN.yb - WIN.rh; y > WIN.y0 + 10; y -= WIN.rh) m += `M${WIN.x0} ${y}H${WIN.x1}`;
  $('mullions').setAttribute('d', m);
  for (let y = WIN.yb - WIN.rh; y > WIN.y0 - WIN.rh; y -= WIN.rh) for (let c = 0; c < WIN.cols; c++) {
    const r = document.createElementNS(NS, 'rect'), x = WIN.x0 + c * cw, top = Math.max(y, WIN.y0 - 4), h = y + WIN.rh - top;
    r.setAttribute('x', x); r.setAttribute('y', top); r.setAttribute('width', cw); r.setAttribute('height', h);
    r.setAttribute('fill', '#cfe0d8'); r.setAttribute('fill-opacity', (.04 + Math.random() * .1).toFixed(2)); r.classList.add('pane');
    const pane = { r, x, y: top, w: cw, h, hits: 0 }; r._pane = pane; panes.push(pane); panesG.appendChild(r);
  }
}
const crackLines = p => { const cx = p.x + p.w * (.3 + Math.random() * .4), cy = p.y + p.h * (.3 + Math.random() * .4); let d = '';
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + Math.random(), l = 8 + Math.random() * 14; d += `M${cx.toFixed(1)} ${cy.toFixed(1)}l${(Math.cos(a) * l * .5).toFixed(1)} ${(Math.sin(a) * l * .5).toFixed(1)}l${(Math.cos(a + .4) * l * .5).toFixed(1)} ${(Math.sin(a + .4) * l * .5).toFixed(1)}`; } return d; };
function hitPane(p) {
  if (p.broken) return;
  p.hits++;
  // every pane is different: some give at the first knock, most take two to four
  p.need = p.need || [1, 2, 2, 3, 3, 4][Math.floor(Math.random() * 6)];
  if (p.hits < p.need) {
    const c = document.createElementNS(NS, 'path'); c.setAttribute('d', crackLines(p)); c.setAttribute('stroke', '#eef2ea'); c.setAttribute('stroke-width', '.9'); c.setAttribute('fill', 'none'); c.setAttribute('pointer-events', 'none');
    panesG.appendChild(c); (p.cracks = p.cracks || []).push(c); p.r.setAttribute('fill-opacity', (.12 + p.hits * .05).toFixed(2));
    if (p.hits === 1) talk(['Careful. That’s old glass.', 'Don’t you dare.', 'Hey. Hands off the window.'][Math.floor(Math.random() * 3)]);
    else talk(['It’s holding… barely.', 'Stop knocking.', 'That one’s tougher than it looks.'][Math.floor(Math.random() * 3)]);
    S.brow.t = 6; setTimeout(() => S.brow.t = 0, 700);
    return;
  }
  p.broken = true;
  // shatter: the pane turns into a hole with jagged leftovers, the shards fall to the floor
  (p.cracks || []).forEach(c => c.remove()); p.cracks = []; p.r.setAttribute('fill-opacity', '0');
  const { x, y, w, h } = p, clean = Math.random() < .7; // most panes fall out completely
  if (!clean) {
    const j = document.createElementNS(NS, 'path');
    j.setAttribute('d', leftovers(p));
    j.setAttribute('fill', '#cfe0d8'); j.setAttribute('fill-opacity', '.28'); j.setAttribute('fill-rule', 'evenodd'); j.setAttribute('stroke', '#eef2ea'); j.setAttribute('stroke-width', '.6'); j.setAttribute('pointer-events', 'none'); panesG.appendChild(j); p.jag = j;
  }
  for (let i = 0; i < (clean ? 14 : 9); i++) {
    const el = document.createElementNS(NS, 'path'), sz = 3 + Math.random() * 5;
    el.setAttribute('d', `M0 0l${sz} ${sz * .4}l-${sz * .6} ${sz}z`); el.setAttribute('fill', '#dfeee8'); el.setAttribute('fill-opacity', '.75'); el.setAttribute('stroke', '#ffffff'); el.setAttribute('stroke-width', '.5');
    glassG.appendChild(el);
    glass.push({ el, x: x + Math.random() * w, y: y + Math.random() * h, vx: (Math.random() - .5) * 2.4, vy: -Math.random() * 1.5, rot: Math.random() * 360, vr: (Math.random() - .5) * 20, life: 1, rest: 0 });
  }
  quake = Math.max(quake, 5); shake = 3; S.brow.t = -12; setTimeout(() => S.brow.t = 0, 900); hop(4);
  const broken = panes.filter(q => q.broken).length;
  talk(broken === 1 ? 'Oh, wonderful. Now there’s a draught.' : broken < 5 ? ['There goes another one.', 'I’m sending you the bill.', 'Who taught you manners?'][broken % 3] : 'Fine. Smash it all. See if I care.', broken === 1);
}
// what is left in the frame after a pane shatters: a few different, slightly random shapes
function leftovers({ x, y, w, h }) {
  const r = (a, b) => a + Math.random() * (b - a), P = pts => 'M' + pts.map(([px, py]) => `${(x + px * w).toFixed(1)} ${(y + py * h).toFixed(1)}`).join('L') + 'Z';
  const zig = (n, y0, amp) => Array.from({ length: n + 1 }, (_, i) => [i / n, y0 + (i % 2 ? amp : -amp) * r(.4, 1)]);
  const kind = Math.floor(Math.random() * 6);
  if (kind === 0) // four jagged corners
    return P([[0, 0], [r(.25, .4), 0], [r(.1, .2), r(.15, .3)], [0, r(.3, .45)]]) + P([[1, 0], [1, r(.3, .45)], [r(.75, .85), r(.12, .25)], [r(.6, .75), 0]])
      + P([[0, 1], [0, r(.6, .75)], [r(.15, .3), r(.8, .9)], [r(.3, .45), 1]]) + P([[1, 1], [r(.6, .75), 1], [r(.8, .9), r(.75, .85)], [1, r(.55, .7)]]);
  if (kind === 1) // one long dagger hanging from the top
    { const c = r(.3, .7); return P([[0, 0], [1, 0], [1, r(.08, .16)], [c + r(.1, .2), r(.12, .2)], [c + r(-.05, .05), r(.7, .9)], [c - r(.1, .18), r(.15, .25)], [0, r(.06, .14)]]); }
  if (kind === 2) // bottom half still in place, jagged top edge
    return P([[0, 1], ...zig(5, r(.45, .6), .12).map(([a, b]) => [a, b]), [1, 1]]);
  if (kind === 3) // a strip left on one side with spikes
    { const L = Math.random() < .5; const e = [[r(.2, .3), 0], [r(.35, .5), r(.2, .3)], [r(.15, .25), r(.45, .55)], [r(.35, .45), r(.7, .8)], [r(.2, .3), 1]];
      return L ? P([[0, 0], ...e, [0, 1]]) : P([[1, 0], ...e.map(([a, b]) => [1 - a, b]), [1, 1]]); }
  if (kind === 4) // star-shaped hole in the middle, the rest stays
    { let d = `M${x} ${y}h${w}v${h}h${-w}Z`; const cx = x + w * r(.4, .6), cy = y + h * r(.4, .6), n = 7;
      d += 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * 6.283, rr = (i % 2 ? r(.12, .2) : r(.3, .42)); return `${(cx + Math.cos(a) * rr * w).toFixed(1)} ${(cy + Math.sin(a) * rr * h).toFixed(1)}`; }).join('L') + 'Z';
      return d; }
  // almost all gone: two small teeth
  return P([[0, 0], [r(.18, .28), 0], [0, r(.2, .3)]]) + P([[1, 1], [r(.75, .85), 1], [1, r(.7, .8)]]);
}
function stepGlass() {
  for (const g of glass) {
    if (!g.rest) { g.vy += .32; g.x += g.vx; g.y += g.vy; g.rot += g.vr; if (g.y >= 616 + Math.random() * 14) { g.rest = 1; g.vr = 0; } }
    else g.life -= .004;
    g.el.setAttribute('transform', `translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) rotate(${g.rot.toFixed(0)})`);
    g.el.setAttribute('opacity', Math.max(0, Math.min(1, g.life * 2)).toFixed(2));
    if (g.life <= 0) g.el.remove();
  }
  for (let i = glass.length - 1; i >= 0; i--) if (glass[i].life <= 0) glass.splice(i, 1);
}
function repairWindow() { for (const p of panes) { p.hits = 0; p.need = 0; p.broken = false; (p.cracks || []).forEach(c => c.remove()); p.jag && p.jag.remove(); p.cracks = []; p.jag = null; p.r.setAttribute('fill-opacity', (.04 + Math.random() * .1).toFixed(2)); } }

// ---------- smash the pane in front of the engine, then tap the engine: an arrow flies in and the engine starts ----------
const planeOuter = $('winPlane'), propBlades = $('propBlades'), propDisc = $('propDisc'), exhaustG = $('exhaust');
const ENGINE = { x: 290, y: 289 }; // engine cowling in room coordinates
const enginePane = panes.find(q => ENGINE.x >= q.x && ENGINE.x < q.x + q.w && ENGINE.y >= q.y && ENGINE.y < q.y + q.h);
let engine = 0, engineOn = false, propPhase = 0, arrowEl = null, puffs = [];
// the engine idling in the menu burns the plane's real fuel (theend.ship, read by the flight): about 15 s from full to dry
let fuelT = 0, fuel = null;
function burnFuel(t) {
  if (!engineOn) { if (fuel !== null) saveFuel(); fuelT = 0; fuel = null; return; }
  if (fuel === null) { fuel = +(store.get('theend.ship', { f: 1 }) || {}).f; if (!(fuel >= 0)) fuel = 1; }
  const dt = fuelT ? Math.min(.1, t - fuelT) : 0; fuelT = t; // t in seconds
  const was = fuel; fuel = Math.max(0, fuel - dt / 15);
  if (Math.floor(was * 50) !== Math.floor(fuel * 50)) saveFuel(); // every 2 %
  if (fuel === 0) { saveFuel(); engineOn = false; fuel = null; shake = 2; talk(was > 0 ? '…and that was the last of the fuel.' : 'Tank’s dry. She won’t run.', 1); }
}
addEventListener('pagehide', () => { if (fuel !== null) saveFuel(); });
function saveFuel() { const sh = store.get('theend.ship', { s: 1, f: 1 }) || { s: 1, f: 1 }; sh.f = +(fuel || 0).toFixed(3); if (sh.s === undefined) sh.s = 1; store.set('theend.ship', sh); }
function shootArrow(from) {
  engineOn = true;
  const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'lit'); g.setAttribute('pointer-events', 'none');
  g.innerHTML = '<path d="M-34 0H0" stroke="#5a3a1a" stroke-width="2.2" stroke-linecap="round"/><path d="M0 0l-9 -4v8z" fill="#9aa0a6" stroke="#22201d" stroke-width="1"/><path d="M-34 0l-7 -5h6l5 5l-5 5h-6z" fill="#a3271a" stroke="#22201d" stroke-width=".8"/>';
  svg.insertBefore(g, glassG); arrowEl = g;
  const sx = from.x, sy = 760, ang = Math.atan2(ENGINE.y - sy, ENGINE.x - sx) * 180 / Math.PI, t1 = performance.now();
  (function fly(now) {
    const k = Math.min(1, (now - t1) / 380), e = 1 - (1 - k) ** 2;
    const x = sx + (ENGINE.x - sx) * e, y = sy + (ENGINE.y - sy) * e - Math.sin(k * Math.PI) * 40;
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(ang + (k - .5) * 18).toFixed(1)})`);
    if (k < 1) return requestAnimationFrame(fly);
    // thunk: the arrow sticks and quivers, the engine coughs into life
    let q = 0; (function quiver() { q++; g.setAttribute('transform', `translate(${ENGINE.x} ${ENGINE.y}) rotate(${(ang + Math.sin(q * 1.3) * 6 * Math.exp(-q / 12)).toFixed(1)})`); if (q < 50) requestAnimationFrame(quiver); })();
    shake = 3; S.brow.t = -14; talk('Hey! Who’s starting my plane?!', 1);
    setTimeout(() => { S.brow.t = 0; if (engineOn) talk('Well. At least she still runs.'); }, 2600);
  })(t1);
}
function stepEngine(t) {
  burnFuel(t);
  engine += ((engineOn ? 1 : 0) - engine) * (engineOn ? .012 : .05);
  propPhase += .08 + engine * 1.4;
  const c = Math.cos(propPhase);
  propBlades.setAttribute('transform', `translate(344 300) scale(1 ${(engine > .6 ? .15 + .85 * Math.abs(c) * (1.6 - engine) : c).toFixed(3)}) translate(-344 -300)`);
  if (engine < .02) propBlades.removeAttribute('transform');
  propDisc.setAttribute('opacity', (Math.max(0, engine - .35) * .6).toFixed(2));
  const j = engine > .05 ? engine * .9 : 0;
  planeOuter.setAttribute('transform', `translate(${(-26 + (Math.random() - .5) * j).toFixed(2)} ${(-75 + (Math.random() - .5) * j).toFixed(2)})`);
  if (engineOn && Math.random() < .12 + engine * .25) {
    const c2 = document.createElementNS(NS, 'circle'); exhaustG.appendChild(c2);
    puffs.push({ el: c2, x: 250, y: 318, vx: -1.2 - Math.random() * 1.5, vy: -.4 - Math.random() * .6, r: 3, life: 1 });
  }
  puffs = puffs.filter(p => { p.x += p.vx; p.y += p.vy; p.r += .35; p.life -= .015;
    p.el.setAttribute('cx', p.x.toFixed(1)); p.el.setAttribute('cy', p.y.toFixed(1)); p.el.setAttribute('r', p.r.toFixed(1)); p.el.setAttribute('opacity', Math.max(0, p.life * .5).toFixed(2));
    if (p.life <= 0) { p.el.remove(); return false; } return true; });
}
function stopEngine() { engineOn = false; engine = 0; arrowEl && arrowEl.remove(); arrowEl = null; puffs.forEach(p => p.el.remove()); puffs = []; propDisc.setAttribute('opacity', 0); propBlades.removeAttribute('transform'); planeOuter.setAttribute('transform', 'translate(-26 -75)'); }

// ---------- old computer: shows the gears from the flights; tap to zoom into the workshop store ----------
// Prices: a level-1 flight yields up to ~65 gears, level 60 ~160, level 200 ~225 (about half of that is
// realistic). So level 1 of an upgrade takes a handful of flights and each further level costs about
// 1.7 times the one before; the last levels are for late in the year.
const SHOP = [ // read by the flight (fly/game.js) via localStorage 'theend.shop'
  { id: 'tank', de: 'LANGLEBIGER TANK', en: 'LONGER-LASTING TANK', dDe: 'Motor verbraucht weniger Benzin', dEn: 'The engine burns less fuel', price: [150, 280, 500, 900, 1600, 2800], max: 6 },
  { id: 'shield', de: 'BESSERER SCHILD', en: 'BETTER SHIELD', dDe: 'Hält mehr Treffer aus', dEn: 'Takes more hits', price: [200, 360, 650, 1150, 2000, 3500], max: 6 },
  { id: 'guns', de: 'BESSERE GESCHÜTZE', en: 'BETTER GUNS', dDe: 'Läufe × Schüsse pro Tipp', dEn: 'Barrels × shots per tap', price: [250, 450, 800, 1400, 2400, 4000, 6500], max: 7 },
];
const pcG = $('pcGears');
// ---------- the computer boots when the blinds go up and shuts down after the light goes off ----------
const pcScreen = $('pcScreen');
let pcState = 'off', pcRun = 0;
function pcText(label, big) { $('pcLabel').textContent = label; pcG.textContent = big; }
// a little Linux-style console: lines scroll up inside the screen
const pcLog = $('pcLog'), pcLed = $('pcLed');
let logLines = [];
function logPut(line) {
  logLines.push(line); if (logLines.length > 9) logLines.shift();
  pcLog.replaceChildren(...logLines.map((l, i) => { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', 19); t.setAttribute('y', 497 + i * 4.4); t.textContent = l; return t; }));
}
function logClear() { logLines = []; pcLog.replaceChildren(); }
const BOOT = ['[    0.000000] Linux version 2.6.32-birdy', '[    0.000000] BIOS-e820: 640K ok', '[    0.012000] CPU: Brass Engine 8MHz', '[    0.204411] steam: pressure nominal',
  '[    0.311902] gear0: 24 teeth found', '[    0.412377] EXT2-fs: mounted /dev/hda1', '[  OK  ] Started Boiler Daemon.', '[  OK  ] Started Gauge Monitor.', '[  OK  ] Reached target Workshop.',
  '', 'birdy login: birdy', 'Password: ******', 'Welcome to BirdyOS 1.0'];
const HALT = ['[  OK  ] Stopped Gauge Monitor.', '[  OK  ] Stopped Boiler Daemon.', '[  OK  ] Unmounted /dev/hda1.', '[  OK  ] Reached target Power-Off.', 'reboot: Power down'];
function pcBoot(delay = 0) {
  const id = ++pcRun; pcState = 'boot';
  const at = (t, f) => setTimeout(() => { if (id === pcRun) f(); }, delay + t);
  at(0, () => { if (body.classList.contains('dark')) return pcOff(); pcScreen.setAttribute('opacity', 1); pcScreen.removeAttribute('transform'); pcText('', ''); logClear(); pcLed.setAttribute('opacity', 1); });
  at(90, () => pcScreen.setAttribute('opacity', .3)); at(170, () => pcScreen.setAttribute('opacity', 1));
  let t = 300; BOOT.forEach((l, k) => { t += k < 6 ? 70 + Math.random() * 90 : k < 9 ? 160 : 260; at(t, () => logPut(l)); });
  at(t + 500, () => { logClear(); pcState = 'on'; syncPC(); });
}
function pcOff() { ++pcRun; pcState = 'off'; pcScreen.setAttribute('opacity', 0); pcScreen.removeAttribute('transform'); logClear(); pcLed.setAttribute('opacity', 0); }
function pcShutdown(delay = 0) {
  const id = ++pcRun;
  const at = (t, f) => setTimeout(() => { if (id === pcRun) f(); }, delay + t);
  at(0, () => { pcState = 'down'; pcText('', ''); logClear(); });
  let t = 0; HALT.forEach(l => { t += 220; at(t, () => logPut(l)); });
  at(t + 350, () => crtOff(id));
}
// old CRT switching off: squeezed to a line, then to a dot, then dark; the power light blinks a few more times
function crtOff(id) {
  const t1 = performance.now(); let done = false;
  const finish = () => { if (done || id !== pcRun) return; done = true;
    pcScreen.setAttribute('opacity', 0); pcScreen.removeAttribute('transform'); logClear(); pcState = 'off';
    for (let b = 0; b < 8; b++) setTimeout(() => { if (id === pcRun) pcLed.setAttribute('opacity', b % 2 ? 1 : 0); }, 250 + b * 260);
    setTimeout(() => { if (id === pcRun) pcLed.setAttribute('opacity', 0); }, 250 + 8 * 260);
  };
  (function squeeze(now) {
    if (done || id !== pcRun) return;
    const k = (now - t1) / 450, sy = Math.max(.02, 1 - k * 2), sx = k < .5 ? 1 : Math.max(.03, 1 - (k - .5) * 2);
    pcScreen.setAttribute('transform', `translate(43 512) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-43 -512)`);
    if (k < 1) requestAnimationFrame(squeeze); else finish();
  })(t1);
  setTimeout(finish, 700); // in case the browser skips animation frames
}
// after the explosion the computer shows a skull, flickers, and dies
const SKULL = '<path d="M43 495c-8.5 0-14 5.6-14 13 0 4.3 2 7.4 5 9.2V523h18v-5.8c3-1.8 5-4.9 5-9.2 0-7.4-5.5-13-14-13z" fill="#6dff8a"/>'
  + '<ellipse cx="37.5" cy="508.5" rx="3.6" ry="3.2" fill="#06140a"/><ellipse cx="48.5" cy="508.5" rx="3.6" ry="3.2" fill="#06140a"/>'
  + '<path d="M43 512.5l-2 3.5h4z" fill="#06140a"/><path d="M37.5 519v4M41 519v4M45 519v4M48.5 519v4" stroke="#06140a" stroke-width="1"/>'
  + '<path d="M27 526l32 5M59 526l-32 5" stroke="#6dff8a" stroke-width="2.2" stroke-linecap="round"/>';
function pcSkull(thenOff) {
  const id = ++pcRun; pcState = 'down'; pcText('', ''); logLines = [];
  pcLog.innerHTML = SKULL; pcScreen.removeAttribute('transform'); pcScreen.setAttribute('opacity', 1); pcLed.setAttribute('opacity', 1);
  // a nervous flicker
  [[60, .25], [120, 1], [260, .5], [320, 1]].forEach(([t, o]) => setTimeout(() => { if (id === pcRun) pcScreen.setAttribute('opacity', o); }, t));
  if (thenOff) setTimeout(() => { if (id === pcRun) crtOff(id); }, 1500);
}
function syncPC() { if (pcState !== 'on') return; pcG.textContent = '⚙ ' + store.get('theend.gears', 0); $('pcLabel').textContent = LANGC === 'de' ? 'LADEN' : 'STORE'; }
setInterval(() => { $('pcCursor').setAttribute('opacity', pcState === 'on' && (Date.now() / 500 | 0) % 2 ? 1 : 0); }, 250);
// icons drawn like the terminal's own line art
const ICON = {
  tank: '<svg viewBox="0 0 32 32"><path d="M9 7h11l5 5v15H9z"/><path d="M12 4h6v3h-6zM20 7l5 5h-5z"/><path d="M13 15h8M13 19h8M13 23h5"/></svg>',
  shield: '<svg viewBox="0 0 32 32"><path d="M16 4l10 4v7c0 7-4.5 11-10 13C10.5 26 6 22 6 15V8z"/><path d="M16 9v14M11 14h10"/></svg>',
  guns: '<svg viewBox="0 0 32 32"><path d="M4 14h17l3-3h4v10h-4l-3-3H4z"/><path d="M9 18v6h4v-6M24 11V7M28 11V7"/><path d="M2 16h2"/></svg>',
};
const EFFECT = { tank: ['−15%', '−28%', '−38%', '−46%', '−53%', '−60%'], shield: ['+25%', '+50%', '+80%', '×2.1', '×2.5', '×3'], guns: ['1×2', '2×1', '2×2', '2×3', '3×1', '3×2', '3×3'] };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
let shopCat = 'tank';
const SELL = .8; // selling gives back 80 % of the price
let sellArm = null, sellAllArm = 0;
function renderShop(msg) {
  const de = LANGC === 'de', gears = store.get('theend.gears', 0), own = store.get('theend.shop', {});
  $('shopTitle').textContent = (de ? 'WERKSTATT' : 'WORKSHOP') + (demoOn() ? ' · DEMO' : '');
  $('shopBal').textContent = '⚙ ' + gears;
  const list = $('shopList'); list.replaceChildren();
  // categories as icons
  const cats = document.createElement('div'); cats.className = 'cats';
  for (const it of SHOP) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'cat' + (it.id === shopCat ? ' sel' : '');
    c.setAttribute('aria-label', de ? it.de : it.en); c.innerHTML = ICON[it.id];
    const pips = document.createElement('span'); pips.className = 'pips'; pips.textContent = it.max > 3 ? `${own[it.id] || 0}/${it.max}` : '■'.repeat(own[it.id] || 0) + '□'.repeat(it.max - (own[it.id] || 0));
    c.appendChild(pips); c._act = () => { shopCat = it.id; renderShop(); };
    cats.appendChild(c);
  }
  list.appendChild(cats);
  // every option of the chosen category; what you cannot buy right now is dimmed
  const it = SHOP.find(x => x.id === shopCat), lvl = own[it.id] || 0;
  const opts = document.createElement('div'); opts.className = 'opts';
  for (let n = 0; n < it.max; n++) {
    const owned = n < lvl, top = n === lvl - 1, next = n === lvl, price = it.price[n], can = next && gears >= price, back = Math.round(price * SELL);
    const arming = sellArm && sellArm.id === it.id && sellArm.n === n && Date.now() - sellArm.t < 3000;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'opt' + (owned ? ' owned' + (top ? ' top' : '') : can ? ' can' : ' dim') + (arming ? ' arm' : '');
    b.innerHTML = ICON[it.id] + `<span class="lv">${ROMAN[n]}</span><span class="fx">${EFFECT[it.id][n]}</span><span class="pr">${owned ? (top ? (arming ? '+' + back + ' ⚙ ?' : '✓ ↺') : '✓') : price + ' ⚙'}</span>`;
    b.setAttribute('aria-label', `${de ? it.de : it.en} ${n + 1}: ${owned ? (top ? (de ? `verkaufen für ${back} Zahnräder` : `sell for ${back} gears`) : (de ? 'gekauft' : 'owned')) : price + (de ? ' Zahnräder' : ' gears')}`);
    b._act = () => {
      if (owned) {
        if (!top) return renderShop(de ? 'ERST DIE HÖHERE STUFE VERKAUFEN.' : 'SELL THE HIGHER LEVEL FIRST.');
        // selling: tap once to see the price, tap again within 3 s to sell for 80 %
        if (!arming) { sellArm = { id: it.id, n, t: Date.now() }; return renderShop((de ? 'NOCHMAL TIPPEN: VERKAUFEN FÜR ' : 'TAP AGAIN: SELL FOR ') + back + ' ⚙'); }
        sellArm = null; store.set('theend.gears', gears + back); own[it.id] = n; store.set('theend.shop', own);
        return (renderShop((de ? 'VERKAUFT: +' : 'SOLD: +') + back + ' ⚙'), syncPC());
      }
      if (!can) return renderShop(next ? (de ? 'ZU WENIG ⚙. AB IN DEN HIMMEL!' : 'NOT ENOUGH ⚙. GO FLY!') : (de ? 'ERST DIE STUFE DAVOR.' : 'BUY THE LEVEL BEFORE FIRST.'));
      store.set('theend.gears', gears - price); own[it.id] = n + 1; store.set('theend.shop', own);
      renderShop('✓ ' + (de ? it.de : it.en) + ' ' + ROMAN[n]); syncPC();
    };
    opts.appendChild(b);
  }
  list.appendChild(opts);
  $('shopX').textContent = de ? '[ ZURÜCK ]' : '[ EXIT ]';
  $('shopMsg').textContent = msg || (de ? it.dDe : it.dEn).toUpperCase();
}
function openShop() {
  const r = $('pc').querySelector('rect[rx="7"]').getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  svg.classList.add('zoom'); svg.style.transformOrigin = `${cx}px ${cy}px`;
  const sc = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.05;
  svg.style.transform = `translate(${innerWidth / 2 - cx}px,${innerHeight / 2 - cy}px) scale(${sc.toFixed(2)})`;
  renderShop(); setTimeout(() => { $('shop').classList.add('on'); svg.style.visibility = 'hidden'; }, 650);
}
function closeShop() {
  curTaps = 0;
  $('shop').classList.remove('on'); svg.style.visibility = ''; svg.style.transform = '';
  setTimeout(() => { svg.classList.remove('zoom'); svg.style.transformOrigin = ''; }, 650); syncPC();
}
$('shopX')._act = closeShop;
// tap the blinking cursor three times: Birdy's computer turns into a terminal. It is a page of its own
// (term/), so nothing of the room or the store is loaded behind it; "exit" comes back to the store.
let curTaps = 0, curLast = 0;
const tapCursor = () => { const now = Date.now(); curTaps = now - curLast < 1200 ? curTaps + 1 : 1; curLast = now; if (curTaps >= 3) { curTaps = 0; location.href = 'term/'; } };
$('shopCur').addEventListener('click', tapCursor);
$('shopCur').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapCursor(); } });
// one handler for every store button: act on pointerup (works even if the page shifts under the finger), keyboard via click
{ let lastUp = 0;
  $('shop').addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('button,[role=button]'); if (!b || !b._act || !$('shop').classList.contains('on')) return; e.preventDefault(); lastUp = Date.now(); b._act(); });
  $('shop').addEventListener('click', e => { const b = e.target.closest && e.target.closest('button,[role=button]'); if (!b || !b._act || Date.now() - lastUp < 600) return; b._act(); });
}

// ---------- wall clock (real time) and the settings it opens ----------
{
  const ticks = $('clockTicks');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 3 : 5, t = document.createElementNS(NS, 'path');
    t.setAttribute('d', `M${(84 + Math.sin(a) * 22).toFixed(1)} ${(200 - Math.cos(a) * 22).toFixed(1)}L${(84 + Math.sin(a) * (22 - l)).toFixed(1)} ${(200 - Math.cos(a) * (22 - l)).toFixed(1)}`);
    t.setAttribute('stroke-width', i % 3 ? 1 : 2); ticks.appendChild(t); }
  const setHands = () => { const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
    $('hHour').setAttribute('transform', `rotate(${h * 30} 84 200)`); $('hMin').setAttribute('transform', `rotate(${m * 6} 84 200)`); $('hSec').setAttribute('transform', `rotate(${s * 6} 84 200)`); };
  setHands(); setInterval(setHands, 1000);
}
const setOv = $('setOv');
function syncSettings() {}
const standaloneApp = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function openSettings() { syncSettings(); setOv.hidden = false; }
const closeSettings = () => { setOv.hidden = true; };
$('setX').onclick = closeSettings;
setOv.addEventListener('pointerdown', e => { if (e.target === setOv) closeSettings(); });
$('setShare').onclick = async () => {
  const data = { title: 'The End', text: LANGC === 'de' ? 'Zwei Augen im Dunkeln. Tipp sie an – und mach Licht.' : 'Two eyes in the dark. Tap them – and get the lights on.', url: 'https://diemmarkus.github.io/maze/theend/' };
  closeSettings();
  try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(data.url); talk('Link copied. Send it to a friend.'); } catch (_) { talk(data.url); }
};
// reload, skipping any cached copy so the newest version arrives
$('setLang').onclick = () => {
  LANGC = LANGC === 'de' ? 'en' : 'de';
  try { localStorage.setItem('irrgarten.lang', LANGC); } catch (_) {}
  applyLang(); syncWall(); talk(LANGC === 'de' ? 'Na gut. Dann eben Deutsch.' : 'Very well. English it is.'); wiggle();
};
$('setReload').onclick = () => { location.replace(location.pathname + '?r=' + Date.now()); };

const idle = ['Hey! Watch it.', 'Mind the eyes. They’re the only originals.', 'Steady on.', 'Twelve campaigns. Thirteen hangovers.', 'Do you mind? I was brooding.', 'I see you. Both of you. Wait…'];
let n = 0;
// ---------- a fly: every now and then one buzzes through the room; Birdy can't take his eyes off it.
// Tap it and it drops to the floor (and stays there, on its back, until the light goes out). ----------
let fly = null, nextFly = null, wasDark = true, litOnce = false, glowFrom = -99;
const lineGlow = $('lineGlow');
const deadG = document.createElementNS(NS, 'g'); deadG.setAttribute('class', 'lit'); deadG.setAttribute('pointer-events', 'none');
svg.insertBefore(deadG, $('owlPos'));
const FLY_ART = '<g class="w"><ellipse cx="-1" cy="-3" rx="4.2" ry="2" fill="#dbeaf0" fill-opacity=".75" stroke="#3a3a3a" stroke-width=".4" transform="rotate(-20 -1 -3)"/>'
  + '<ellipse cx="-1" cy="-3" rx="4.2" ry="2" fill="#dbeaf0" fill-opacity=".6" stroke="#3a3a3a" stroke-width=".4" transform="rotate(25 -1 -3)"/></g>'
  + '<path d="M-2 1.5l-1.5 2.5M0 2l0 3M2 1.5l1.5 2.5" stroke="#1a1512" stroke-width=".6" fill="none"/>'
  + '<ellipse cx="-.8" cy="0" rx="3.4" ry="2.3" fill="#1d1a16"/><path d="M-3.5 -.5h5" stroke="#4a5a3a" stroke-width=".5" opacity=".7"/>'
  + '<circle cx="3" cy="-.4" r="1.8" fill="#1d1a16"/><circle cx="3.6" cy="-1" r=".9" fill="#a3271a"/>';
function flyPt() { return fly && !fly.dead ? fly : null; }
function clearFlies() { if (fly) fly.el.remove(); fly = null; nextFly = null; } // the dead ones stay on the floor
// caught flies lie on the floor (remembered between visits); seven of them are worth 100 gears
function deadFly(x, y) {
  const d = document.createElementNS(NS, 'g'); d.innerHTML = FLY_ART;
  d.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.random() < .5 ? 180 : 165}) scale(.9)`);
  deadG.appendChild(d);
}
function layFlies() { deadG.replaceChildren(); const n = store.get('theend.flies', 0) || 0; for (let i = 0; i < n; i++) deadFly(60 + Math.random() * 280, 634 + Math.random() * 22); }
function spawnFly(t) {
  const left = Math.random() < .5, el = document.createElementNS(NS, 'g');
  el.setAttribute('class', 'lit'); el.setAttribute('pointer-events', 'none'); el.innerHTML = FLY_ART; svg.appendChild(el);
  fly = { el, x: left ? -20 : 420, y: 80 + Math.random() * 380, vx: left ? 120 : -120, vy: 0, gx: 200, gy: 300, next: 0, leave: t + 7 + Math.random() * 6, dead: false, rot: 0, vr: 0 };
}
function stepFly(t, dt) {
  const room = stage === 'lit' && !body.classList.contains('dark') && svg.style.visibility !== 'hidden';
  if (!room) { if (fly && !fly.dead) { fly.el.remove(); fly = null; } nextFly = null; }
  else if (nextFly === null) nextFly = t + 12 + Math.random() * 20;
  else if (!fly && t > nextFly) spawnFly(t);
  if (!fly) return;
  const f = fly;
  if (f.dead) {
    // tumbling down to the floor
    f.vy += 900 * dt; f.y += f.vy * dt; f.x += f.vx * dt; f.rot += f.vr * dt;
    if (f.y >= f.floor) {
      f.y = f.floor; f.el.remove();
      deadFly(f.x, f.y); fly = null; nextFly = t + 15 + Math.random() * 25;
      const n = (store.get('theend.flies', 0) || 0) + 1;
      if (n >= 7) {
        // seven flies: a bounty of 100 gears, and the floor gets swept
        store.set('theend.flies', 0); store.set('theend.gears', store.get('theend.gears', 0) + 100); syncPC();
        setTimeout(() => { talk('Seven flies! That’s worth 100 gears.', 1); hop(9); wiggle(); }, 700);
        setTimeout(() => layFlies(), 2600);
      } else store.set('theend.flies', n);
      return;
    }
    f.el.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.rot.toFixed(0)})`);
    return;
  }
  // buzzing about: a new spot to head for every fraction of a second, with a nervous zigzag; then out of the room
  const leaving = t > f.leave;
  if (t > f.next) {
    f.next = t + .25 + Math.random() * .7;
    if (leaving) { f.gx = f.x < 200 ? -60 : 460; f.gy = f.y + (Math.random() - .5) * 200; }
    else { f.gx = 30 + Math.random() * 340; f.gy = 40 + Math.random() * 520; }
  }
  f.vx += ((f.gx - f.x) * 6 + (Math.random() - .5) * 2400) * dt; f.vy += ((f.gy - f.y) * 6 + (Math.random() - .5) * 2400) * dt;
  const sp = Math.hypot(f.vx, f.vy), max = 260; if (sp > max) { f.vx *= max / sp; f.vy *= max / sp; }
  f.vx *= 1 - 1.2 * dt; f.vy *= 1 - 1.2 * dt;
  f.x += f.vx * dt; f.y += f.vy * dt;
  if (leaving && (f.x < -40 || f.x > 440)) { f.el.remove(); fly = null; nextFly = t + 20 + Math.random() * 40; return; }
  const faceL = f.vx < 0;
  f.el.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${faceL ? -1 : 1} 1) rotate(${Math.max(-25, Math.min(25, f.vy / 8)) * (faceL ? -1 : 1)})`);
  f.el.firstChild.setAttribute('transform', `scale(1 ${(Math.floor(t * 60) % 2 ? .35 : 1)})`);
}
// a quick finger catches it
function tryCatchFly(p) {
  if (!fly || fly.dead || Math.hypot(p.x - fly.x, p.y - fly.y) > 26) return false;
  fly.dead = true; fly.vx *= .15; fly.vy = -60; fly.vr = (Math.random() < .5 ? -1 : 1) * (400 + Math.random() * 300); fly.floor = 634 + Math.random() * 22; fly.rot = 0;
  fly.el.firstChild.setAttribute('transform', 'scale(1 .5)');
  if ((store.get('theend.flies', 0) || 0) < 6) setTimeout(() => { talk(['Got it!', 'Nice catch.', 'Bless you.', 'That one won’t bother us again.'][Math.floor(Math.random() * 4)]); hop(5); }, 250);
  return true;
}
// the framed picture of The Line opens that game (on click, so the tap is finished before the page changes)
// ---------- the old games console: Birdy steps out, the cable runs to you, Tetris plays in the window ----------
// no numbers, no way out – the only way back is to lose
let consoleOn = false;
// while the console plays, the computer's screen shows the next piece
let nextKey = '', pcWas = null, labelWas = '';
function showNext(cells) {
  const key = cells ? JSON.stringify(cells) : '';
  if (key === nextKey) return; nextKey = key;
  const g = $('pcNext'); g.replaceChildren();
  if (!cells) return;
  const s = 6.5, mx = Math.max(...cells.map(c => c[0])) + 1, my = Math.max(...cells.map(c => c[1])) + 1, ox = 43 - mx * s / 2, oy = 518 - my * s / 2;
  for (const [x, y] of cells) { const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', ox + x * s + .5); r.setAttribute('y', oy + y * s + .5); r.setAttribute('width', s - 1); r.setAttribute('height', s - 1); r.setAttribute('fill', '#6dff8a'); r.setAttribute('fill-opacity', .35); r.setAttribute('stroke', '#6dff8a'); r.setAttribute('stroke-width', .6); g.appendChild(r); }
}
function pcShowsNext(on) {
  for (const id of ['pcGears', 'pcCursor', 'pcLog']) $(id).style.display = on ? 'none' : '';
  if (on) { labelWas = $('pcLabel').textContent; pcWas = pcScreen.getAttribute('opacity'); pcScreen.setAttribute('opacity', 1); $('pcLabel').textContent = LANGC === 'de' ? 'NÄCHSTER' : 'NEXT'; }
  else { $('pcNext').replaceChildren(); nextKey = ''; if (pcWas !== null) pcScreen.setAttribute('opacity', pcWas); pcWas = null; $('pcLabel').textContent = labelWas; syncPC(); }
}
const tetPool = [];
let tetBanner = null;
function renderTet(cells, four, nextCells) {
  const g = $('tetG');
  showNext(nextCells);
  for (let i = 0; i < cells.length; i++) {
    let r = tetPool[i];
    if (!r) { r = document.createElementNS(NS, 'rect'); r.setAttribute('width', 40); r.setAttribute('height', 40); r.setAttribute('stroke-width', 2); g.appendChild(r); tetPool.push(r); }
    const [x, y, glow, brick] = cells[i];
    r.setAttribute('x', 40 + x * 40); r.setAttribute('y', -20 + y * 40); r.style.display = '';
    // translucent white glass tiles (a little brighter while a row is being cleared)
    r.setAttribute('fill', '#ffffff'); r.setAttribute('stroke', '#ffffff');
    if (brick) { r.setAttribute('fill-opacity', .3); r.setAttribute('stroke-opacity', .7); }
    else { r.setAttribute('fill-opacity', (.5 + .4 * glow).toFixed(2)); r.setAttribute('stroke-opacity', .5); }
  }
  for (let i = cells.length; i < tetPool.length; i++) tetPool[i].style.display = 'none';
  if (!tetBanner) { tetBanner = document.createElementNS(NS, 'text'); tetBanner.setAttribute('x', 200); tetBanner.setAttribute('y', 270); tetBanner.setAttribute('text-anchor', 'middle'); tetBanner.setAttribute('font-family', 'VT323,monospace'); tetBanner.setAttribute('font-size', 64); tetBanner.setAttribute('fill', '#ffffff'); tetBanner.textContent = 'TETRIS!'; g.appendChild(tetBanner); }
  g.appendChild(tetBanner);   // always on top of the cells
  tetBanner.style.display = four < 0 ? 'none' : ''; if (four >= 0) tetBanner.setAttribute('opacity', (four > .75 ? (1 - four) / .25 : Math.min(1, four / .2)).toFixed(2));
}
function playConsole() {
  if (consoleOn || !window.openTetris) return; consoleOn = true;
  const cable = $('nesCable');
  say.classList.remove('on');
  owlPos.style.transition = 'opacity .5s'; owlPos.style.opacity = 0; owlPos.style.pointerEvents = 'none';
  setTimeout(() => $('backHead').classList.add('on'), 450);
  for (const el of [plate, $('install')]) { el.style.transition = 'opacity .4s'; el.style.opacity = 0; el.style.pointerEvents = 'none'; }   // …and there he is: sitting in front of the window, playing
  $('nesLed').setAttribute('fill', '#ff3a22');
  cable.style.transition = 'stroke-dashoffset .9s ease-in'; cable.style.strokeDashoffset = 0;
  setTimeout(() => { pcShowsNext(true); window.openTetris(LANGC === 'de', { win: true, cols: 8, rows: 14, render: renderTet, rect: () => $('tetWin').getBoundingClientRect(), onEnd: () => backFromConsole() });
    // safety net (only once the game is running): if it is gone but the room still waits, bring everything back
    const watch = setInterval(() => { const t = document.getElementById('tet'); if (!consoleOn || consoleEnding) clearInterval(watch); else if (t && !t.classList.contains('on')) { clearInterval(watch); backFromConsole(); } }, 1000);
  }, 1000);
}
let consoleEnding = false;
function backFromConsole() {
  if (!consoleOn || consoleEnding) return; consoleEnding = true;
  const cable = $('nesCable'); renderTet([], -1);
  {
    $('backHead').classList.remove('on'); pcShowsNext(false);
    setTimeout(() => { for (const el of [plate, $('install')]) { el.style.opacity = ''; el.style.pointerEvents = ''; } }, 600);
    cable.style.transition = 'stroke-dashoffset .7s ease-out'; cable.style.strokeDashoffset = 100;
    $('nesLed').setAttribute('fill', '#4a1a12');
    setTimeout(() => { owlPos.style.opacity = 1; owlPos.style.pointerEvents = ''; consoleOn = false; consoleEnding = false; }, 500);
    setTimeout(() => { talk('Were you playing on my console?'); hop(4); }, 1100);
  }
}
$('linePic').addEventListener('click', () => { if (!body.classList.contains('dark')) location.href = '../line/'; });
svg.addEventListener('pointerdown', ev => {
  held = true; target = toSvg(ev); lastMove = performance.now();
  const onEye = ev.target.closest('.eyehit');
  if (stage === 'dark') { if (onEye) ouch(); return; }
  if (tryCatchFly(target)) return;
  if (!body.classList.contains('dark') && ev.target.closest('#sw')) { const y = blindY, wasOn = pcState === 'on'; start(); blindY = y; blindT = BLIND_DOWN; body.classList.add('winvis'); if (wasOn) { pcState = 'on'; pcScreen.setAttribute('opacity', 1); pcLed.setAttribute('opacity', 1); syncPC(); pcShutdown(700); } talk('…oh. Not again.'); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#valve')) {
    valveTo += valveOpen ? -360 : 360; valveOpen = !valveOpen;
    talk(valveOpen ? 'Easy on the pressure, friend…' : 'Thank you.'); S.brow.t = valveOpen ? -6 : 0; return;
  }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#bulb')) {
    // full pressure and a sealed room: BOOM. Gas could escape through a broken pane, or there is no gas: the bulb just bursts.
    if (bulbBroken) { talk('It’s already broken. Happy now?'); return; }
    if (valveOpen && !panes.some(q => q.broken)) explode(); else burst(valveOpen);
    return;
  }
  if (!body.classList.contains('dark') && stage !== 'boom' && enginePane && enginePane.broken) {
    const pt = toSvg(ev);
    if (Math.hypot(pt.x - ENGINE.x, pt.y - ENGINE.y) < 34) { if (engineOn) talk('She’s already running, thank you.'); else shootArrow(pt); return; }
  }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.classList && ev.target.classList.contains('pane')) { hitPane(ev.target._pane); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#nesBox')) { playConsole(); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#pc') && pcState !== 'on') { talk(pcState === 'boot' ? 'Patience. It’s booting.' : 'It’s off.'); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#pc')) { talk('The old terminal. Still works.'); openShop(); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#clock')) { talk('Ah, the old clock. Settings.'); openSettings(); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#cal')) { talk('The flight calendar. Pick a day.'); hop(4); openCal(); return; }
  if (!body.classList.contains('dark') && stage !== 'boom' && ev.target.closest('#kidhelm')) {
    const on = !(store.get('theend.kids', false) === true); store.set('theend.kids', on); syncWall();
    if (on) { talk('Extra protection turned on!', 1); hop(6); wiggle(); } else { talk('Extra protection off. Brave.'); S.brow.t = -6; setTimeout(() => S.brow.t = 0, 900); }
    return;
  }
  if (stage !== 'lit' || !onEye) return;
  const side = onEye.closest('#eyeL') ? 'L' : 'R';
  squintUntil[side] = performance.now() + 500; S.brow.s += side === 'L' ? 3 : 3; shake = 3; wiggle();
  if (n % 4 === 3) { hop(5); talk('Again?! Seriously?', 1); } else talk(idle[n % idle.length]);
  n++;
});

// ---------- fullscreen & install as an app ----------
// the browser drops fullscreen on every page change (e.g. back from the flight), so ask again on any tap
document.addEventListener('pointerdown', ev => {
  const d = document.documentElement;
  // an installed app is already fullscreen; asking again resizes the page mid-tap and swallows the tap
  if (matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone || document.fullscreenElement) return;
  // only ask when the tap lands on the room itself, never on a button or the store
  if (!(ev.target && ev.target.closest && ev.target.closest('#s'))) return;
  try { if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait')).catch(() => {}); } catch (_) {}
}, true);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
// an app left open in the background keeps running its old code: when it comes back to the front, look
// whether a newer version is online (the cache name in sw.js changes with every update) and reload into it
let builtAs = null;
const onlineVersion = () => fetch('sw.js?check=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => (t.match(/the-end-v\d+/) || [null])[0]).catch(() => null);
onlineVersion().then(v => { builtAs = v; });
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !builtAs || consoleOn) return;
  const v = await onlineVersion();
  if (v && v !== builtAs) location.replace(location.pathname + (stage === 'lit' || body.classList.contains('lit') ? '#lit' : ''));
});
let installEv = null; const installBtn = $('install');
const standalone = matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent);
// shown next to the plaque whenever the game is not installed yet
const showInstall = on => { installBtn.hidden = standalone || !on; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
addEventListener('appinstalled', () => { installEv = null; installBtn.hidden = true; });
installBtn.addEventListener('click', async () => {
  if (installEv) { installEv.prompt(); try { await installEv.userChoice; } catch (_) {} installEv = null; return; }
  talk(iOS ? 'As an app: Share ⬆︎ → “Add to Home Screen”' : 'As an app: browser menu ⋮ → “Install app”');
});

const backFromTerm = location.hash === '#pc';   // "exit" in the terminal: straight back into the store
if (location.hash === '#lit' || backFromTerm) {
  history.replaceState(null, '', location.pathname + location.search);
  stage = 'lit'; lit(true); lever.setAttribute('transform', 'rotate(180 30 428)'); plate.style.display = 'block'; showInstall(true); blindY = blindT = BLIND_UP; pcState = 'on'; pcScreen.setAttribute('opacity', 1); pcLed.setAttribute('opacity', 1); syncPC();
  if (backFromTerm) { svg.style.transition = 'none'; openShop(); setTimeout(() => { svg.style.transition = ''; }, 700); }
  else setTimeout(() => { if (announceMedals()) return; talk(['Back in one piece!', 'Still flying, then.', 'Nice landing. Mostly.'][Math.floor(Math.random() * 3)]); hop(5); }, 300);
} else start();
applyLang(); syncPC(); syncMedals(); layFlies();
})();
