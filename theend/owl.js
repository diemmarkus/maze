// The End – intro scene. Everything moves from one requestAnimationFrame loop (no CSS animation).
(() => {
const $ = id => document.getElementById(id);
const svg = $('s'), body = document.body, say = $('say'), hint = $('hint'), plate = $('plate');
const owlPos = $('owlPos'), headG = $('headG'), browsG = $('browsG');
const wL = $('wL'), wR = $('wR'), tail = $('tail');
const pup = { L: $('pupL'), R: $('pupR') }, lid = { L: $('lidL'), R: $('lidR') };
const lever = $('lever'), clack = $('clack'), arm = $('arm'), r = [$('r1'), $('r2'), $('r3')], hand = $('hand');
const needle = $('needle'), steam = [...document.querySelectorAll('.steam')];

// owl placement in the room (owl art is drawn in a 600×720 box, feet at y≈632)
const K = .62, OX = 205 - 300 * K, OY = 616 - 632 * K;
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
let hopY = 0, hopV = 0, shake = 0, armLen = 0, armOn = false;

// ---------- state ----------
let stage = 'dark', run = 0, darkLoop, hintT;
let target = null, forced = null, held = false, lastMove = 0;
const lidBase = { L: 0, R: 0 }, blinkUntil = { L: 0, R: 0 }, squintUntil = { L: 0, R: 0 };

function hop(power = 6) { if (hopY === 0) { hopV = -power; S.squash.s += .12; } }
function wiggle() { S.wingL.s += 6; S.wingR.s -= 6; S.tail.s += 4; }
function blink(side, ms = 140) { const t = performance.now() + ms; if (side !== 'R') blinkUntil.L = t; if (side !== 'L') blinkUntil.R = t; }

// ---------- main loop ----------
let t0 = performance.now();
function frame(now) {
  const t = (now - t0) / 1000;
  const dark = body.classList.contains('dark');

  // bounce / breathe / hop
  if (dark && stage === 'dark') S.squash.t = Math.sin(t * 3.6) * .035;
  else S.squash.t = Math.sin(t * 1.7) * .012;
  if (hopY < 0 || hopV < 0) { hopV += .55; hopY += hopV; if (hopY >= 0) { hopY = 0; hopV = 0; S.squash.s += .14; } }
  const bob = dark && stage === 'dark' ? Math.sin(t * 3.6) * 9 : 0;
  const q = step(S.squash), sx = 1 + q * .7, sy = 1 - q;
  owlPos.setAttribute('transform', `translate(${OX} ${OY + bob + hopY}) scale(${K}) translate(300 632) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-300 -632)`);

  // where to look
  let L = forced || target || (idleGaze.user ? null : idleGaze.pt);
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
  const tip = { x: OX + 156 * K, y: OY + 492 * K + hopY }, goal = { x: 30, y: 468 };
  const ang = Math.atan2(goal.y - tip.y, goal.x - tip.x) * 180 / Math.PI, full = Math.hypot(goal.x - tip.x, goal.y - tip.y);
  armLen += ((armOn ? full : 0) - armLen) * .14;
  arm.setAttribute('opacity', armLen > 2 ? 1 : 0);
  arm.setAttribute('transform', `translate(${tip.x.toFixed(1)} ${tip.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
  const seg = armLen / 3;
  r.forEach((el, i) => { el.setAttribute('x', (i * seg * .94 - (i ? 0 : 4)).toFixed(1)); el.setAttribute('width', Math.max(0, seg + 4).toFixed(1)); });
  hand.setAttribute('transform', `translate(${armLen.toFixed(1)} 0)`);

  // room: steam puffs and a twitchy gauge
  steam.forEach((c, i) => { const p = ((t / 3.2) + i / 3) % 1; c.setAttribute('transform', `translate(${(p * 14).toFixed(1)} ${(-p * 60).toFixed(1)})`); c.setAttribute('r', (5 + p * 10).toFixed(1)); c.setAttribute('opacity', (p < .2 ? p * 2.5 : (1 - p) * .6).toFixed(2)); });
  needle.setAttribute('transform', `rotate(${(42 + Math.sin(t * 2.6) * 8 + Math.sin(t * 7.3) * 3).toFixed(1)} 352 214)`);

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

// ---------- speech ----------
let sayT;
function talk(text, loud) {
  say.textContent = text; say.classList.toggle('loud', !!loud);
  const p = svg.createSVGPoint(); p.x = 205; p.y = 250; const qq = p.matrixTransform(svg.getScreenCTM());
  say.style.left = qq.x + 'px'; say.style.top = Math.max(qq.y, say.offsetHeight + 64) + 'px';
  say.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => say.classList.remove('on'), 2600);
}

// ---------- story ----------
const sleep = ms => new Promise(res => setTimeout(res, ms));
const lit = on => body.classList.toggle('dark', !on);
const darkLines = ['Hello?', 'Hi there…', 'Hello?', 'Is someone there?'];

function start() {
  run++; stage = 'dark'; lit(false); plate.style.display = 'none'; forced = null; armOn = false;
  lever.removeAttribute('transform'); S.brow.t = 0;
  let i = 0; clearInterval(darkLoop); talk(darkLines[i++]);
  darkLoop = setInterval(() => talk(darkLines[i++ % darkLines.length]), 2600);
  clearTimeout(hintT); hint.classList.remove('on');
  hintT = setTimeout(() => stage === 'dark' && hint.classList.add('on'), 6000);
}

async function ouch() {
  const id = run; stage = 'ouch'; clearInterval(darkLoop); hint.classList.remove('on');
  lidBase.L = lidBase.R = 1; shake = 7; S.squash.s += .1; S.brow.t = 8;
  talk('Ouch! That hurt!', 1); await sleep(1500); if (id !== run) return;
  lidBase.L = lidBase.R = 0; S.brow.t = 0;
  talk('Phew…'); await sleep(1200); if (id !== run) return;
  talk('Hang on. The switch…'); forced = { x: 20, y: 440 }; await sleep(1100); if (id !== run) return;
  armOn = true; await sleep(800); if (id !== run) return;
  lever.setAttribute('transform', 'rotate(180 30 428)'); clack.setAttribute('opacity', '1');
  for (const [on, ms] of [[1, 60], [0, 140], [1, 40], [0, 240], [1, 0]]) { lit(on); if (ms) await sleep(ms); }
  setTimeout(() => clack.setAttribute('opacity', '0'), 800);
  armOn = false; forced = null; S.brow.t = -10; hop(7); wiggle();
  talk('Ah. That’s better.'); await sleep(1500); if (id !== run) return;
  S.brow.t = 0; await sleep(600);
  talk('Forgive the state of me. Long war. Longer parties.'); await sleep(2800); if (id !== run) return;
  stage = 'lit'; plate.style.display = 'block';
}

const idle = ['Hey! Watch it.', 'Mind the eyes. They’re the only originals.', 'Steady on.', 'Twelve campaigns. Thirteen hangovers.', 'Do you mind? I was brooding.', 'I see you. Both of you. Wait…'];
let n = 0;
svg.addEventListener('pointerdown', ev => {
  held = true; target = toSvg(ev); lastMove = performance.now();
  const onEye = ev.target.closest('.eyehit');
  if (stage === 'dark') { if (onEye) ouch(); return; }
  if (!body.classList.contains('dark') && ev.target.closest('#sw')) { start(); talk('…oh. Not again.'); return; }
  if (stage !== 'lit' || !onEye) return;
  const side = onEye.closest('#eyeL') ? 'L' : 'R';
  squintUntil[side] = performance.now() + 500; S.brow.s += side === 'L' ? 3 : 3; shake = 3; wiggle();
  if (n % 4 === 3) { hop(5); talk('Again?! Seriously?', 1); } else talk(idle[n % idle.length]);
  n++;
});

start();
})();
