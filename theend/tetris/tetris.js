// Tetris on Birdy's computer: type "tetris" on the command line. Green phosphor, like the rest of the screen.
// Touch: tap anywhere = turn, hold and push a thumb like a stick = move / drop faster, flick down = drop. Keys: arrows, space, P, Esc.
(() => {
'use strict';
const W = 10, H = 20;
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

let joy, knob, stick = null, root, cv, ctx, nx, nctx, board, cur, next, bag = [], score, lines, level, dropT, over, paused, raf, last, cell = 20, lock = 0;

function build() {
  const css = `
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
    if (over) { restart(); return; }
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
    if (k === 'Escape') { e.preventDefault(); close(); return; }
    if (m) { e.preventDefault(); e.stopPropagation(); act(m); }
  }, true);
  addEventListener('resize', () => root.classList.contains('on') && size());
}
function size() {
  const vw = innerWidth, vh = innerHeight, cs = getComputedStyle(root);
  const padT = parseFloat(cs.paddingTop) || 14, thumbs = Math.max(130, vh * .17);
  cell = Math.max(12, Math.floor(Math.min((vw - 24) / W, (vh - padT - 64 - thumbs) / H)));
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * cell * dpr; cv.height = H * cell * dpr; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  root.querySelector('.stats').style.width = W * cell + 'px';
  nx.width = 64 * dpr; nx.height = 40 * dpr; nx.style.width = '64px'; nx.style.height = '40px'; nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function piece(t) { return { t, cells: SHAPES[t].map(c => c.slice()), x: 3, y: t === 'I' ? -1 : 0 }; }
function fromBag() { if (!bag.length) { bag = Object.keys(SHAPES); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return piece(bag.pop()); }
function fits(cells, x, y) { return cells.every(([cx, cy]) => { const X = cx + x, Y = cy + y; return X >= 0 && X < W && Y < H && (Y < 0 || !board[Y][X]); }); }
function rotated(p) { if (p.t === 'O') return p.cells; const n = p.t === 'I' ? 4 : 3; return p.cells.map(([x, y]) => [n - 1 - y, x]); }
function act(a) {
  if (over) { if (a === 'drop' || a === 'rot') restart(); return; }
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
  let cleared = 0;
  for (let y = H - 1; y >= 0; y--) if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(W).fill(null)); cleared++; y++; }
  if (cleared) { score += [0, 100, 300, 500, 800][cleared] * level; lines += cleared; level = 1 + Math.floor(lines / 10); flash = .25; }
  cur = next; next = fromBag(); lock = 0;
  if (stick) { stick.noDown = true; stick.nextY = 0; }   // a new piece: no fast drop until the thumb lets go
  if (!fits(cur.cells, cur.x, cur.y)) gameOver();
}
let flash = 0;
function gameOver() { over = true; const hi = store.get('theend.tetrisHi', 0); if (score > hi) store.set('theend.tetrisHi', score); draw(); }
function restart() { board = Array.from({ length: H }, () => Array(W).fill(null)); bag = []; cur = fromBag(); next = fromBag(); score = 0; lines = 0; level = 1; dropT = 0; over = false; paused = false; lock = 0; draw(); }
function block(c, x, y, s, a = 1, ghost = false) {
  c.globalAlpha = a;
  if (ghost) { c.strokeStyle = 'rgba(109,255,138,.5)'; c.setLineDash([3, 3]); c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3); c.setLineDash([]); c.globalAlpha = 1; return; }
  c.shadowColor = 'rgba(109,255,138,.8)'; c.shadowBlur = 6;
  c.fillStyle = `rgba(109,255,138,${.2 + .25 * a})`; c.fillRect(x + 1, y + 1, s - 2, s - 2);
  c.strokeStyle = '#6dff8a'; c.lineWidth = 1.4; c.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  c.shadowBlur = 0; c.fillStyle = 'rgba(200,255,210,.5)'; c.fillRect(x + 3, y + 3, s * .3, 2);
  c.globalAlpha = 1;
}
function draw() {
  const w = W * cell, h = H * cell;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#6dff8a'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(109,255,138,.8)'; ctx.shadowBlur = 8; ctx.strokeRect(1, 1, w - 2, h - 2); ctx.shadowBlur = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (board[y][x]) block(ctx, x * cell, y * cell, cell, SHADE[board[y][x]]);
  if (!over) {
    for (const [cx, cy] of cur.cells) if (cy + cur.y >= 0) block(ctx, (cx + cur.x) * cell, (cy + cur.y) * cell, cell, SHADE[cur.t]);
  }
  if (flash > 0) { ctx.fillStyle = `rgba(109,255,138,${flash * .6})`; ctx.fillRect(0, 0, w, h); }
  const T = L();
  if (over || paused) {
    ctx.fillStyle = 'rgba(2,8,4,.78)'; ctx.fillRect(0, h * .36, w, h * .24);
    ctx.fillStyle = '#6dff8a'; ctx.textAlign = 'center'; ctx.shadowColor = 'rgba(109,255,138,.9)'; ctx.shadowBlur = 8;
    ctx.font = `${Math.round(cell * 1.5)}px VT323, monospace`; ctx.fillText(over ? T.over : T.paused, w / 2, h * .47);
    if (over) { ctx.font = `${Math.round(cell * .9)}px VT323, monospace`; ctx.fillText(T.again, w / 2, h * .55); }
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
  if (!over && !paused) {
    flash = Math.max(0, flash - dt);
    dropT += dt; const speed = Math.max(.06, .8 * Math.pow(.85, level - 1));
    if (dropT >= speed) { dropT = 0; if (fits(cur.cells, cur.x, cur.y + 1)) cur.y++; else { lock += speed; if (lock > .45) settle(); } }
    draw();
  }
  raf = requestAnimationFrame(loop);
}
function open(isDe) {
  de = isDe !== false;
  if (!root) build();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // put the phone keyboard away
  for (const el of root.querySelectorAll('[data-k]')) el.textContent = L()[el.dataset.k];
  root.querySelector('.x').setAttribute('aria-label', L().exit);
  root.classList.add('on'); size(); restart();
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function close() { root.classList.remove('on'); cancelAnimationFrame(raf); if (window.onTetrisClose) window.onTetrisClose(); }
window.openTetris = open;
})();
