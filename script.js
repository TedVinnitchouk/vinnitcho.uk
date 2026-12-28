const home = document.getElementById('center-content');
const wheel = document.querySelector('nav svg');
const links = [...wheel.querySelectorAll('a')];
const pointer = document.getElementById('pointer');
const step = 360 / links.length;
let angle = 0;
let selected;

function updateOutline() {
  const y = Math.max(0, window.scrollY);
  home.style.setProperty('--accent', y ? 'hsl(' + (y % 360) + ', 100%, 65%)' : 'white');
}
window.addEventListener('scroll', updateOutline, { passive: true });
updateOutline();

function select(index) {
  if (selected === links[index]) return;
  selected?.classList.remove('selected');
  selected = links[index];
  selected.classList.add('selected');
  const delta = index * step - angle;
  angle += delta - 360 * Math.round(delta / 360);
  pointer.style.transform = 'rotate(' + angle + 'deg)';
}

// Use the direction from the wheel's center, even beyond its outer edge.
function selectAt(event) {
  const rect = wheel.getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  if (Math.hypot(x, y) < 3) {
    if (!selected) select(0);
    return;
  }
  const degrees = Math.atan2(x, -y) * 180 / Math.PI;
  select(Math.round((degrees + 360) / step) % links.length);
}

window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch') selectAt(event);
});

document.addEventListener('click', event => {
  // Leave normal link clicks and keyboard activation to the browser.
  if (event.defaultPrevented || event.button !== 0 || event.target.closest('a')) return;
  if (!selected || event.pointerType === 'touch') selectAt(event);
  window.location.assign(selected.getAttribute('href'));
});

links.forEach((link, i) => {
  link.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') select(i);
  });
  link.addEventListener('pointercancel', () => {
    if (selected === link) {
      link.classList.remove('selected');
      selected = null;
    }
  });
  link.addEventListener('focus', () => select(i));
  link.addEventListener('keydown', event => {
    const direction = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[event.key];
    if (!direction) return;
    event.preventDefault();
    links[(i + direction + links.length) % links.length].focus();
  });
});
