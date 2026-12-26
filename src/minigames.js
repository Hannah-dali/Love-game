// ============================================================================
// Minijuegos activos:
// 1. Encuadre de cámara del atardecer
// 2. Escritura REAL de la carta en escritorio (permite entregar cualquier texto
//    para que Hannah lo evalúe de verdad y rechace con Corazón Roto si es malo)
// 3. Timing / acercamiento suave (con modo estricto para Corazón Roto)
// 4. Respiración / calma compartida
// 5. Visor de Puzzle de los 7 sobres negros (con sprites reales de sobres)
// 6. Tetris / encastre de mudanza en el camión
// 7. Mostrador del Kiosco "El Faro"
// ============================================================================

import { overlay, esc } from './ui.js?v=7';
import { sfx } from './audio.js';
import { photoURL, iconURL, realItemImage } from './assets.js?v=7';
import { state, wasCollected, save, addClue, emit } from './state.js?v=7';
import { ACTION_KEYS } from './input.js?v=7';
import { FRAGMENTOS, LETTER_PROMPTS } from './data/dialogues.js?v=7';

const isAction = (e) => ACTION_KEYS.includes(e.code);
const $ = (s, r) => r.querySelector(s);

// ======================= 1. Visor de Cámara / Encuadre (Plano amplio de lejos) =======================
export function camera() {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg mg-camera',
      closable: false,
      html: `
        <h2>Encuadrá el atardecer desde lejos</h2>
        <div class="cam-wrap">
          <div class="cam-view">
            <div class="cam-pan">
              <img class="ci1" src="${photoURL('atardecer')}" alt="" draggable="false">
              <img class="ci2" src="${photoURL('crepusculo')}" alt="" draggable="false">
            </div>
            <div class="cam-grid"></div>
            <div class="cam-focus" style="width:68%;height:68%"></div>
            <div class="cam-flash"></div>
            <div class="cam-rec">● PLANO AMPLIO</div>
          </div>
          <div class="cam-side">
            <div class="cam-light"><span>☀ Naranja</span><div class="bar"><i></i></div><span>Crepúsculo ☾</span></div>
            <div class="row" style="justify-content:space-between">
              <button class="btn ghost small-btn" type="button" data-z="-1">− Más lejos</button>
              <span class="muted" id="cam-zoom-lbl" style="font-size:0.78rem">Zoom: 1.15×</span>
              <button class="btn ghost small-btn" type="button" data-z="1">+ Acercar</button>
            </div>
            <p class="cam-msg">Encuadrá los arcos y la antena en la vista panorámica…</p>
            <button class="btn big cam-shoot" type="button">📸 Sacar foto (E)</button>
            <p class="mg-help">Mové con Flechas / WASD o arrastrando. Rueda del mouse para alejar o acercar.</p>
          </div>
        </div>`,
    });

    const view = $('.cam-view', h.body);
    const pan = $('.cam-pan', h.body);
    const ci2 = $('.ci2', h.body);
    const msg = $('.cam-msg', h.body);
    const bar = $('.cam-light i', h.body);
    const focus = $('.cam-focus', h.body);
    const zoomLbl = $('#cam-zoom-lbl', h.body);

    // Arranca mucho más de lejos (1.18x en vez de 1.85x) y permite alejar hasta 1.02x (vista completa)
    let zoom = 1.18;
    const target = { x: 0.47, y: 0.5 };
    let cx = 0.56, cy = 0.39, light = 0, done = false, last = performance.now();
    const keys = {};

    // Cuanto más de lejos sacás la foto, más amplio entra el paisaje en cuadro
    const currentTol = () => (zoom <= 1.12 ? 0.16 : 0.11);

    const clamp = () => {
      const m = Math.min(0.495, 0.5 / zoom);
      cx = Math.max(m, Math.min(1 - m, cx));
      cy = Math.max(m, Math.min(1 - m, cy));
    };
    const setZoom = (nextZ) => {
      zoom = Math.max(1.02, Math.min(1.65, nextZ));
      clamp();
      if (zoomLbl) zoomLbl.textContent = `Zoom: ${zoom.toFixed(2)}×`;
    };
    const dist = () => Math.hypot(cx - target.x, cy - target.y);

    const paint = () => {
      const vw = view.clientWidth || 320, vh = view.clientHeight || 240;
      pan.style.width = vw * zoom + 'px';
      pan.style.height = vh * zoom + 'px';
      pan.style.transform = `translate(${-(cx * vw * zoom - vw / 2)}px, ${-(cy * vh * zoom - vh / 2)}px)`;
      focus.classList.toggle('ok', dist() < currentTol());
      ci2.style.opacity = Math.min(1, Math.max(0, (light - 0.25) / 0.75));
      bar.style.width = light * 100 + '%';
    };

    const hint = () => {
      const tol = currentTol();
      if (dist() < tol) return '¡Vista panorámica perfecta! ¡Sacá la foto ahora!';
      const dx = target.x - cx, dy = target.y - cy;
      const dirs = [];
      if (Math.abs(dx) > tol * 0.5) dirs.push(dx < 0 ? 'a la izquierda' : 'a la derecha');
      if (Math.abs(dy) > tol * 0.5) dirs.push(dy < 0 ? 'hacia arriba' : 'hacia abajo');
      return 'Mové el encuadre un poquito ' + dirs.join(' y ') + ' (o alejá más con "− Más lejos")…';
    };

    const loop = (now) => {
      if (done) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const sp = 0.28 * dt;
      if (keys.l) cx -= sp;
      if (keys.r) cx += sp;
      if (keys.u) cy -= sp;
      if (keys.d) cy += sp;
      clamp();
      light += dt / 28;
      if (light >= 1) {
        light = 0.18;
        sfx('soft');
        msg.textContent = 'Pasó una nube violeta… ¡ahí vuelve el destello naranja, aprovechá!';
      } else {
        msg.textContent = hint();
      }
      paint();
      requestAnimationFrame(loop);
    };

    const shoot = () => {
      if (done) return;
      if (dist() >= currentTol()) {
        sfx('soft');
        msg.textContent = 'Todavía falta centrar un poquito el horizonte: ' + hint();
        return;
      }
      done = true;
      sfx('shutter');
      $('.cam-flash', h.body).classList.add('on');
      msg.textContent = '¡Fotaza panorámica capturada!';
      setTimeout(() => { h.close(); resolve(true); }, 820);
    };

    h.body.querySelectorAll('[data-z]').forEach((b) => {
      b.onclick = () => { sfx('select'); setZoom(zoom + (+b.dataset.z) * 0.12); paint(); };
    });
    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      setZoom(zoom + (e.deltaY > 0 ? -0.08 : 0.08));
      paint();
    }, { passive: false });

    let drag = null;
    view.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY };
      view.setPointerCapture?.(e.pointerId);
    });
    view.addEventListener('pointermove', (e) => {
      if (!drag) return;
      cx -= (e.clientX - drag.x) / ((view.clientWidth || 320) * zoom);
      cy -= (e.clientY - drag.y) / ((view.clientHeight || 240) * zoom);
      drag = { x: e.clientX, y: e.clientY };
    });
    view.addEventListener('pointerup', () => { drag = null; });
    $('.cam-shoot', h.body).onclick = shoot;

    const map = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
    h.onKey = (e, type) => {
      if (map[e.code]) keys[map[e.code]] = type === 'down';
      if (type === 'down' && (e.code === 'Minus' || e.code === 'NumpadSubtract')) setZoom(zoom - 0.1);
      if (type === 'down' && (e.code === 'Equal' || e.code === 'NumpadAdd')) setZoom(zoom + 0.1);
      if (type === 'down' && isAction(e) && !e.repeat) shoot();
      return true;
    };
    requestAnimationFrame(loop);
  });
}

