const hero = document.querySelector('.intro');
const symbols = [...hero.querySelectorAll('.symbol')];
const displacement = document.querySelector('#skill-ripple feDisplacementMap');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeSymbol;
let frame;

function clearRipple() {
  cancelAnimationFrame(frame);
  activeSymbol?.classList.remove('is-rippling');
  activeSymbol = undefined;
}

function ripple(event) {
  if (reducedMotion.matches || (event.type === 'pointermove' && event.pointerType === 'touch')) return;

  const nearby = symbols.find((symbol) => {
    const bounds = symbol.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    return Math.hypot(dx, dy) < bounds.width * .8;
  });
  if (!nearby || nearby === activeSymbol) return;

  clearRipple();
  activeSymbol = nearby;
  nearby.classList.add('is-rippling');
  const start = performance.now();

  function draw(now) {
    const progress = Math.min((now - start) / 720, 1);
    displacement.setAttribute('scale', String(17 * Math.sin(progress * Math.PI * 3) * (1 - progress)));
    if (progress < 1) frame = requestAnimationFrame(draw);
    else clearRipple();
  }

  frame = requestAnimationFrame(draw);
}

hero.addEventListener('pointermove', ripple, { passive: true });
hero.addEventListener('pointerdown', ripple, { passive: true });
reducedMotion.addEventListener('change', clearRipple);
