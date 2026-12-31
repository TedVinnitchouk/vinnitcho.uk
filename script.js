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
  period = Math.min(width * 1.1, Math.max(width * 0.57, height * 2.65));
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

function ramp(value) {
  const t = Math.min(1, Math.max(0, value));
  return t*t*(3 - 2*t);
}

// Digits leave the impact point on staggered arcs and fall back into the water.
function spray(x, base, age) {
  if (age < 0 || age > 1.45) return;
  ctx.font = step + 'px monospace';
  for (let n = 0; n < 58; n++) {
    const t = (age - (n * 0.137 % 0.22)) / (0.6 + (n * 0.317 % 0.6));
    if (t <= 0 || t >= 1) continue;
    const dx = (n * 0.618 % 1 - 0.5) * Math.min(period * 0.48, height * 1.6);
    const arc = 4*t*(1-t);
    const dy = height * (0.08 + 0.4 * ((Math.sin(n * 91.31) + 1) / 2));
    ctx.globalAlpha = (1-t*t) * 0.92;
    ctx.fillText(n % 2 ? '1' : '0', x + dx*t, base - arc*dy);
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
    const first = -Math.floor(offset / period + 0.5);
    for (let wave = first; offset + wave*period < width + period/2; wave++) {
      const x = offset + wave * period;
      // Neighbouring breakers collapse half a cycle apart.
      const phase = (time + 2.3 * Math.abs(wave % 2)) % 4.6;
      const fall = ramp((phase - 1.15) / 0.75);
      const rebuild = ramp((phase - 2.45) / 2.15);
      const curl = fall * (1 - rebuild);
      const collapse = ramp((phase - 1.69) / 0.96) * (1 - rebuild);
      const rise = height * (0.66 + 0.045 * Math.sin(phase * Math.PI * 2 / 4.6) +
        pull * (0.06 - 0.28 * cursor.y / height)) * (1 - 0.78 * collapse);
      const top = base - rise;
      const radius = Math.min(period*0.19, rise*0.68) * (1 - depth*0.48);
      const lip = radius * (1 + 0.32 * curl);
      const tip = top + radius*0.63 + (rise - radius*0.63) * curl;
      const face = [
        x + lip*0.39, top + radius*0.18 + rise*0.78*curl,
        x - radius*0.30 + lip*curl, top + radius*0.66 + rise*0.5*curl,
        x + lip*curl, top + radius*1.08 + (rise - radius*1.08)*curl,
        x + radius*0.34 + lip*curl, base, x + period*0.33, base, x + period/2, base
      ];
      if (row === 0) {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.moveTo(x + lip, tip);
        ctx.bezierCurveTo(...face.slice(0,6));
        ctx.bezierCurveTo(...face.slice(6));
        ctx.lineTo(x + lip*1.45, tip);
        ctx.fill();
        ctx.restore();
      }
      trace([
        x - period/2, base,
        x - period*0.28, base, x - radius*1.45, top, x, top,
        x + lip*0.71, top, x + lip, top + radius*0.27 + rise*0.28*curl, x + lip, tip,
        ...face
      ], size * 0.99, row, depth * 0.82);
      if (row === 0) spray(x + Math.min(period*0.23, height*0.53), base, phase - 1.87);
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
      crest = (crest + dt * period * 0.105) % (2 * period);
    }
    draw();
  }
  frame = requestAnimationFrame(animate);
}

function follow(event) {
  const bounds = canvas.getBoundingClientRect();
  cursor.x = event.clientX - bounds.left;
  cursor.y = event.clientY - bounds.top;
  if (!cursor.active) {
    const shift = Math.round((cursor.x - crest) / period);
    crest += shift * period;
    if (shift % 2) time += 2.3;
  }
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