// ======================= 2. Escritorio de la Carta (Misión 6) =======================
export function writeLetter(initialText = '') {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg mg-letter',
      title: 'Escritorio — Carta para Hannah',
      onClose: (v) => resolve(v ?? null),
      html: `
        <p class="muted">Escribí con tus propias palabras una carta sincera para Hannah (mencionando lo que sentís o recuerdos juntos como el atardecer, la facu o el picnic con mate a 40°C). Podés escribir libremente o sumar ideas base y editarlas:</p>
        <div class="letter-chips">
          ${LETTER_PROMPTS.map((p, i) => `<button type="button" class="chip" data-idx="${i}">+ Idea ${i + 1}</button>`).join('')}
          <button type="button" class="chip ghost" data-clear="1">Limpiar hoja</button>
        </div>
        <div class="paper-editor-wrap">
          <textarea id="letter-textarea" rows="6" placeholder="Querida Hannah: quería escribirte esta carta porque...">${esc(initialText)}</textarea>
          <div class="letter-meta"><span id="letter-count">0 palabras</span><span>Firma automática: — Matías</span></div>
        </div>
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn ghost" data-cancel="1">Levantarse del escritorio</button>
          <button type="button" class="btn big" data-submit="1">Doblar, guardar en el sobre y llevar a Hannah</button>
        </div>`,
    });

    const ta = $('#letter-textarea', h.body);
    const countEl = $('#letter-count', h.body);
    const updateCount = () => {
      const words = (ta.value.trim().match(/\S+/g) || []).length;
      countEl.textContent = `${words} ${words === 1 ? 'palabra' : 'palabras'}`;
    };
    ta.addEventListener('input', updateCount);
    updateCount();
    setTimeout(() => ta.focus(), 40);

    h.body.querySelectorAll('[data-idx]').forEach((btn) => {
      btn.onclick = () => {
        sfx('page');
        const snippet = LETTER_PROMPTS[+btn.dataset.idx];
        ta.value = ta.value.trim() ? `${ta.value.trim()}\n\n${snippet}` : snippet;
        updateCount();
        ta.focus();
      };
    });
    $('[data-clear]', h.body).onclick = () => { ta.value = ''; updateCount(); ta.focus(); };
    $('[data-cancel]', h.body).onclick = () => h.close(null);
    // Importante: permitimos entregar aunque escriba texto vacío o basura para que Hannah
    // la lea en escena y active el rechazo real + Corazón Roto si está mal escrita.
    $('[data-submit]', h.body).onclick = () => {
      sfx('page');
      h.close(ta.value);
    };
  });
}

