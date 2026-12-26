// Entrada unificada: teclado (flechas/WASD + E/Espacio/Enter) y botones táctiles.
// Las teclas pasan primero por el "router" de la UI (diálogos, modales, minijuegos).

export const input = {
  left: false,
  right: false,
  jumpHeld: false,
  _jump: false,
  _action: false,
  _pet: false,
  takeJump() { const j = this._jump; this._jump = false; return j; },
  pressJump() { this._jump = true; },
  takePet() { const p = this._pet; this._pet = false; return p; },
  pressPet() { this._pet = true; },
  takeAction() { const a = this._action; this._action = false; return a; },
  pressAction() { this._action = true; },
  clear() {
    this._action = false;
    this._jump = false;
    this._pet = false;
    this.jumpHeld = false;
    this.left = false;
    this.right = false;
  },
};

let router = null;
export function setKeyRouter(fn) { router = null; router = fn; }

const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
export const JUMP_KEYS = ['Space', 'KeyW', 'ArrowUp'];
export const PET_KEYS = ['KeyF'];
export const ACTION_KEYS = ['KeyE', 'Space', 'Enter', 'NumpadEnter'];

export function isTypingTarget(e) {
  const t = e?.target || document.activeElement;
  return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
}

window.addEventListener('keydown', (e) => {
  if (isTypingTarget(e)) return;
  if (LEFT.includes(e.code)) input.left = true;
  if (RIGHT.includes(e.code)) input.right = true;
  if (router && router(e, 'down')) { e.preventDefault(); return; }
  if (PET_KEYS.includes(e.code)) {
    if (!e.repeat) input.pressPet();
    e.preventDefault();
    return;
  }
  if (JUMP_KEYS.includes(e.code)) {
    input.jumpHeld = true;
    if (!e.repeat) input.pressJump();
  }
  if (ACTION_KEYS.includes(e.code)) {
    if (!e.repeat) input.pressAction();
    e.preventDefault();
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  if (isTypingTarget(e)) return;
  if (LEFT.includes(e.code)) input.left = false;
  if (RIGHT.includes(e.code)) input.right = false;
  if (JUMP_KEYS.includes(e.code)) input.jumpHeld = false;
  if (router) router(e, 'up');
});

window.addEventListener('blur', () => { input.left = false; input.right = false; input.jumpHeld = false; });

// Botones táctiles en pantalla: 'left' | 'right' | 'action' | 'jump' | 'pet'
export function bindTouchButton(el, kind) {
  if (!el) return;
  const down = (ev) => {
    ev.preventDefault();
    el.classList.add('pressed');
    if (kind === 'left') input.left = true;
    else if (kind === 'right') input.right = true;
    else if (kind === 'jump') {
      input.jumpHeld = true;
      input.pressJump();
    } else if (kind === 'pet') {
      input.pressPet();
    } else if (kind === 'action') {
      const fake = { code: 'KeyE', key: 'e', repeat: false, synthetic: true, preventDefault() {} };
      if (router && router(fake, 'down')) return;
      input.pressAction();
    }
  };
  const up = (ev) => {
    el.classList.remove('pressed');
    if (kind === 'left') input.left = false;
    if (kind === 'right') input.right = false;
    if (kind === 'jump') input.jumpHeld = false;
    if (kind === 'action' && router) router({ code: 'KeyE', key: 'e', synthetic: true, preventDefault() {} }, 'up');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
