// Tetris on Birdy's computer: type "tetris" on the command line. Green phosphor, like the rest of the screen.
// Touch: tap = turn, swipe left/right = move, swipe down = drop (or use the buttons). Keys: arrows, space, P, Esc.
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

let root, cv, ctx, nx, nctx, board, cur, next, bag = [], score, lines, level, dropT, over, paused, raf, last, cell = 20, lock = 0;

function build() {
  const css = `
#tet{position:fixed;inset:0;z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:max(14px,env(safe-area-inset-top)) 12px max(14px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at center,#0c2a14 0%,#06140a 70%,#020703 100%);font:20px/1.2 VT323,monospace;color:#6dff8a;text-shadow:0 0 6px rgba(109,255,138,.65);touch-action:none;-webkit-user-select:none;user-select:none}
#tet.on{display:flex}
#tet::after{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.28) 2px 4px);box-shadow:inset 0 0 90px rgba(0,0,0,.85)}
#tet .top{display:flex;align-items:flex-start;gap:14px}
#tet canvas{display:block}
#tet .side{display:flex;flex-direction:column;gap:10px;min-width:84px}
#tet .side b{display:block;font-weight:400;font-size:26px}
#tet .side small{font-size:16px;opacity:.75}
#tet .pad{display:flex;gap:8px}
#tet .pad button,#tet .x{min-width:56px;min-height:52px;background:none;border:1px dashed rgba(109,255,138,.55);color:inherit;font:inherit;font-size:26px;text-shadow:inherit;cursor:pointer;touch-action:manipulation}
#tet .pad button:active{background:rgba(109,255,138,.15)}
#tet .x{position:absolute;top:max(10px,env(safe-area-inset-top));right:12px;min-width:44px;min-height:44px;font-size:20px;z-index:1}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'tet'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Tetris');
  root.innerHTML = `<button class="x" aria-label="exit">✕</button>
<div class="top"><canvas id="tetB"></canvas><div class="side">
<div><small data-k="next"></small><canvas id="tetN" width="80" height="60"></canvas></div>
<div><small>SCORE</small><b id="tetS">0</b></div><div><small data-k="lines"></small><b id="tetL">0</b></div>
<div><small data-k="level"></small><b id="tetV">1</b></div><div><small data-k="hi"></small><b id="tetH">0</b></div></div></div>
<div class="pad"><button data-a="left" aria-label="left">◀</button><button data-a="rot" aria-label="turn">⟳</button><button data-a="right" aria-label="right">▶</button><button data-a="soft" aria-label="down">▼</button><button data-a="drop" aria-label="drop">⤓</button></div>`;
  document.body.appendChild(root);
  cv = root.querySelector('#tetB'); ctx = cv.getContext('2d'); nx = root.querySelector('#tetN'); nctx = nx.getContext('2d');
  root.querySelector('.x').onclick = close;
  // the buttons repeat while held (except turn and drop)
  for (const b of root.querySelectorAll('.pad button')) {
    let rep = null;
    const go = () => act(b.dataset.a);
    b.addEventListener('pointerdown', e => { e.preventDefault(); go(); if (b.dataset.a === 'left' || b.dataset.a === 'right' || b.dataset.a === 'soft') rep = setTimeout(function r() { go(); rep = setTimeout(r, 70); }, 220); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { clearTimeout(rep); rep = null; });
  }
  // gestures on the board: tap = turn, swipe = move / drop
  let sx = 0, sy = 0, moved = 0, t0 = 0;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); sx = e.clientX; sy = e.clientY; moved = 0; t0 = performance.now(); if (over) restart(); });
  cv.addEventListener('pointermove', e => {
    if (!e.buttons && e.pointerType === 'mouse') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > cell * .9) { act(dx > 0 ? 'right' : 'left'); sx = e.clientX; moved = 1; }
    if (dy > cell * 1.1) { act('soft'); sy = e.clientY; moved = 1; }
  });
  cv.addEventListener('pointerup', e => { const dy = e.clientY - sy; if (!moved && performance.now() - t0 < 300) act('rot'); else if (dy > cell * 3 && performance.now() - t0 < 250) act('drop'); });
  addEventListener('keydown', e => {
    if (!root.classList.contains('on')) return;
    const k = e.key; const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rot', ArrowDown: 'soft', ' ': 'drop', x: 'rot', p: 'pause', P: 'pause' }[k];
    if (k === 'Escape') { e.preventDefault(); close(); return; }
    if (m) { e.preventDefault(); e.stopPropagation(); act(m); }
  }, true);
  addEventListener('resize', () => root.classList.contains('on') && size());
}
function size() {
  const vw = innerWidth, vh = innerHeight;
  cell = Math.max(12, Math.floor(Math.min((vw - 140) / W, (vh - 170) / H)));
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * cell * dpr; cv.height = H * cell * dpr; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  nx.width = 80 * dpr; nx.height = 60 * dpr; nx.style.width = '80px'; nx.style.height = '60px'; nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  ctx.strokeStyle = 'rgba(109,255,138,.08)'; ctx.lineWidth = 1;
  for (let x = 1; x < W; x++) { ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, h); ctx.stroke(); }
  for (let y = 1; y < H; y++) { ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(w, y * cell); ctx.stroke(); }
  ctx.strokeStyle = '#6dff8a'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(109,255,138,.8)'; ctx.shadowBlur = 8; ctx.strokeRect(1, 1, w - 2, h - 2); ctx.shadowBlur = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (board[y][x]) block(ctx, x * cell, y * cell, cell, SHADE[board[y][x]]);
  if (!over) {
    let gy = cur.y; while (fits(cur.cells, cur.x, gy + 1)) gy++;
    for (const [cx, cy] of cur.cells) if (cy + gy >= 0) block(ctx, (cx + cur.x) * cell, (cy + gy) * cell, cell, 1, true);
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
  nctx.clearRect(0, 0, 80, 60);
  const s = 15, nc = SHAPES[next.t], mx = Math.max(...nc.map(c => c[0])) + 1, my = Math.max(...nc.map(c => c[1])) + 1;
  for (const [cx, cy] of nc) block(nctx, 40 - mx * s / 2 + cx * s, 30 - my * s / 2 + cy * s, s, SHADE[next.t]);
  root.querySelector('#tetS').textContent = score; root.querySelector('#tetL').textContent = lines; root.querySelector('#tetV').textContent = level;
  root.querySelector('#tetH').textContent = Math.max(score, store.get('theend.tetrisHi', 0));
}
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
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