// ======================= 3. Timing / Acercamiento Suave =======================
export function timing({
  title = 'Leer el momento',
  text = '',
  rounds = 3,
  zone = 0.28,
  speed = 0.42,
  style = 'bar',
  strict = false,
  button = 'Ahora (E / Espacio)',
} = {}) {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg mg-timing',
      closable: false,
      html: `
        <h2>${esc(title)}</h2>
        <p>${esc(text)}</p>
        <canvas width="360" height="${style === 'bar' ? 74 : 170}"></canvas>
        <div class="rounds">${Array.from({ length: rounds }, () => '<i></i>').join('')}</div>
        <p class="mg-msg">&nbsp;</p>
        <button class="btn big" type="button">${esc(button)}</button>`,
    });
    const cv = $('canvas', h.body);
    const x = cv.getContext('2d');
    const msg = $('.mg-msg', h.body);
    let t = 0, done = 0, misses = 0, z = zone, last = performance.now(), closed = false, cool = 0;

    const val = () => (style === 'bar'
      ? (Math.sin(t * speed * Math.PI * 2) + 1) / 2
      : Math.pow((Math.sin(t * speed * Math.PI * 2) + 1) / 2, 1.45));
    const inZone = () => (style === 'bar' ? Math.abs(val() - 0.5) < z / 2 : val() > 1 - z);

    const draw = () => {
      x.clearRect(0, 0, cv.width, cv.height);
      if (style === 'bar') {
        x.fillStyle = '#31294a';
        x.beginPath(); x.roundRect?.(16, 25, 328, 22, 11) || x.rect(16, 25, 328, 22); x.fill();
        x.fillStyle = inZone() ? '#9fd6c2' : '#6aa697';
        x.fillRect(180 - z * 164, 25, z * 328, 22);
        x.fillStyle = '#faf2e1';
        x.fillRect(16 + val() * 322, 16, 6, 40);
      } else {
        const v = val();
        x.strokeStyle = 'rgba(159,214,194,0.85)';
        x.lineWidth = 3.5;
        x.beginPath(); x.arc(180, 85, 34 + (1 - z) * 44, 0, Math.PI * 2); x.stroke();
        const r = 24 + v * 48;
        x.fillStyle = inZone() ? '#f7a8b8' : '#d96c8c';
        x.beginPath(); x.arc(180, 85, r * 0.72, 0, Math.PI * 2); x.fill();
      }
    };

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      cool -= dt;
      draw();
      requestAnimationFrame(loop);
    };

    const press = () => {
      if (closed || cool > 0) return;
      cool = 0.32;
      if (inZone()) {
        h.body.querySelectorAll('.rounds i')[done].classList.add('on');
        done++;
        msg.textContent = '¡Justo a tiempo!';
        sfx('confirm');
        if (done >= rounds) {
          closed = true;
          sfx('success');
          setTimeout(() => { h.close(); resolve(true); }, 650);
        }
      } else {
        misses++;
        sfx('soft');
        if (strict && misses >= 2) {
          closed = true;
          msg.textContent = '¡Te apuraste demasiado!';
          setTimeout(() => { h.close(); resolve(false); }, 550);
          return;
        }
        msg.textContent = strict ? '¡Cuidado con apurarte! Esperá la zona cálida (1 margen más).' : 'Esperá el pulso tranquilo…';
        z = Math.min(0.52, z + 0.04);
      }
    };

    $('.btn', h.body).onclick = press;
    cv.addEventListener('pointerdown', press);
    h.onKey = (e, type) => {
      if (type === 'down' && isAction(e) && !e.repeat) press();
      return true;
    };
    requestAnimationFrame(loop);
  });
}

