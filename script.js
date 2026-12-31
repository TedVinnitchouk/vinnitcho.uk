const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cursor = { x: 0, y: 0, active: false };
let width, height, step, period, crest, pull = 0;
let time = 0, lastFrame = 0, frame, accent = 'white';

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  step = Math.max(8, Math.min(13, height / 17, width / 92));
  period = Math.min(width * 1.1, Math.max(width * 0.57, height * 3.4));
  crest = width * 0.62;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  draw();
}

// Space the digits by distance along the breaking lip, including the overhang.
function trace(points, spacing, row, rowFade) {
  let [x, y] = points;
  let remaining = spacing / 2, index = 0;
  for (let i = 2; i < points.length; i += 6) {
    // Fade the far side of the curl so the opening stays visible.
    ctx.globalAlpha = (0.94 - rowFade) * (i === 14 ? Math.exp(-row * 0.52) : 1);
    const startX = x, startY = y;
    const [ax, ay, bx, by, cx, cy] = points.slice(i, i + 6);
    for (let k = 1; k <= 36; k++) {
      const t = k / 36, u = 1 - t;
      const a = u*u*u, b = 3*u*u*t, c = 3*u*t*t, d = t*t*t;
      if (i === 20) ctx.globalAlpha = (0.94 - rowFade) * Math.exp(-row * 0.52 * (1-t)**4);
      const nextX = a*startX + b*ax + c*bx + d*cx;
      const nextY = a*startY + b*ay + c*by + d*cy;
      const dx = nextX - x, dy = nextY - y;
      const length = Math.hypot(dx, dy);
      while (remaining <= length) {
        const px = x + dx * remaining / length;
        const py = y + dy * remaining / length;
        if (px > -step && px < width + step && py < height + step) {
          const seed = Math.sin(index * 78.23 + row * 39.41) * 43758.5453;
          ctx.fillText(seed - Math.floor(seed) < 0.5 ? '1' : '0', px, py);
        }
        remaining += spacing;
        index++;
      }
      remaining -= length;
      x = nextX;
      y = nextY;
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = accent;
  const rows = Math.max(5, Math.round(height / (step * 1.5)));
  for (let row = rows; row >= 0; row--) {
    const depth = row / rows;
    const size = step * (0.95 + depth * 0.15);
    ctx.font = size + 'px monospace';
    const offset = crest - depth * Math.min(height * 0.56, period * 0.15);
    const base = height * (0.81 + depth * 0.77);
    const rise = height * (0.58 + 0.05 * Math.sin(time * 1.8) +
      pull * (0.12 - 0.38 * cursor.y / height));
    const top = base - rise;
    const radius = Math.min(period * 0.19, rise * 0.68) * (1 - depth * 0.48);
    const lip = radius * (1 + 0.12 * Math.sin(time * 2.2));
    for (let x = offset - Math.floor(offset / period + 0.5) * period; x < width + period/2; x += period) {
      if (row === 0) {
        // Mask the rows behind the breaking face to leave a hollow barrel.
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.moveTo(x + lip, top + radius*0.63);
        ctx.bezierCurveTo(x + lip*0.39, top + radius*0.18, x - radius*0.30, top + radius*0.66, x, top + radius*1.08);
        ctx.bezierCurveTo(x + radius*0.34, base, x + period*0.27, base, x + period/2, base);
        ctx.lineTo(x + lip * 1.45, top + radius*0.63);
        ctx.fill();
        ctx.restore();
      }
      trace([
        x - period/2, base,
        x - period*0.28, base, x - radius*1.45, top, x, top,
        x + lip*0.71, top, x + lip, top + radius*0.27, x + lip, top + radius*0.63,
        x + lip*0.39, top + radius*0.18, x - radius*0.30, top + radius*0.66, x, top + radius*1.08,
        x + radius*0.34, base, x + period*0.27, base, x + period/2, base
      ], size * 0.99, row, depth * 0.82);
    }
  }
}

function animate(now) {
  if (now - lastFrame >= 1000 / 40) {
    const dt = Math.min(now - lastFrame, 60) / 1000;
    time += dt;
    lastFrame = now;
    pull += (Number(cursor.active) - pull) * (1 - Math.exp(-7 * dt));
    if (cursor.active) {
      crest += (cursor.x - crest) * (1 - Math.exp(-8 * dt));
    } else {
      crest = (crest + dt * period * 0.105) % period;
    }
    draw();
  }
  frame = requestAnimationFrame(animate);
}

function follow(event) {
  const bounds = canvas.getBoundingClientRect();
  cursor.x = event.clientX - bounds.left;
  cursor.y = event.clientY - bounds.top;
  if (!cursor.active) crest += Math.round((cursor.x - crest) / period) * period;
  cursor.active = true;
}
function release() { cursor.active = false; }
canvas.addEventListener('pointermove', follow);
canvas.addEventListener('pointerdown', follow);
canvas.addEventListener('pointerleave', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerup', event => { if (event.pointerType === 'touch') release(); });
window.addEventListener('blur', release);

function motion() {
  cancelAnimationFrame(frame);
  if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(animate);
}

function updateColor() {
  const y = Math.max(0, window.scrollY);
  accent = y ? 'hsl(' + (y % 360) + ', 100%, 65%)' : 'white';
  document.body.style.color = accent;
  if (reduced.matches) draw();
}

resize();
updateColor();
motion();
window.addEventListener('scroll', updateColor, { passive: true });
new ResizeObserver(resize).observe(canvas);
reduced.addEventListener('change', motion);
document.addEventListener('visibilitychange', motion);