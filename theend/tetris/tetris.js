// Tetris on Birdy's computer: type "tetris" on the command line. Green phosphor, like the rest of the screen.
// The same game also runs on the old console under the computer: open(de, { win: true, rect, onEnd }) plays it
// over the workshop window – translucent pieces, no frame, no numbers, and it only ends when you lose.
// Touch: tap anywhere = turn, hold and push a thumb like a stick = move / drop faster, flick down = drop. Keys: arrows, space, P, Esc.
(() => {
'use strict';
let W = 10, H = 20;   // the console in the window plays on the window's own grid (one pane = one cell)
const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
const SHADE = { I: 1, O: .78, T: .9, S: .7, Z: .82, J: .62, L: .95 };
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} } };
let de = true;
const L = () => de
  ? { lines: 'REIHEN', level: 'STUFE', next: 'NÄCHSTER', hi: 'REKORD', over: 'GAME OVER', again: 'TIPPEN = NOCHMAL', paused: 'PAUSE', exit: 'ENDE' }
  : { lines: 'LINES', level: 'LEVEL', next: 'NEXT', hi: 'BEST', over: 'GAME OVER', again: 'TAP = PLAY AGAIN', paused: 'PAUSED', exit: 'EXIT' };

let WIN = null, BASEA = 1, endAt = 0, joy, knob, stick = null, root, cv, ctx, nx, nctx, board, cur, next, bag = [], score, lines, level, dropT, over, paused, raf, last, cell = 20, lock = 0;

