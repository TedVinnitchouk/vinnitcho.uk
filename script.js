const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let width, height, step, time = 0, lastFrame = 0, frame;
let accent = 'white';

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  step = Math.max(11, Math.min(16, width / 108));
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  draw();
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = accent;
  const rows = Math.max(7, Math.round(height / (step * 1.55)));
  for (let row = 0; row <= rows; row++) {
    const depth = row / rows;
    const spacing = step * (0.84 + depth * 0.45);
    ctx.font = spacing + 'px monospace';
    ctx.globalAlpha = 0.83 - 0.72 * depth;
    const center = width / 2;
    const columns = Math.ceil(center / spacing);
    for (let col = -columns; col <= columns; col++) {
      const x = center + col * spacing;
      const phase = x / width * 8.5 - time + 1.35 * depth;
      const ripple = 0.17 * Math.sin(phase) + 0.075 * Math.sin(phase * 1.83 + time * 0.6);
      const y = height * (0.32 + depth * 0.94 + ripple * (1 - 0.2 * depth));
      if (y > height + spacing) continue;
      const bit = Math.sin(col * 78.233 + row * 39.41) * 43758.5453;
      ctx.fillText(bit - Math.floor(bit) < 0.5 ? '1' : '0', x, y);
    }
  }
}

function animate(now) {
  if (now - lastFrame >= 1000 / 30) {
    time += Math.min(now - lastFrame, 80) * 0.00048;
    lastFrame = now;
    draw();
  }
  frame = requestAnimationFrame(animate);
}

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