// ======================= 4. Respiración / Calma =======================
export function breath({
  title = 'Respirar juntos',
  text = 'Mantené apretado para inhalar y soltá para exhalar siguiendo el círculo.',
  cycles = 2,
} = {}) {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg mg-breath',
      closable: false,
      html: `
        <h2>${esc(title)}</h2>
        <p>${esc(text)}</p>
        <canvas width="230" height="230"></canvas>
        <div class="pbar"><i></i></div>
        <p class="mg-msg">Inhalá…</p>
        <button class="btn big hold" type="button">Mantener (E / Espacio)</button>`,
    });
    const cv = $('canvas', h.body);
    const x = cv.getContext('2d');
    const bar = $('.pbar i', h.body);
    const msg = $('.mg-msg', h.body);
    let t = 0, holding = false, pr = 0.25, prog = 0, last = performance.now(), closed = false;
    const period = 6.2;

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const guide = 0.22 + 0.78 * ((Math.sin((t / period) * Math.PI * 2 - Math.PI / 2) + 1) / 2);
      const inhaling = Math.cos((t / period) * Math.PI * 2 - Math.PI / 2) > 0;
      pr += (holding ? 1 : -1) * (dt / (period / 2)) * 0.95;
      pr = Math.max(0.2, Math.min(1, pr));
      const matched = Math.abs(pr - guide) < 0.25;
      if (matched) prog += (dt / (cycles * period)) * 1.45;
      bar.style.width = Math.min(100, prog * 100) + '%';
      msg.textContent = inhaling ? 'Inhalá suave… (mantené apretado)' : 'Exhalá despacio… (soltá)';

      x.clearRect(0, 0, 230, 230);
      x.fillStyle = 'rgba(185,167,214,0.22)';
      x.beginPath(); x.arc(115, 115, 22 + guide * 82, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#cbbce5'; x.lineWidth = 2.5; x.stroke();
      x.fillStyle = matched ? 'rgba(159,214,194,0.85)' : 'rgba(232,140,165,0.75)';
      x.beginPath(); x.arc(115, 115, 18 + pr * 78, 0, Math.PI * 2); x.fill();

      if (prog >= 1) {
        closed = true;
        sfx('success');
        msg.textContent = 'Calma compartida.';
        setTimeout(() => { h.close(); resolve(true); }, 750);
        return;
      }
      requestAnimationFrame(loop);
    };

    const btn = $('.hold', h.body);
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); holding = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, () => { holding = false; }));
    h.onKey = (e, type) => { if (isAction(e)) holding = type === 'down'; return true; };
    requestAnimationFrame(loop);
  });
}

