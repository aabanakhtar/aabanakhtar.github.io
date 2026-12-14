const gallery = document.querySelector('.gallery');
const tiles = [...gallery.querySelectorAll('.tile')];
const controls = document.querySelector('.controls');
const position = controls.querySelector('output');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = 0;
let pointer = null;
let suppressClick = false;

function render(offset = 0) {
  const width = gallery.clientWidth;
  const radius = width * (width < 560 ? .31 : .34);
  tiles.forEach((tile, index) => {
    const distance = ((index - selected + 2 + tiles.length) % tiles.length) - 2;
    const angle = (distance + offset) * (Math.PI * 2 / tiles.length);
    const depth = (Math.cos(angle) + 1) / 2;
    tile.style.setProperty('--x', Math.sin(angle) * radius + 'px');
    tile.style.setProperty('--y', (distance + offset) * (width < 560 ? 40 : 50) + 'px');
    tile.style.setProperty('--tilt', Math.sin(angle) * 9 + 'deg');
    tile.style.setProperty('--scale', .63 + depth * .37);
    tile.style.setProperty('--opacity', .43 + depth * .57);
    tile.style.setProperty('--depth', Math.round(depth * 100));
    tile.classList.toggle('is-active', index === selected);
    tile.querySelector('a').tabIndex = index === selected ? 0 : -1;
  });
  position.value = String(selected + 1).padStart(2, '0') + ' / 05 · ' +
    tiles[selected].querySelector('.tile-name').textContent;
}

function select(index) {
  selected = (index + tiles.length) % tiles.length;
  render();
}

controls.querySelectorAll('button').forEach((button) => {
  button.addEventListener('click', () => select(selected + Number(button.dataset.step)));
});

function useKeyboard(event) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const focusedTile = gallery.contains(document.activeElement);
  select(selected + (event.key === 'ArrowRight' ? 1 : -1));
  if (focusedTile) tiles[selected].querySelector('a').focus({ preventScroll: true });
}

gallery.closest('section').addEventListener('keydown', useKeyboard);
gallery.addEventListener('dragstart', (event) => event.preventDefault());
gallery.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  pointer = { id: event.pointerId, x: event.clientX, active: false };
});

gallery.addEventListener('pointermove', (event) => {
  if (pointer?.id !== event.pointerId) return;
  const distance = event.clientX - pointer.x;
  if (!pointer.active && Math.abs(distance) < 10) return;
  pointer.active = true;
  gallery.setPointerCapture(event.pointerId);
  gallery.classList.add('dragging');
  if (!motion.matches) render(Math.max(-1, Math.min(1, distance / 145)));
});

function endDrag(event) {
  if (pointer?.id !== event.pointerId) return;
  const distance = event.clientX - pointer.x;
  suppressClick = pointer.active;
  pointer = null;
  gallery.classList.remove('dragging');
  select(selected + (event.type === 'pointerup' && Math.abs(distance) >= 35 ? -Math.sign(distance) : 0));
}

gallery.addEventListener('pointerup', endDrag);
gallery.addEventListener('pointercancel', endDrag);
gallery.addEventListener('pointerleave', (event) => {
  if (pointer && !pointer.active) endDrag(event);
});

gallery.addEventListener('click', (event) => {
  const tile = event.target.closest('.tile');
  if (!tile) return;
  if (suppressClick && event.detail) {
    event.preventDefault();
    suppressClick = false;
    return;
  }
  const index = tiles.indexOf(tile);
  if (index !== selected) {
    event.preventDefault();
    select(index);
    tiles[index].querySelector('a').focus({ preventScroll: true });
  }
});

document.documentElement.classList.add('enhanced');
document.querySelector('#gallery-help').hidden = false;
controls.hidden = false;
new ResizeObserver(() => render()).observe(gallery);
render();
