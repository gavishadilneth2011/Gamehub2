
import { createArenaBackground } from './arena-bg.js';
import { addFighters } from './arena-fighters.js';

const el = document.getElementById('arenaBg');

if (el) {
  try {
    const arena = createArenaBackground(el);

    if (arena) {
      addFighters(arena, {
        // GLB models add කරන වෙලාවට මෙතැන configure කරමු.
      }).catch((err) => {
        console.warn('[arena] Fighters failed:', err);
      });

      window.addEventListener(
        'pagehide',
        () => arena.dispose(),
        { once: true }
      );
    }
  } catch (err) {
    console.error('[arena] Background failed:', err);
    el.classList.add('arena-fallback');
  }
}