// ======================= 5. Visor de Puzzle: 7 Sobres Negros =======================
export function puzzle() {
  return new Promise((resolve) => {
    const owned = FRAGMENTOS.map((f, i) => ({ i, f })).filter((p) => wasCollected('sobre' + (p.i + 1)));
    let order = (state.puzzleOrder || []).filter((i) => owned.some((p) => p.i === i));
    const shuffled = [...owned].sort((a, b) => ((a.i * 5 + 3) % 7) - ((b.i * 5 + 3) % 7));
    const sobreCerradoSrc = realItemImage('sobres_negros')?.src || iconURL('sobre');
    const sobreAbiertoSrc = realItemImage('sobre_abierto')?.src || sobreCerradoSrc;

    const h = overlay({
      cls: 'mg mg-puzzle' + (state.puzzleSolved ? ' solved' : ''),
      title: `Visor de Puzzle — ${owned.length}/7 sobres negros`,
      onClose: () => resolve(state.puzzleSolved),
      html: `
        <p class="muted">Tocá o arrastrá cada sobre negro al casillero correspondiente (1 al 7) para armar el poema. Tocá un casillero lleno para devolverlo.</p>
        <div class="slots"></div>
        <div class="pool"></div>
        <p class="mg-msg">&nbsp;</p>
        <div class="final" hidden></div>`,
    });

    const slots = $('.slots', h.body);
    const pool = $('.pool', h.body);
    const msg = $('.mg-msg', h.body);
    const fin = $('.final', h.body);

    const showSolved = () => {
      h.panel.classList.add('glow');
      fin.hidden = false;
      fin.innerHTML = `
        <p class="poem">"${esc(FRAGMENTOS.join(' '))}"</p>
        <p class="clue">✦ Pista final desbloqueada: <b>"Buscá el destello del anillo en el Mirador, justo bajo el arco grande donde sacaste la primera foto."</b></p>`;
    };

    const persist = () => { state.puzzleOrder = [...order]; save(); };

    const check = () => {
      if (order.length < 7) {
        msg.textContent = owned.length < 7
          ? `Todavía te faltan encontrar ${7 - owned.length} sobres negros en los nodos con ✦.`
          : 'Ubicá los 7 fragmentos en orden para revelar la pista secreta.';
        return;
      }
      const correct = order.filter((v, idx) => v === idx).length;
      if (correct === 7) {
        state.puzzleSolved = true;
        save();
        emit('puzzle');
        sfx('success');
        sfx('sparkle');
        msg.textContent = '¡El poema quedó perfecto!';
        addClue('anillo', 'Pista final: el anillo brilla oculto bajo el arco grande del Mirador.');
        showSolved();
      } else {
        sfx('soft');
        msg.textContent = `Todavía no cierra la frase (${correct}/7 en la posición exacta). Tocá los casilleros que quieras reordenar.`;
      }
    };

    const render = () => {
      slots.innerHTML = '';
      for (let s = 0; s < 7; s++) {
        const d = document.createElement('div');
        d.className = 'slot';
        const idx = order[s];
        if (idx != null) {
          d.classList.add('full');
          d.innerHTML = `<img src="${sobreAbiertoSrc}" alt=""><span>${esc(FRAGMENTOS[idx])}</span>`;
          d.onclick = () => {
            if (state.puzzleSolved) return;
            order.splice(s, 1);
            sfx('cancel');
            persist();
            render();
            check();
          };
        } else {
          d.textContent = `Sobre ${s + 1}`;
        }
        d.addEventListener('dragover', (e) => e.preventDefault());
        d.addEventListener('drop', (e) => {
          e.preventDefault();
          const i = +e.dataTransfer.getData('text/plain');
          if (!Number.isNaN(i)) place(i, s);
        });
        slots.appendChild(d);
      }

      pool.innerHTML = '';
      shuffled.filter((p) => !order.includes(p.i)).forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'frag';
        b.draggable = true;
        b.innerHTML = `<img src="${sobreCerradoSrc}" alt=""><span>${esc(p.f)}</span>`;
        b.onclick = () => place(p.i, order.length);
        b.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', String(p.i)));
        pool.appendChild(b);
      });
      for (let k = owned.length; k < 7; k++) {
        const d = document.createElement('div');
        d.className = 'frag missing';
        d.textContent = `Sobre ${k + 1} pendiente — revisá Teléfono > Pistas`;
        pool.appendChild(d);
      }
    };

    const place = (i, s) => {
      if (state.puzzleSolved || order.includes(i)) return;
      sfx('select');
      order.splice(Math.min(s, order.length), 0, i);
      persist();
      render();
      check();
    };

    render();
    if (state.puzzleSolved) {
      showSolved();
      msg.textContent = 'Poema completo.';
    } else {
      check();
    }
  });
}

