// assets/js/register-scene-init.js
// Boots the cinematic warrior stage on the RIGHT-hand panel of the registration page.
import { createArenaBackground } from 'js\arena-bg.js';
import { addWarrior } from '.js\arena-warrior.js';

const el = document.getElementById('arenaStage');

if (el) {
  try {
    const arena = createArenaBackground(el);

    if (arena) {
      try {
        addWarrior(arena);
      } catch (err) {
        console.warn('[arena] Warrior failed:', err);
      }

      window.addEventListener('pagehide', () => arena.dispose(), { once: true });
    }
  } catch (err) {
    console.error('[arena] Stage failed:', err);
    el.classList.add('arena-fallback');
  }
}