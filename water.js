const canvas = document.querySelector('#water');
const context = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let width, height, cell, image, water, previous;
let x, y, lastMove, lastStep;
let frame = 0;
let leaveTime = 0;

function setup() {
  // Bound the simulation cost on large displays, independent of pixel density.
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  cell = Math.max(1.7, Math.sqrt(w * h / 390000));
  width = canvas.width = Math.ceil(w / cell);
  height = canvas.height = Math.ceil(h / cell);
  image = context.createImageData(width, height);
  water = new Float32Array(width * height);
  previous = new Float32Array(width * height);
}

function drop(cx, cy, radius, strength) {
  const r = radius / cell;
  for (let j = Math.max(1, Math.floor(cy - r)); j <= cy + r && j < height - 1; j++) {
    for (let i = Math.max(1, Math.floor(cx - r)); i <= cx + r && i < width - 1; i++) {
      const weight = 1 - ((i - cx) ** 2 + (j - cy) ** 2) / (r * r);
      if (weight > 0) water[j * width + i] += strength * weight * weight * weight;
    }
  }
}

function step() {
  // Each cell responds to its four neighbors. Damping lets intersecting waves settle.
  for (let j = 1; j < height - 1; j++) {
    const end = (j + 1) * width - 1;
    for (let i = j * width + 1; i < end; i++) {
      const h = water[i];
      const neighbors = water[i - 1] + water[i + 1] + water[i - width] + water[i + width];
      previous[i] = .44 * neighbors + .15 * h - .973 * previous[i];
    }
  }
  [water, previous] = [previous, water];
}

function paint(glow) {
  const pixels = image.data;
  const radius = 300 / cell;
  for (let j = 1; j < height - 1; j++) {
    for (let i = 1; i < width - 1; i++) {
      const k = j * width + i;
      // Use the surface slope to refract the cursor light and catch the wave crests.
      const dx = water[k - 1] - water[k + 1];
      const dy = water[k - width] - water[k + width];
      const slope = dx * dx + dy * dy;
      const p = 4 * k;
      if (slope < .00001 && (Math.abs(i - x) > radius || Math.abs(j - y) > radius)) {
        pixels[p + 3] = 0;
        continue;
      }
      const bend = 55 / (1 + 3 * slope);
      const u = (i - x) * cell + bend * dx;
      const v = (j - y) * cell + bend * dy;
      const d = u * u + v * v;
      const halo = glow * Math.max(0, 44 / (1 + d / 4300) + 52 / (1 + d / 130) - 2.5);
      const light = .55 * dx + .83 * dy;
      const glint = Math.max(0, light) / (.06 + slope);
      const reflection = 28 * slope / (.045 + slope) + 14 * glint * glint * glint;
      pixels[p] = 255;
      pixels[p + 1] = 208 + .25 * reflection;
      pixels[p + 2] = 72 + reflection;
      pixels[p + 3] = Math.min(150, halo + reflection);
    }
  }
  context.putImageData(image, 0, 0);
}

function animate(now) {
  frame = 0;
  const moving = now - lastMove < 1800;
  const glow = leaveTime ? Math.max(0, 1 - (now - leaveTime) / 260) : 1;
  if (moving) {
    // Use fixed steps for consistent wave speeds and cap work after a slow frame.
    lastStep = Math.max(lastStep, now - 48);
    while (lastStep + 8 <= now) {
      step();
      lastStep += 8;
    }
  } else {
    water.fill(0);
    previous.fill(0);
  }
  paint(glow);
  // Once the water settles, the last frame keeps the glow without any more work.
  if (moving || (leaveTime && glow)) frame = requestAnimationFrame(animate);
}

function wake() {
  if (frame) return;
  lastStep = performance.now();
  frame = requestAnimationFrame(animate);
}

function disturb(event) {
  if (!context || reducedMotion.matches || !event.isPrimary) return;
  if (!water) setup();
  const nextX = event.clientX / cell;
  const nextY = event.clientY / cell;
  if (event.type === 'pointerdown') {
    drop(nextX, nextY, 30, 2.6);
    drop(nextX, nextY, 15, -2);
  } else if (leaveTime || x === undefined) {
    drop(nextX, nextY, 22, 1);
  } else {
    // Interpolate between events so even fast movements leave a continuous wake.
    const distance = Math.hypot(nextX - x, nextY - y) * cell;
    if (!distance) return;
    const count = Math.ceil(distance / 7);
    const strength = .34 * distance / (7 * count);
    for (let i = 1; i <= count; i++) {
      drop(x + (nextX - x) * i / count, y + (nextY - y) * i / count, 17, strength);
    }
  }
  x = nextX;
  y = nextY;
  leaveTime = 0;
  lastMove = performance.now();
  wake();
}

function leave() {
  if (!water || leaveTime) return;
  leaveTime = performance.now();
  wake();
}

function reset() {
  if (!water) return;
  cancelAnimationFrame(frame);
  frame = leaveTime = 0;
  x = y = water = previous = image = undefined;
  context.clearRect(0, 0, width, height);
}

window.addEventListener('pointermove', disturb, { passive: true });
window.addEventListener('pointerdown', disturb, { passive: true });
window.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') leave();
});
window.addEventListener('pointercancel', leave);
document.documentElement.addEventListener('pointerleave', leave);
window.addEventListener('blur', leave);
window.addEventListener('resize', reset);
document.addEventListener('visibilitychange', reset);
reducedMotion.addEventListener('change', reset);