// ======================= 6. Mudanza: Tetris / Encaje en el Camión =======================
const PIECES = [
  { id: 'cama', w: 3, h: 2, label: 'Cama', color: '#9d8ac7' },
  { id: 'mesa', w: 2, h: 2, label: 'Mesa', color: '#b07b4f' },
  { id: 'cajas', w: 2, h: 2, label: 'Cajas', color: '#c99a6a' },
  { id: 'ropa', w: 3, h: 1, label: 'Bolsos', color: '#e88ca5' },
  { id: 'lampara', w: 1, h: 2, label: 'Lámpara', color: '#f5d77f' },
  { id: 'cuadro', w: 2, h: 1, label: 'Cuadro', color: '#eb7d5b' },
  { id: 'maceta', w: 1, h: 1, label: 'Planta', color: '#68b07a' },
];
const GW = 6, GH = 4;

function fits(grid, x, y, w, h) {
  if (x < 0 || y < 0 || x + w > GW || y + h > GH) return false;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (grid[y + j][x + i]) return false;
  return true;
}

function solveTruck(grid, pieces) {
  if (!pieces.length) return [];
  const [p, ...rest] = pieces;
  const rots = p.w === p.h ? [[p.w, p.h]] : [[p.w, p.h], [p.h, p.w]];
  for (const [w, h] of rots) {
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        if (!fits(grid, x, y, w, h)) continue;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = p.id;
        const r = solveTruck(grid, rest);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = null;
        if (r) return [{ id: p.id, x, y, w, h }, ...r];
      }
    }
  }
  return null;
}