function build() {
  const css = `
#tet.win{background:none;padding:0}
#tet.win::after{display:none}
#tet.win .stats{display:none}
#tet.win #tetB{position:fixed}
#tet.svg #tetB{display:none}
#tet{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:max(14px,env(safe-area-inset-top)) 12px max(14px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at center,#0c2a14 0%,#06140a 70%,#020703 100%);font:20px/1.2 VT323,monospace;color:#6dff8a;text-shadow:0 0 6px rgba(109,255,138,.65);touch-action:none;-webkit-user-select:none;user-select:none}
#tet.on{display:flex}
#tet::after{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.28) 2px 4px);box-shadow:inset 0 0 90px rgba(0,0,0,.85)}
#tet{justify-content:flex-start}
#tet .stats{display:flex;align-items:flex-end;justify-content:space-between;gap:6px;margin-top:4px}
#tet .stats div{display:flex;flex-direction:column;min-width:0}
#tet .stats b{font-weight:400;font-size:24px;line-height:1}
#tet .stats small{font-size:15px;opacity:.75}
#tet canvas{display:block}
#tet .x{background:none;border:1px dashed rgba(109,255,138,.55);color:inherit;font:inherit;text-shadow:inherit;cursor:pointer;touch-action:manipulation}
#tet .joy{position:fixed;width:96px;height:96px;margin:-48px 0 0 -48px;border:1px dashed rgba(109,255,138,.45);border-radius:50%;pointer-events:none;display:none}
#tet .joy i{position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(109,255,138,.18);border:1px solid rgba(109,255,138,.7);box-shadow:0 0 8px rgba(109,255,138,.6)}
#tet .x{align-self:center;min-width:40px;min-height:40px;font-size:20px}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'tet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Tetris');
  root.innerHTML = `<div class="stats"><div><small data-k="next"></small><canvas id="tetN" width="64" height="40"></canvas></div>
<div><small>SCORE</small><b id="tetS">0</b></div><div><small data-k="lines"></small><b id="tetL">0</b></div>
<div><small data-k="level"></small><b id="tetV">1</b></div><div><small data-k="hi"></small><b id="tetH">0</b></div><button class="x" aria-label="exit">✕</button></div>
<canvas id="tetB"></canvas><div class="joy"><i></i></div>`;
  document.body.appendChild(root);
  cv = root.querySelector('#tetB'); ctx = cv.getContext('2d'); nx = root.querySelector('#tetN'); nctx = nx.getContext('2d');
  root.querySelector('.x').onclick = close;
  // our usual controls: a quick tap anywhere turns the piece; a thumb held down and pushed works like the
  // stick in the flight game: left / right moves (faster the further you push), down drops faster,
  // a quick flick down drops the piece all the way
  joy = root.querySelector('.joy'); knob = joy.firstElementChild;
  const touches = new Map();
  root.addEventListener('pointerdown', e => {
    if (e.target.closest('.x')) return;
    e.preventDefault();
    if (over) { if (curtainDone() && !WIN) restart(); return; }
    touches.set(e.pointerId, { ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), stick: false });
  });
  root.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId); if (!t) return;
    t.x = e.clientX; t.y = e.clientY;
    if (!t.stick && Math.hypot(t.x - t.ox, t.y - t.oy) > 12) {
      if (stick) { // a second thumb only taps
        t.dead = true;
      } else { t.stick = true; stick = t; stick.nextX = 0; stick.nextY = 0; joy.style.left = t.ox + 'px'; joy.style.top = t.oy + 'px'; joy.style.display = 'block'; }
    }
    if (t.stick) {
      const R = 48, dx = Math.max(-R, Math.min(R, t.x - t.ox)), dy = Math.max(-R, Math.min(R, t.y - t.oy));
      knob.style.transform = `translate(${dx}px,${dy}px)`;
    }
  });
  const up = e => {
    const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId);
    const dt = performance.now() - t.t0, dy = t.y - t.oy, dx = t.x - t.ox;
    if (t === stick) { const ok = !t.noDown; stick = null; joy.style.display = 'none'; knob.style.transform = ''; if (ok && dy > 60 && dt < 260 && dy > Math.abs(dx) * 1.5) act('drop'); }
    else if (!t.dead && dt < 350 && e.type === 'pointerup') act('rot');
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  addEventListener('keydown', e => {
    if (!root.classList.contains('on')) return;
    const k = e.key; const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rot', ArrowDown: 'soft', ' ': 'drop', x: 'rot', p: 'pause', P: 'pause' }[k];
    if (k === 'Escape') { e.preventDefault(); if (!WIN) close(); return; }   // on the console only losing ends the game
    if (m) { e.preventDefault(); e.stopPropagation(); act(m); }
  }, true);
  addEventListener('resize', () => root.classList.contains('on') && size());
}
function size() {
  if (WIN) {
    const r = WIN.rect(), dpr = Math.min(2, devicePixelRatio || 1);
    cell = Math.min(r.width / W, r.height / H);   // exact pane size, so every piece sits in a pane
    cv.width = W * cell * dpr; cv.height = H * cell * dpr; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
    cv.style.left = Math.round(r.left + (r.width - W * cell) / 2) + 'px'; cv.style.top = Math.round(r.top + r.height - H * cell) + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return;
  }
  cv.style.left = cv.style.top = '';
  const vw = innerWidth, vh = innerHeight, cs = getComputedStyle(root);
  const padT = parseFloat(cs.paddingTop) || 14, thumbs = Math.max(130, vh * .17);
  cell = Math.max(12, Math.floor(Math.min((vw - 24) / W, (vh - padT - 64 - thumbs) / H)));
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * cell * dpr; cv.height = H * cell * dpr; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  root.querySelector('.stats').style.width = W * cell + 'px';
  nx.width = 64 * dpr; nx.height = 40 * dpr; nx.style.width = '64px'; nx.style.height = '40px'; nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function piece(t) { return { t, cells: SHAPES[t].map(c => c.slice()), x: Math.floor(W / 2) - 2, y: t === 'I' ? -1 : 0 }; }
function fromBag() { if (!bag.length) { bag = Object.keys(SHAPES); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return piece(bag.pop()); }
function fits(cells, x, y) { return cells.every(([cx, cy]) => { const X = cx + x, Y = cy + y; return X >= 0 && X < W && Y < H && (Y < 0 || !board[Y][X]); }); }
function rotated(p) { if (p.t === 'O') return p.cells; const n = p.t === 'I' ? 4 : 3; return p.cells.map(([x, y]) => [n - 1 - y, x]); }
function act(a) {
  if (anim && a !== 'pause') return;   // rows are being cleared
  if (over) { if ((a === 'drop' || a === 'rot') && curtainDone()) restart(); return; }
  if (a === 'pause') { paused = !paused; draw(); return; }
  if (paused) return;
  if (a === 'left' && fits(cur.cells, cur.x - 1, cur.y)) { cur.x--; lock = 0; }
  else if (a === 'right' && fits(cur.cells, cur.x + 1, cur.y)) { cur.x++; lock = 0; }
  else if (a === 'rot') { const r = rotated(cur); for (const k of [0, -1, 1, -2, 2]) if (fits(r, cur.x + k, cur.y)) { cur.cells = r; cur.x += k; lock = 0; break; } }
  else if (a === 'soft') { if (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; score += 1; dropT = 0; } else settle(); }
  else if (a === 'drop') { let n = 0; while (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; n++; } score += n * 2; settle(); }
  draw();
}
function settle() {
  for (const [cx, cy] of cur.cells) { const Y = cy + cur.y; if (Y < 0) { gameOver(); return; } board[Y][cx + cur.x] = cur.t; }
  const full = []; for (let y = 0; y < H; y++) if (board[y].every(Boolean)) full.push(y);
  if (full.length) {
    // full rows: the game waits while they go (a short wipe; four at once get the big show), then they drop out
    const four = full.length >= 4;
    anim = { rows: full, t: 0, dur: four ? 1.15 : .32, four, sparks: [] };
    if (four) for (const y of full) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) {
      const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
      anim.sparks.push({ x: (x + .5) * cell, y: (y + .5) * cell, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: .6 + Math.random() * .5, s: 2 + Math.random() * 3 });
    }
    score += [0, 100, 300, 500, 800][full.length] * level; lines += full.length; level = 1 + Math.floor(lines / 10);
    if (stick) { stick.noDown = true; stick.nextY = 0; }
    return;
  }
  nextPiece();
}
function finishClear() {
  for (const y of anim.rows) { board.splice(y, 1); board.unshift(Array(W).fill(null)); }
  anim = null; nextPiece();
}
function nextPiece() {
  cur = next; next = fromBag(); lock = 0;
  if (stick) { stick.noDown = true; stick.nextY = 0; }   // a new piece: no fast drop until the thumb lets go
  if (!fits(cur.cells, cur.x, cur.y)) gameOver();
}
let flash = 0, anim = null, shake = 0, curtain = -1;   // curtain: seconds since game over (-1 = none)
const curtainDone = () => curtain >= H * .05 + .3;   // one row of bricks every 50 ms, bottom to top, then a short pause
function gameOver() { over = true; curtain = 0; anim = null; stick = null; if (joy) { joy.style.display = 'none'; knob.style.transform = ''; } const hi = store.get('theend.tetrisHi', 0); if (score > hi) store.set('theend.tetrisHi', score); draw(); }
function restart() { board = Array.from({ length: H }, () => Array(W).fill(null)); bag = []; cur = fromBag(); next = fromBag(); score = 0; lines = 0; level = 1; dropT = 0; over = false; paused = false; lock = 0; anim = null; shake = 0; curtain = -1; draw(); }
function block(c, x, y, s, a = 1, ghost = false) {
  c.globalAlpha = a * BASEA;
  if (ghost) { c.strokeStyle = 'rgba(109,255,138,.5)'; c.setLineDash([3, 3]); c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); c.setLineDash([]); c.globalAlpha = 1; return; }
  c.shadowColor = 'rgba(109,255,138,.8)'; c.shadowBlur = 6;
  c.fillStyle = `rgba(109,255,138,${.2 + .25 * a})`; c.fillRect(x + 1, y + 1, s - 2, s - 2);
  c.strokeStyle = '#6dff8a'; c.lineWidth = 1.4; c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  c.shadowBlur = 0; c.fillStyle = 'rgba(200,255,210,.5)'; c.fillRect(x + 3, y + 3, s * .3, 2);
  c.globalAlpha = 1;
}
// on the console the room draws the pieces itself, inside the window (behind the iron bars and everything
// in front of it): it gets a list of cells [x, y, glow 0..1, brick] and the TETRIS! fade (or -1)
function drawWin() {
  const out = [], k = anim ? anim.t / anim.dur : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!board[y][x]) continue;
    let glow = 0;
    if (anim && anim.rows.includes(y)) {
      if (!anim.four) { if (Math.abs(x - (W - 1) / 2) / (W / 2) < k * 1.25 - .15) continue; glow = Math.max(0, .9 - k); }
      else { if (k > .6) continue; glow = .5 + .5 * Math.abs(Math.sin(k * 30)); }
    }
    out.push([x, y, glow, 0]);
  }
  if (!over && !anim) for (const [cx, cy] of cur.cells) if (cy + cur.y >= 0) out.push([cx + cur.x, cy + cur.y, 0, 0]);
  if (over && curtain >= 0) { const n = Math.min(H, Math.floor(curtain / .05) + 1); for (let r = 0; r < n; r++) for (let x = 0; x < W; x++) out.push([x, H - 1 - r, 0, 1]); }
  WIN.render(out, anim && anim.four ? k : -1, over ? null : SHAPES[next.t]);   // and the next piece, for the computer's screen
}
function draw() {
  if (WIN && typeof WIN.render === 'function') return drawWin();   // (an older room page without it: draw on the canvas)
  const w = W * cell, h = H * cell;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#6dff8a'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(109,255,138,.8)'; ctx.shadowBlur = 8; if (!WIN) ctx.strokeRect(1, 1, w - 2, h - 2); ctx.shadowBlur = 0;
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10);
  const k = anim ? anim.t / anim.dur : 0;
  for (let y = 0; y < H; y++) {
    const gone = anim && anim.rows.includes(y);
    for (let x = 0; x < W; x++) {
      if (!board[y][x]) continue;
      if (!gone) { block(ctx, x * cell, y * cell, cell, SHADE[board[y][x]]); continue; }
      if (!anim.four) {
        // a single wipe: the row lights up, then the blocks vanish from the middle outwards
        const fromMid = Math.abs(x - (W - 1) / 2) / (W / 2), cut = k * 1.25 - .15;
        if (fromMid < cut) continue;
        block(ctx, x * cell, y * cell, cell, 1);
        ctx.fillStyle = `rgba(220,255,225,${Math.max(0, .7 - k)})`; ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
      } else {
        // four rows: they glow white, wobble, shrink into sparks
        const sc = k < .35 ? 1 + Math.sin(k * 40) * .06 : Math.max(0, 1 - (k - .35) / .25);
        if (sc <= 0) continue;
        const cx = (x + .5) * cell, cy = (y + .5) * cell, s2 = cell * sc;
        block(ctx, cx - s2 / 2, cy - s2 / 2, s2, 1);
        ctx.fillStyle = `rgba(235,255,240,${.4 + .5 * Math.abs(Math.sin(k * 30))})`; ctx.fillRect(cx - s2 / 2 + 1, cy - s2 / 2 + 1, s2 - 2, s2 - 2);
      }
    }
  }
  if (anim && anim.four) {
    ctx.fillStyle = '#c8ffd2'; ctx.shadowColor = 'rgba(109,255,138,1)'; ctx.shadowBlur = 10;
    for (const p of anim.sparks) if (p.life > 0) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    // TETRIS! grows in the middle and fades out
    const tk = Math.min(1, k / .3), a = k > .75 ? (1 - k) / .25 : 1;
    ctx.save(); ctx.translate(w / 2, h * .42); ctx.scale(.4 + .7 * (1 - Math.pow(1 - tk, 3)), .4 + .7 * (1 - Math.pow(1 - tk, 3)));
    ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${Math.round(cell * 1.55)}px VT323, monospace`;
    ctx.fillStyle = 'rgba(2,8,4,.75)'; ctx.fillRect(-cell * 4, -cell * .9, cell * 8, cell * 1.8);
    ctx.fillStyle = '#e6ffe9'; ctx.shadowColor = 'rgba(109,255,138,1)'; ctx.shadowBlur = 18; ctx.fillText('TETRIS!', 0, 0);
    ctx.restore(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  ctx.restore();
  if (!over && !anim) {
    for (const [cx, cy] of cur.cells) if (cy + cur.y >= 0) block(ctx, (cx + cur.x) * cell, (cy + cur.y) * cell, cell, SHADE[cur.t]);
  }
  if (flash > 0) { ctx.fillStyle = `rgba(109,255,138,${flash * .6})`; ctx.fillRect(0, 0, w, h); }
  if (over && curtain >= 0) {
    // the brick curtain: game over pulls a wall of bricks up from the bottom, row by row
    const n = Math.min(H, Math.floor(curtain / .05) + 1), bw = WIN ? cell : cell * 2;
    for (let r = 0; r < n; r++) {
      const y = (H - 1 - r) * cell, off = r % 2 && !WIN ? -cell : 0;   // in the window: one brick per pane
      if (!WIN) { ctx.fillStyle = '#06140a'; ctx.fillRect(2, y, w - 4, cell); }
      ctx.globalAlpha = BASEA;
      ctx.save(); ctx.beginPath(); ctx.rect(2, y, w - 4, cell); ctx.clip();
      for (let x = off; x < w; x += bw) {
        ctx.fillStyle = 'rgba(109,255,138,.22)'; ctx.fillRect(x + 1.5, y + 1.5, bw - 3, cell - 3);
        ctx.strokeStyle = '#6dff8a'; ctx.lineWidth = 1.2; ctx.shadowColor = 'rgba(109,255,138,.7)'; ctx.shadowBlur = 4; ctx.strokeRect(x + 1.5, y + 1.5, bw - 3, cell - 3); ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(200,255,210,.35)'; ctx.fillRect(x + 4, y + 4, bw * .35, 2);
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }
  const T = L();
  if ((over && curtainDone() && !WIN) || paused) {   // on the console: just the wall of bricks, no text
    ctx.fillStyle = 'rgba(2,8,4,.78)'; ctx.fillRect(0, h * .36, w, h * .24);
    ctx.fillStyle = '#6dff8a'; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(109,255,138,.9)'; ctx.shadowBlur = 8;
    ctx.font = `${Math.round(cell * (WIN ? 1.05 : 1.5))}px VT323, monospace`; ctx.fillText(over ? T.over : T.paused, w / 2, h * .47);
    if (over && !WIN) { ctx.font = `${Math.round(cell * .9)}px VT323, monospace`; ctx.fillText(T.again, w / 2, h * .55); }
    ctx.shadowBlur = 0;
  }
  // side panel
  nctx.clearRect(0, 0, 64, 40);
  const s = 11, nc = SHAPES[next.t], mx = Math.max(...nc.map(c => c[0])) + 1, my = Math.max(...nc.map(c => c[1])) + 1;
  for (const [cx, cy] of nc) block(nctx, 32 - mx * s / 2 + cx * s, 20 - my * s / 2 + cy * s, s, SHADE[next.t]);
  root.querySelector('#tetS').textContent = score; root.querySelector('#tetL').textContent = lines; root.querySelector('#tetV').textContent = level;
  root.querySelector('#tetH').textContent = Math.max(score, store.get('theend.tetrisHi', 0));
}
function loop(now) {
  // one bad frame must never stop the game (or the way back to the room)
  try { step(now); } catch (e) { console.error(e); if (WIN) { close(); return; } }
  if (root.classList.contains('on')) raf = requestAnimationFrame(loop);
}
function step(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (stick && !over && !paused) {
    // the stick picks one direction at a time: pushing down never slips into a sideways move (and the
    // other way round) until the thumb comes back to the middle. After a piece lands, the fast drop
    // waits until the thumb comes back up (or is lifted), so the next piece doesn't shoot down too.
    const R = 48, dx = Math.max(-R, Math.min(R, stick.x - stick.ox)), dy = Math.max(-R, Math.min(R, stick.y - stick.oy)), DZ = 14;
    if (Math.abs(dx) <= DZ && dy <= DZ) { stick.axis = null; stick.noDown = false; }
    else if (!stick.axis) stick.axis = dy > Math.abs(dx) ? 'y' : 'x';
    if (stick.axis === 'x') {
      stick.nextX -= dt;
      if (stick.nextX <= 0) { act(dx > 0 ? 'right' : 'left'); stick.nextX = .2 - .14 * (Math.abs(dx) - DZ) / (R - DZ); }
    } else stick.nextX = 0;
    if (stick.axis === 'y' && !stick.noDown && dy > DZ + 4) { stick.nextY -= dt; if (stick.nextY <= 0) { act('soft'); stick.nextY = .11 - .07 * (dy - DZ) / (R - DZ); } }
    else stick.nextY = 0;
  }
  if (anim && !paused) {
    anim.t += dt; shake = Math.max(0, shake - dt * 2.5);
    if (anim.four && anim.t < dt * 1.5) { shake = 1; flash = .5; }
    for (const p of anim.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.vx *= .985; p.life -= dt; }
    flash = Math.max(0, flash - dt);
    if (anim.t >= anim.dur) finishClear();
    draw();
  } else if (!over && !paused) {
    flash = Math.max(0, flash - dt);
    dropT += dt; const speed = Math.max(.06, .8 * Math.pow(.85, level - 1));
    if (dropT >= speed) { dropT = 0; if (fits(cur.cells, cur.x, cur.y + 1)) cur.y++; else { lock += speed; if (lock > .45) settle(); } }
    draw();
  }
  if (over && curtain >= 0 && !curtainDone()) { curtain += dt; draw(); if (curtainDone()) endAt = now + (WIN ? 500 : 1600); }
  if (WIN && over && endAt && now >= endAt) { endAt = 0; close(); }
}
function open(isDe, opts) {
  de = isDe !== false;
  if (!root) build();
  WIN = opts && opts.win ? opts : null; W = WIN && WIN.cols || 10; H = WIN && WIN.rows || 20; BASEA = WIN ? .5 : 1; endAt = 0; root.classList.toggle('win', !!WIN); root.classList.toggle('svg', !!(WIN && WIN.render));
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // put the phone keyboard away
  for (const el of root.querySelectorAll('[data-k]')) el.textContent = L()[el.dataset.k];
  root.querySelector('.x').setAttribute('aria-label', L().exit);
  root.classList.add('on'); size(); restart();
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function close() {
  root.classList.remove('on'); cancelAnimationFrame(raf);
  if (WIN) { if (WIN.render) WIN.render([], -1); const done = WIN.onEnd; root.classList.remove('svg'); WIN = null; BASEA = 1; root.classList.remove('win'); if (done) done(); return; }
  if (window.onTetrisClose) window.onTetrisClose();
}
window.openTetris = open;
window.__tetris = { get board() { return board; }, setCur(t) { cur = piece(t); }, get anim() { return anim; } };   // for tests
})();
