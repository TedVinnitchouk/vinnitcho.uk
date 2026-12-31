const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cursor = { active: false, x: 0, y: 0 };
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%&*+=?<>[]{}~^|:;/';
const seed = Math.random() * 1000;
const tau = Math.PI * 2;
let width, height, step, period, rows;
let time = 0, lastFrame = 0, frame, accent = 'white';
let focusX = 0, focusY = 0, pull = 0;

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  step = Math.max(9, Math.min(14, width / 105, height / 16));
  period = Math.min(width * 1.1, Math.max(width * 0.72, height * 2.9));
  rows = Math.max(5, Math.round(height / (step * 1.32)));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  draw();
}

// Each character stays on the same strand while waves travel through the grid.
function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = accent;
  const radius = Math.min(width * 0.42, period * 0.33);
  for (let row = rows; row >= 0; row--) {
    const depth = row / rows;
    const size = step * (0.92 + 0.23 * depth);
    const spacing = width < 600 ? step * 1.07 : size * 0.95;
    const count = Math.ceil((width / 2 + period * 0.1) / spacing);
    ctx.font = size + 'px monospace';
    const opacity = 0.94 - depth * 0.82;
    for (let col = -count; col <= count; col++) {
      const anchor = width / 2 + col * spacing;
      const u = anchor / period * tau;
      const phase = u - time * 0.85 + 1.9 - depth * (width < 600 ? 0.28 : 0.62);
      const swell = Math.sin(u * 0.57 + time * 0.39 + depth * 1.3);
      // Steepen the forward face, then let it roll back into the trough.
      const steepness = 0.42 + 0.22 * Math.sin(time * 1.32 - depth * 1.6);
      const theta = phase + steepness * Math.sin(phase);
      const lift = (1 + Math.cos(theta)) / 2;
      const position = anchor + period * 0.048 * lift;
      const distance = (position - focusX) / radius;
      const influence = pull * Math.exp(-distance * distance * 2.2);
      const x = position + influence * distance * radius * 0.36;
      const level = 0.74 + depth * 0.99 - (0.46 - depth * 0.18) * lift
        - 0.095 * swell - 0.048 * Math.sin(2 * phase - time * 0.53);
      // Raise the surface toward the pointer and send smaller ripples out on both sides.
      const ripple = Math.sin(Math.hypot(distance, 0.09) * 12 - time * 5 - depth * 1.2);
      const wake = (focusY - 0.68) * 0.56 - 0.11 + ripple * 0.15;
      const displacement = influence * wake;
      const y = height * (level + displacement * (displacement < 0
        ? level / (level - displacement + 0.025) : 1));
      if (y > height + size || x < -size || x > width + size) continue;
      ctx.globalAlpha = opacity + influence * (1 - opacity) * 0.84;
      const hash = Math.sin(col * 78.233 + row * 39.41 + seed) * 43758.5453;
      const glyph = alphabet[Math.floor((hash - Math.floor(hash)) * alphabet.length)];
      ctx.fillText(glyph, x, y);
    }
  }
}

function animate(now) {
  const dt = Math.min(50, now - lastFrame) / 1000;
  lastFrame = now;
  time += dt;
  const ease = 1 - Math.exp(-14 * dt);
  focusX += (cursor.x - focusX) * ease;
  focusY += (cursor.y - focusY) * ease;
  pull += (Number(cursor.active) - pull) * (cursor.active ? ease : 1 - Math.exp(-5 * dt));
  draw();
  frame = requestAnimationFrame(animate);
}

function follow(event) {
  const bounds = canvas.getBoundingClientRect();
  cursor.x = event.clientX - bounds.left;
  cursor.y = (event.clientY - bounds.top) / height;
  if (pull < 0.01) {
    focusX = cursor.x;
    focusY = cursor.y;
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