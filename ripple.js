const hero = document.querySelector('.intro');
const skills = hero.querySelector('.skills');
const displacement = document.querySelector('#skill-ripple feDisplacementMap');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeSkill;
let frame = 0;

function clearRipple() {
  cancelAnimationFrame(frame);
  activeSkill?.classList.remove('is-rippling');
  displacement.setAttribute('scale', '0');
  activeSkill = undefined;
  frame = 0;
}

function ripple(event) {
  if (reducedMotion.matches) return;
  const skill = event.target.closest('.skill');
  if (!skill || skill === activeSkill) return;
  if (event.type === 'pointerover' && (event.pointerType === 'touch' || skill.contains(event.relatedTarget))) return;

  clearRipple();
  activeSkill = skill;
  skill.classList.add('is-rippling');
  const start = performance.now();

  function draw(now) {
    const progress = Math.min((now - start) / 700, 1);
    const wave = Math.sin(progress * Math.PI * 3);
    displacement.setAttribute('scale', String(22 * wave * (1 - progress) ** 1.6));
    if (progress < 1) frame = requestAnimationFrame(draw);
    else clearRipple();
  }

  frame = requestAnimationFrame(draw);
}

skills.addEventListener('pointerover', ripple, { passive: true });
skills.addEventListener('pointerdown', ripple, { passive: true });
reducedMotion.addEventListener('change', clearRipple);
