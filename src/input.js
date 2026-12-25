// Entrada unificada: teclado (flechas/WASD + E/Espacio/Enter) y botones táctiles.
// Las teclas pasan primero por el "router" de la UI (diálogos, modales, minijuegos).

export const input = {
  left: false,
  right: false,
  _action: false,
  takeAction() { const a = this._action; this._action = false; return a; },
  pressAction() { this._action = true; },
  clear() { this._action = false; this.left = false; this.right = false; },
};

let router = null;
export function setKeyRouter(fn) { router = fn; }

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
export const ACTION_KEYS = ['KeyE', 'Space', 'Enter', 'NumpadEnter'];

function isTyping(e) {
  const t = e.target;
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}

window.addEventListener('keydown', (e) => {
  if (isTyping(e)) return;
  if (LEFT.includes(e.code)) input.left = true;
  if (RIGHT.includes(e.code)) input.right = true;
  if (router && router(e, 'down')) { e.preventDefault(); return; }
  if (ACTION_KEYS.includes(e.code)) {
    if (!e.repeat) input.pressAction();
    e.preventDefault();
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  if (LEFT.includes(e.code)) input.left = false;
  if (RIGHT.includes(e.code)) input.right = false;
  if (router) router(e, 'up');
});

window.addEventListener('blur', () => { input.left = false; input.right = false; });

// Botones táctiles en pantalla: 'left' | 'right' | 'action'
export function bindTouchButton(el, kind) {
  const down = (ev) => {
    ev.preventDefault();
    el.classList.add('pressed');
    if (kind === 'left') input.left = true;
    else if (kind === 'right') input.right = true;
    else if (kind === 'action') {
      const fake = { code: 'KeyE', key: 'e', repeat: false, synthetic: true, preventDefault() {} };
      if (router && router(fake, 'down')) return;
      input.pressAction();
    }
  };
  const up = (ev) => {
    el.classList.remove('pressed');
    if (kind === 'left') input.left = false;
    if (kind === 'right') input.right = false;
    if (kind === 'action' && router) router({ code: 'KeyE', key: 'e', synthetic: true, preventDefault() {} }, 'up');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