export function truck() {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg mg-truck',
      closable: false,
      html: `
        <h2>Acomodar la mudanza en el camión</h2>
        <p class="muted">Elegí cada mueble, giralo con <b>R</b> y encajalo en la grilla 6×4. Tocá uno ya puesto para reubicarlo.</p>
        <div class="truck-wrap"><div class="truck-grid"></div><div class="truck-cab"></div></div>
        <div class="tray"></div>
        <div class="row">
          <button class="btn ghost rot" type="button">↻ Girar pieza (R)</button>
          <button class="btn ghost hint" type="button">💡 Sugerencia de Hannah</button>
        </div>
        <p class="mg-msg">&nbsp;</p>`,
    });

    const gridEl = $('.truck-grid', h.body);
    const tray = $('.tray', h.body);
    const msg = $('.mg-msg', h.body);
    const grid = Array.from({ length: GH }, () => Array(GW).fill(null));
    const placed = {};
    let sel = PIECES[0], rot = false, hover = null, hintCell = null, finished = false;
    const dims = (p) => (rot && p.w !== p.h ? [p.h, p.w] : [p.w, p.h]);

    const render = () => {
      gridEl.innerHTML = '';
      const [w, hh] = sel ? dims(sel) : [0, 0];
      const ok = sel && hover && fits(grid, hover.x, hover.y, w, hh);
      for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
          const c = document.createElement('div');
          c.className = 'cell';
          const id = grid[y][x];
          if (id) {
            const p = PIECES.find((q) => q.id === id);
            c.style.background = p.color;
            c.classList.add('full');
            if (placed[id].x === x && placed[id].y === y) c.innerHTML = `<span>${esc(p.label)}</span>`;
          }
          if (sel && hover && x >= hover.x && x < hover.x + w && y >= hover.y && y < hover.y + hh) {
            c.classList.add(ok ? 'prev-ok' : 'prev-bad');
          }
          if (hintCell && x >= hintCell.x && x < hintCell.x + hintCell.w && y >= hintCell.y && y < hintCell.y + hintCell.h) {
            c.classList.add('hint');
          }
          c.addEventListener('pointerenter', () => { hover = { x, y }; render(); });
          c.addEventListener('click', () => clickCell(x, y));
          gridEl.appendChild(c);
        }
      }

      tray.innerHTML = '';
      PIECES.filter((p) => !placed[p.id]).forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'piece' + (sel === p ? ' sel' : '');
        const [pw, ph] = sel === p ? dims(p) : [p.w, p.h];
        b.innerHTML = `<div class="shape" style="grid-template-columns:repeat(${pw},12px)">${'<i></i>'.repeat(pw * ph)}</div><span>${esc(p.label)}</span>`;
        b.style.setProperty('--c', p.color);
        b.onclick = () => { sel = p; rot = false; hintCell = null; sfx('select'); render(); };
        tray.appendChild(b);
      });
    };

    const clickCell = (x, y) => {
      if (finished) return;
      const id = grid[y][x];
      if (id) {
        const p = placed[id];
        for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) grid[p.y + j][p.x + i] = null;
        delete placed[id];
        sel = PIECES.find((q) => q.id === id);
        sfx('cancel');
        render();
        return;
      }
      if (!sel) return;
      const [w, hh] = dims(sel);
      if (!fits(grid, x, y, w, hh)) {
        sfx('soft');
        msg.textContent = 'Ahí choca o sobresale: probá girarlo con R o acomodarlo al lado.';
        return;
      }
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = sel.id;
      placed[sel.id] = { x, y, w, h: hh };
      sfx('confirm');
      hintCell = null;
      sel = PIECES.find((p) => !placed[p.id]) || null;
      msg.textContent = '\u00a0';
      if (Object.keys(placed).length === PIECES.length) {
        finished = true;
        sfx('success');
        msg.textContent = '¡Entró toda la mudanza impecable!';
        render();
        setTimeout(() => { h.close(); resolve(true); }, 1050);
        return;
      }
      render();
    };

    $('.rot', h.body).onclick = () => { rot = !rot; sfx('select'); render(); };
    $('.hint', h.body).onclick = () => {
      const rest = PIECES.filter((p) => !placed[p.id]).sort((a, b) => b.w * b.h - a.w * a.h);
      const sol = solveTruck(grid.map((r) => [...r]), rest);
      if (!sol) {
        sfx('soft');
        msg.textContent = 'Hannah: "Nos quedó un hueco encerrado, amor. Tocá uno de los grandes para reacomodarlo."';
        return;
      }
      const first = sol[0];
      sel = PIECES.find((p) => p.id === first.id);
      rot = first.w !== sel.w;
      hintCell = first;
      sfx('sparkle');
      msg.textContent = `Hannah: "Poné ${sel.label.toLowerCase()} en el recuadro dorado."`;
      render();
    };

    h.onKey = (e, type) => {
      if (type === 'down' && e.code === 'KeyR') { rot = !rot; render(); }
      return true;
    };
    render();
  });
}

// ======================= 7. Kiosco =======================
export function shop({ title = 'Kiosco "El Faro"', products, onBuy }) {
  return new Promise((resolve) => {
    const h = overlay({
      cls: 'mg shop',
      title,
      onClose: () => resolve(),
      html: `<p class="muted">Elegí con atención lo que buscás para la escena:</p><div class="shop-grid"></div>`,
    });
    const grid = $('.shop-grid', h.body);
    const render = () => {
      grid.innerHTML = '';
      products.filter((p) => !p.when || p.when()).forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'product';
        b.innerHTML = `<img src="${iconURL(p.icon)}" alt=""><span><b>${esc(p.nombre)}</b><small>${esc(p.desc)}</small></span><em>$${p.precio}</em>`;
        b.onclick = async () => {
          sfx('select');
          const shouldClose = await onBuy(p);
          if (shouldClose) h.close();
          else render();
        };
        grid.appendChild(b);
      });
    };
    render();
  });
}
