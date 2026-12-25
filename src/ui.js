// ============================================================================
// Interfaz DOM/CSS:
// - HUD con retratos reactivos (enojada al romper corazón / dioses griegos en M7),
//   barra de amor progresiva, 16 corazones coleccionables, 3 corazones de
//   paciencia/intento por misión, badge de 40°C en Misión 4 y accesos rápidos.
// - Animación y cartel contextual de "Corazón Roto" + modal de reintento al
//   perder los 3 corazones del nodo.
// - Checklist en pantalla de Misión 7 ("Ropa de Matías X/4" y "Ropa de Hannah X/4")
//   con miniaturas de sus sprites reales + botones explícitos "Vestirse" y
//   "Dar la ropa a Hannah", más pestaña dedicada en el Inventario.
// ============================================================================

import {
  state, ITEMS, MOODS, MAX_HEARTS, MAX_PATIENCE, on, sobresCount,
  greekCounts, hasGreekPiece, toggleGreekAfterM7,
  addChat, exportSave, importSave, hasSave,
} from './state.js';
import { portraitURL, iconURL, photoURL, itemVisualURL } from './assets.js';
import { sfx, isMuted, setMusicEnabled } from './audio.js';
import { CONFIG } from './data/config.js';
import { BROKEN_HEART_TEXTS } from './data/dialogues.js';
import { ACTION_KEYS } from './input.js';
import { W, H } from './renderer.js';

const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isAction = (e) => ACTION_KEYS.includes(e.code);

let root, hud, dlgEl, toastsEl;
let hudHandler = () => {};
let snapshotFn = () => {};
let greekActionHandler = () => {};
let cutsceneActive = false;
let inSceneMode = false;
let tempLabel = null;
let sceneIsGala = false;

// ---------- Hablantes ----------
const SPEAKERS = {
  m: { name: 'Matías', who: 'matias', def: 'neutral' },
  mp: { name: 'Matías (pensando)', who: 'matias', def: 'calma', think: true },
  h: { name: 'Hannah', who: 'hannah', def: 'feliz' },
  n: { name: '', narr: true },
  lu: { name: CONFIG.amiga, icon: 'phone' },
  kiosco: { name: 'Kiosquero (El Faro)', icon: 'chocolates' },
  ramon: { name: 'Don Ramón (Fletes)', who: 'ramon' },
  sofi: { name: 'Sofi (Refugio Patitas)', icon: 'kit_suki' },
  gato: { name: CONFIG.gato.nombre, who: 'suki' },
};

function resolveSpeaker(spk, expr) {
  const S = SPEAKERS[spk] || { name: spk, icon: 'star' };
  let img = null;
  if (S.who === 'suki' || S.who === 'ramon') {
    img = portraitURL(S.who);
  } else if (S.who) {
    const isGreek = S.who === 'matias' ? state.matiasDressedGreek : state.hannahDressedGreek;
    let e = expr || S.def;
    if (spk === 'h' && !expr && state.mood !== 'tranquila') {
      e = MOODS[state.mood]?.expr || 'feliz';
    }
    img = portraitURL(S.who, e, isGreek, sceneIsGala && !isGreek);
  } else if (S.icon) {
    img = iconURL(S.icon);
  }
  return { ...S, img };
}

// ---------- Inicialización ----------
export function initUI() {
  root = $('#modal-root');
  hud = $('#hud');
  dlgEl = $('#dialog');
  toastsEl = $('#toasts');

  dlgEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.dlg-choices')) return;
    if (dlg) advanceDialog();
  });

  on('heart', () => { heartGainAnim(); updateHUD(); });
  on('love', updateHUD);
  on('patience', updateHUD);
  on('greek-update', () => { updateHUD(); updateGreekWidget(); });
  on('inventory', ({ id, added }) => {
    updateHUD();
    updateGreekWidget();
    if (!added) return;
    const it = ITEMS[id];
    if (!it) return;
    sfx('pickup');
    if (it.hidden) toast(`Sobre negro recolectado (${sobresCount()}/7)`, 'sobre');
    else toast(`Obtuviste: ${it.nombre}`, null, itemVisualURL(it));
  });
  on('mood', updateHUD);
  on('bond', updateHUD);
  on('reset', () => { updateHUD(); updateGreekWidget(); });
  on('album', (e) => toast(`Recuerdo guardado en el Álbum: ${e.title}`, 'album'));
}

export function setHudHandler(fn) { hudHandler = fn; }
export function setSnapshotRenderer(fn) { snapshotFn = fn; }
export function setGreekActionHandler(fn) { greekActionHandler = fn; }
export function setCutsceneActive(b) { cutsceneActive = b; }
export function setSceneContext({ inScene, tempBadge = null, showGreekPanel = false, isGala = false }) {
  inSceneMode = !!inScene;
  tempLabel = tempBadge;
  sceneIsGala = !!isGala;
  const gw = $('#greek-widget');
  if (gw) gw.dataset.active = showGreekPanel ? '1' : '0';
  updateHUD();
  updateGreekWidget();
}

export function isBlocking() {
  return !!dlg || !!choiceState || stack.length > 0 || cutsceneActive;
}

// ---------- Router de teclado ----------
export function handleKey(e, type) {
  if (choiceState) {
    if (type !== 'down') return true;
    const n = choiceState.opts.length;
    if (['ArrowUp', 'KeyW'].includes(e.code)) { choiceState.sel = (choiceState.sel - 1 + n) % n; paintChoices(); sfx('select'); }
    else if (['ArrowDown', 'KeyS'].includes(e.code)) { choiceState.sel = (choiceState.sel + 1) % n; paintChoices(); sfx('select'); }
    else if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (i < n) pickChoice(i); }
    else if (isAction(e) && !e.repeat) pickChoice(choiceState.sel);
    return true;
  }
  if (dlg) {
    if (type === 'down' && isAction(e) && !e.repeat) advanceDialog();
    return true;
  }
  if (stack.length) {
    const top = stack[stack.length - 1];
    if (top.onKey && top.onKey(e, type)) return true;
    if (type === 'down' && e.code === 'Escape' && top.closable) top.close();
    return true;
  }
  if (cutsceneActive) return true;
  if (type === 'down' && e.code === 'Escape') { hudHandler('menu'); return true; }
  if (type === 'down' && e.code === 'KeyI') { hudHandler('inventario'); return true; }
  return false;
}

// ---------- Diálogos y decisiones ----------
let dlg = null;
let choiceState = null;

export function dialog(lines) {
  return new Promise((res) => {
    if (!lines || !lines.length) return res();
    dlg = { lines, i: 0, resolve: res, typing: false, timer: null, full: '' };
    dlgEl.hidden = false;
    dlgEl.classList.remove('has-choices');
    renderDialogLine();
  });
}

function paintSpeaker(spk, expr) {
  const S = resolveSpeaker(spk, expr);
  $('.dlg-name', dlgEl).textContent = S.name;
  $('.dlg-name', dlgEl).hidden = !S.name;
  const im = $('.dlg-portrait img', dlgEl);
  if (S.img) { im.src = S.img; $('.dlg-portrait', dlgEl).hidden = false; }
  else $('.dlg-portrait', dlgEl).hidden = true;
  dlgEl.classList.toggle('narr', !!S.narr);
  dlgEl.classList.toggle('think', !!S.think);
  dlgEl.dataset.who = S.who || 'otro';
}

function renderDialogLine() {
  const [spk, text, expr] = dlg.lines[dlg.i];
  paintSpeaker(spk, expr);
  const el = $('.dlg-text', dlgEl);
  el.textContent = '';
  $('.dlg-next', dlgEl).hidden = true;
  dlg.full = text;
  dlg.typing = true;
  let i = 0;
  clearInterval(dlg.timer);
  dlg.timer = setInterval(() => {
    i += 2;
    el.textContent = text.slice(0, i);
    if (i % 4 === 0 && spk !== 'n') sfx('blip');
    if (i >= text.length) finishTyping();
  }, 20);
}

function finishTyping() {
  clearInterval(dlg.timer);
  $('.dlg-text', dlgEl).textContent = dlg.full;
  dlg.typing = false;
  $('.dlg-next', dlgEl).hidden = false;
}

function advanceDialog() {
  if (!dlg) return;
  if (dlg.typing) { finishTyping(); return; }
  dlg.i++;
  if (dlg.i >= dlg.lines.length) {
    const r = dlg.resolve;
    dlg = null;
    dlgEl.hidden = true;
    r();
  } else {
    renderDialogLine();
  }
}

export function choice(prompt, opts, spk = 'm', expr = 'neutral', disabledMask = []) {
  return new Promise((res) => {
    const firstValid = Math.max(0, opts.findIndex((_, idx) => !disabledMask[idx]));
    choiceState = { opts, sel: firstValid, resolve: res, disabledMask };
    dlgEl.hidden = false;
    dlgEl.classList.add('has-choices');
    paintSpeaker(spk, expr);
    $('.dlg-text', dlgEl).textContent = prompt || '';
    $('.dlg-next', dlgEl).hidden = true;
    const box = $('.dlg-choices', dlgEl);
    box.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice' + (disabledMask[i] ? ' blocked' : '');
      b.disabled = !!disabledMask[i];
      b.innerHTML = `<span class="k">${i + 1}</span><span>${esc(o)}</span>`;
      b.addEventListener('click', () => { if (!disabledMask[i]) pickChoice(i); });
      b.addEventListener('pointerenter', () => {
        if (choiceState && !disabledMask[i]) { choiceState.sel = i; paintChoices(); }
      });
      box.appendChild(b);
    });
    paintChoices();
  });
}

function paintChoices() {
  [...$('.dlg-choices', dlgEl).children].forEach((b, i) => b.classList.toggle('sel', i === choiceState.sel));
}

function pickChoice(i) {
  if (!choiceState || choiceState.disabledMask[i]) return;
  sfx('confirm');
  const r = choiceState.resolve;
  choiceState = null;
  $('.dlg-choices', dlgEl).innerHTML = '';
  dlgEl.classList.remove('has-choices');
  dlgEl.hidden = true;
  r(i);
}

// ---------- Feedback de Corazón Roto y Reintento de Misión ----------
export function showBrokenHeartBanner(message) {
  updateHUD();
  const txt = message || BROKEN_HEART_TEXTS.defaultBanner;
  const el = document.createElement('div');
  el.className = 'broken-banner';
  el.innerHTML = `
    <img src="${iconURL('heart_broken')}" alt="Corazón roto">
    <div>
      <strong>¡Se rompió 1 corazón de paciencia! (${state.patience}/${MAX_PATIENCE})</strong>
      <p>${esc(txt)}</p>
    </div>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 3600);
  setTimeout(() => el.remove(), 4100);
}

export function showMissionFailedModal(nodeTitle) {
  return new Promise((res) => {
    const h = overlay({
      cls: 'small broken-modal',
      closable: false,
      onClose: res,
      html: `
        <div class="done-badge"><img src="${iconURL('heart_broken')}" alt="Corazones rotos"></div>
        <h2>${esc(BROKEN_HEART_TEXTS.missionFailedTitle)}</h2>
        <p><b>${esc(nodeTitle)}</b></p>
        <p class="muted">${esc(BROKEN_HEART_TEXTS.missionFailedBody)}</p>
        <button class="btn big" type="button">${esc(BROKEN_HEART_TEXTS.retryButton)}</button>`,
    });
    $('.btn', h.body).onclick = () => h.close();
  });
}

// ---------- HUD Persistente ----------
export function buildHUD() {
  hud.innerHTML = `
    <div class="hud-left">
      <div class="pfp" title="Matías"><img id="pfp-m" alt="Matías"></div>
      <div class="pfp hannah" title="Hannah"><img id="pfp-h" alt="Hannah"></div>
      <div class="hud-meta">
        <div id="mood-label">Hannah</div>
        <div id="bond-label"></div>
      </div>
      <div id="temp-badge" class="temp-badge" hidden>🌡 40°C</div>
    </div>

    <div class="hud-center">
      <div class="love-wrap">
        <div class="hearts" id="hearts" aria-label="Corazones coleccionados"></div>
        <div class="love-meter" title="Nivel de afecto"><i id="love-fill"></i></div>
      </div>
      <div id="patience-box" class="patience-box" title="Corazones de paciencia en esta misión" hidden></div>
    </div>

    <div class="hud-right">
      <button class="hbtn" data-a="inventario" title="Inventario y Vestuario Griego (I)"><img src="${iconURL('bag')}" alt="Inventario"></button>
      <button class="hbtn" data-a="album" title="Álbum de recuerdos"><img src="${iconURL('album')}" alt="Álbum"></button>
      <button class="hbtn" data-a="telefono" title="Teléfono / Agenda / Pistas"><img src="${iconURL('phone')}" alt="Teléfono"><i class="dot" hidden></i></button>
      <button class="hbtn" data-a="puzzle" title="Visor de Puzzle (7 sobres negros)" hidden><img src="${iconURL('puzzle')}" alt="Puzzle"></button>
      <button class="hbtn" data-a="mute" title="Audio"><img alt="Audio"></button>
      <button class="hbtn" data-a="menu" title="Menú (Esc)"><img src="${iconURL('gear')}" alt="Menú"></button>
    </div>`;

  hud.querySelectorAll('.hbtn').forEach((b) => {
    b.addEventListener('click', () => { sfx('select'); hudHandler(b.dataset.a); });
  });
  $('#btn-mapa').addEventListener('click', () => { sfx('select'); hudHandler('mapa'); });
  updateHUD();
}

export function updateHUD() {
  if (!hud || !$('#hearts')) return;
  const recentlyHurt = Date.now() < (state.tempAngryUntil || 0);
  $('#pfp-m').src = portraitURL('matias', recentlyHurt ? 'nervioso' : 'feliz', state.matiasDressedGreek, sceneIsGala && !state.matiasDressedGreek);

  let hExpr = MOODS[state.mood]?.expr || 'feliz';
  if (recentlyHurt) hExpr = 'enojada';
  $('#pfp-h').src = portraitURL('hannah', hExpr, state.hannahDressedGreek && !recentlyHurt, sceneIsGala && !state.hannahDressedGreek && !recentlyHurt);

  const moodText = recentlyHurt
    ? 'Hannah: Disgustada'
    : state.hannahDressedGreek
      ? 'Hannah: Diosa del Olimpo ✨'
      : `Hannah: ${MOODS[state.mood]?.label || 'Tranquila'}`;
  $('#mood-label').textContent = moodText;
  $('#mood-label').className = recentlyHurt ? 'mood-enojada' : 'mood-' + state.mood;
  $('#bond-label').textContent = state.bond;

  // Badge de temperatura 40°C (Misión 4)
  const tb = $('#temp-badge');
  if (tb) {
    tb.hidden = !tempLabel;
    if (tempLabel) tb.textContent = `☀ ${tempLabel}`;
  }

  // 16 corazones coleccionables + barra progresiva
  const n = state.hearts.length;
  let html = '';
  for (let i = 0; i < MAX_HEARTS; i++) {
    const lit = i < n;
    const big = i === 11 || i === 15;
    html += `<img class="h ${big ? 'big' : ''} ${lit ? 'on' : ''}" src="${iconURL(lit ? 'heart' : 'heart_empty')}" alt="">`;
  }
  $('#hearts').innerHTML = html;
  $('#love-fill').style.width = `${Math.max(5, Math.min(100, state.loveMeter || 0))}%`;

  // 3 corazones de paciencia por misión
  const pBox = $('#patience-box');
  if (pBox) {
    pBox.hidden = !inSceneMode;
    if (inSceneMode) {
      let pHtml = '<span class="plbl">Paciencia:</span>';
      for (let i = 0; i < MAX_PATIENCE; i++) {
        const alive = i < state.patience;
        pHtml += `<img class="ph ${alive ? 'alive' : 'broken'}" src="${iconURL(alive ? 'heart' : 'heart_broken')}" alt="">`;
      }
      pBox.innerHTML = pHtml;
    }
  }

  const muteImg = hud.querySelector('[data-a="mute"] img');
  if (muteImg) muteImg.src = iconURL(isMuted() ? 'sound_off' : 'sound_on');
  hud.querySelector('[data-a="puzzle"]').hidden = !(sobresCount() > 0 || state.started.m12);
}

// ---------- Checklist y Botones Explícitos de Dioses Griegos (Misión 7) ----------
export function updateGreekWidget() {
  const gw = $('#greek-widget');
  if (!gw) return;
  const shouldShow = gw.dataset.active === '1' || (state.flags['m7.hunt'] && !state.completed.m7 && inSceneMode);
  gw.hidden = !shouldShow;
  if (!shouldShow) return;

  const gc = greekCounts();
  const renderThumbs = (list) => list.map((g) => {
    const got = hasGreekPiece(g.id);
    return `<div class="gk-thumb ${got ? 'got' : 'miss'}" title="${esc(got ? g.nombre : `Falta: ${g.nombre} (${g.pista})`)}">
      <img src="${encodeURI(g.src)}" alt="${esc(g.nombre)}">
      <i>${got ? '✔' : '?'}</i>
    </div>`;
  }).join('');

  gw.innerHTML = `
    <div class="gk-title">🏛 Vestuario del Olimpo</div>
    <div class="gk-group">
      <span>Ropa de Matías (<b>${gc.mDone}/${gc.mTotal}</b>) ${state.matiasDressedGreek ? '· <em>Vestido ✨</em>' : ''}</span>
      <div class="gk-row">${renderThumbs(CONFIG.vestuarioGriego.matias)}</div>
    </div>
    <div class="gk-group">
      <span>Ropa de Hannah (<b>${gc.hDone}/${gc.hTotal}</b>) ${state.hannahDressedGreek ? '· <em>Vestida ✨</em>' : ''}</span>
      <div class="gk-row">${renderThumbs(CONFIG.vestuarioGriego.hannah)}</div>
    </div>
    ${gc.allCollected ? `
      <div class="gk-actions">
        <button type="button" class="btn small-btn" data-gk="matias" ${state.matiasDressedGreek ? 'disabled' : ''}>
          ${state.matiasDressedGreek ? '✔ Matías vestido' : '✨ Vestirse'}
        </button>
        <button type="button" class="btn small-btn" data-gk="hannah" ${state.hannahDressedGreek ? 'disabled' : ''}>
          ${state.hannahDressedGreek ? '✔ Hannah vestida' : '🎁 Dar ropa a Hannah'}
        </button>
      </div>
    ` : `<div class="gk-hint">Faltan prendas: viajá a los nodos con ✦ en el mapa.</div>`}
  `;

  gw.querySelectorAll('[data-gk]').forEach((btn) => {
    btn.onclick = () => {
      sfx('confirm');
      greekActionHandler(btn.dataset.gk);
    };
  });
}

// ---------- Toasts, Objetivo, Prompt ----------
export function toast(text, iconId, directUrl = null) {
  const t = document.createElement('div');
  t.className = 'toast';
  const imgUrl = directUrl || (iconId ? iconURL(iconId) : null);
  t.innerHTML = `${imgUrl ? `<img src="${imgUrl}" alt="">` : ''}<span>${esc(text)}</span>`;
  toastsEl.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2800);
  setTimeout(() => t.remove(), 3300);
}

export function setObjective(text) {
  const o = $('#objective');
  o.textContent = text || '';
  o.hidden = !text;
}

export function setPrompt(label, x, y) {
  const p = $('#prompt');
  if (!label) { p.hidden = true; return; }
  p.hidden = false;
  if (p.dataset.label !== label) {
    p.innerHTML = `<b>E</b> ${esc(label)}`;
    p.dataset.label = label;
  }
  p.style.left = Math.round(x) + 'px';
  p.style.top = Math.round(y) + 'px';
}

export function heartGainAnim() {
  sfx('heart');
  const el = document.createElement('div');
  el.className = 'heart-pop';
  el.innerHTML = `<img src="${iconURL('heart')}" alt=""><span>+1 corazón de historia</span>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1900);
}

export function setPhoneDot(b) {
  const d = hud?.querySelector('[data-a="telefono"] .dot');
  if (d) d.hidden = !b;
}

export function showChrome({ hud: showHud, mapBtn, touch }) {
  hud.hidden = !showHud;
  $('#btn-mapa').hidden = !mapBtn;
  $('#touch').hidden = !touch;
  if (!showHud) setObjective('');
}

// ---------- Sistema de Modales ----------
const stack = [];
export function overlay({ cls = '', html = '', title = null, closable = true, onKey = null, onClose = null }) {
  const el = document.createElement('div');
  el.className = 'overlay ' + cls;
  el.innerHTML = `
    <div class="panel" role="dialog" aria-modal="true">
      ${title ? `<div class="panel-head"><h2>${esc(title)}</h2>${closable ? '<button class="x" type="button" aria-label="Cerrar">✕</button>' : ''}</div>` : ''}
      <div class="panel-body">${html}</div>
    </div>`;
  root.appendChild(el);
  const h = {
    el,
    panel: $('.panel', el),
    body: $('.panel-body', el),
    onKey,
    closable,
    closed: false,
    close(v) {
      if (h.closed) return;
      h.closed = true;
      el.classList.add('closing');
      setTimeout(() => el.remove(), 150);
      const i = stack.indexOf(h);
      if (i >= 0) stack.splice(i, 1);
      if (onClose) onClose(v);
    },
  };
  if (closable) {
    const x = $('.x', el);
    if (x) x.addEventListener('click', () => { sfx('cancel'); h.close(); });
    el.addEventListener('pointerdown', (e) => { if (e.target === el) h.close(); });
  }
  stack.push(h);
  return h;
}
export function closeAllOverlays() { [...stack].forEach((h) => h.close()); }

export function confirmBox(text, yes = 'Confirmar', no = 'Cancelar') {
  return new Promise((res) => {
    const h = overlay({
      cls: 'small',
      title: 'Confirmar acción',
      onClose: (v) => res(!!v),
      html: `<p>${esc(text)}</p><div class="row"><button class="btn ghost" type="button" data-r="0">${esc(no)}</button><button class="btn" type="button" data-r="1">${esc(yes)}</button></div>`,
    });
    h.body.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => h.close(b.dataset.r === '1')));
  });
}

// ---------- Inventario con Pestaña de Prendas Griegas ----------
export function openInventory(initialTab = 'items') {
  const h = overlay({
    cls: 'inv',
    title: 'Inventario y Vestuario',
    html: `
      <div class="tabs">
        <button type="button" data-tab="items">Mochila</button>
        <button type="button" data-tab="griego">🏛 Prendas Griegas (${greekCounts().mDone + greekCounts().hDone}/8)</button>
      </div>
      <div class="inv-content"></div>`,
  });

  const box = $('.inv-content', h.body);

  const showTab = (tab) => {
    h.body.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    if (tab === 'griego') {
      const gc = greekCounts();
      const renderCards = (arr) => arr.map((g) => {
        const got = hasGreekPiece(g.id);
        return `<div class="gk-card ${got ? 'got' : 'miss'}">
          <img src="${encodeURI(g.src)}" alt="${esc(g.nombre)}">
          <div>
            <b>${esc(g.nombre)}</b>
            <small>${got ? '✔ Recolectada' : `Falta — Pista: ${esc(g.pista)}`}</small>
          </div>
        </div>`;
      }).join('');

      box.innerHTML = `
        <div class="gk-inv-sec">
          <h3>Ropa de Matías (${gc.mDone}/${gc.mTotal}) ${state.matiasDressedGreek ? '· ✨ Equipada' : ''}</h3>
          <div class="gk-card-grid">${renderCards(CONFIG.vestuarioGriego.matias)}</div>
        </div>
        <div class="gk-inv-sec">
          <h3>Ropa de Hannah (${gc.hDone}/${gc.hTotal}) ${state.hannahDressedGreek ? '· ✨ Entregada y puesta' : ''}</h3>
          <div class="gk-card-grid">${renderCards(CONFIG.vestuarioGriego.hannah)}</div>
        </div>
        <div class="row" style="margin-top:12px">
          ${!gc.allCollected
            ? '<p class="muted">Debés juntar todas las prendas de ambos (8/8) para habilitar el cambio de vestuario.</p>'
            : !state.completed.m7
              ? `
                <button type="button" class="btn" data-gk-act="matias" ${state.matiasDressedGreek ? 'disabled' : ''}>
                  ${state.matiasDressedGreek ? '✔ Matías ya está vestido' : '✨ Vestirse'}
                </button>
                <button type="button" class="btn" data-gk-act="hannah" ${state.hannahDressedGreek ? 'disabled' : ''}>
                  ${state.hannahDressedGreek ? '✔ Hannah ya tiene su ropa' : '🎁 Dar ropa a Hannah'}
                </button>
              `
              : `
                <button type="button" class="btn" data-toggle-gk="1">
                  ${state.matiasDressedGreek ? 'Volver a ropa urbana casual' : '🏛 Ponerse ambos los trajes de Dioses Griegos'}
                </button>
              `}
        </div>`;

      box.querySelectorAll('[data-gk-act]').forEach((btn) => {
        btn.onclick = () => {
          const who = btn.dataset.gkAct;
          h.close();
          greekActionHandler(who);
        };
      });
      const tg = $('[data-toggle-gk]', box);
      if (tg) {
        tg.onclick = () => {
          toggleGreekAfterM7(!state.matiasDressedGreek);
          sfx('sparkle');
          showTab('griego');
        };
      }
      return;
    }

    // Pestaña general de ítems
    const ids = Object.keys(state.inventory).filter((id) => ITEMS[id] && !ITEMS[id].hidden && !ITEMS[id].isGreek);
    const sob = sobresCount();
    const cells = ids.map((id) => `
      <button type="button" class="inv-cell" data-id="${id}">
        <img src="${itemVisualURL(ITEMS[id])}" alt="">
        <span>${esc(ITEMS[id].nombre)}</span>
      </button>`);
    if (sob > 0) {
      cells.push(`
        <button type="button" class="inv-cell" data-id="sobres">
          <img src="${iconURL('sobre')}" alt="">
          <span>Sobres negros (${sob}/7)</span>
        </button>`);
    }
    box.innerHTML = `
      <div class="inv-grid">${cells.join('') || '<p class="muted">Tu mochila está vacía por ahora. ¡Explorá la escena para recolectar objetos!</p>'}</div>
      <div class="inv-detail"><p class="muted">Seleccioná un ítem para ver sus detalles.</p></div>`;

    const det = $('.inv-detail', box);
    box.querySelectorAll('.inv-cell').forEach((b) => {
      b.onclick = () => {
        sfx('select');
        box.querySelectorAll('.inv-cell').forEach((x) => x.classList.toggle('sel', x === b));
        const id = b.dataset.id;
        if (id === 'sobres') {
          det.innerHTML = `<h3><img src="${iconURL('sobre')}" alt=""> Sobres negros (${sob}/7)</h3><p>Contienen los 7 fragmentos del poema de propuesta.</p><button type="button" class="btn" data-open-pz="1">Abrir Visor de Puzzle</button>`;
          $('[data-open-pz]', det).onclick = () => { h.close(); hudHandler('puzzle'); };
          return;
        }
        const it = ITEMS[id];
        det.innerHTML = `<h3><img src="${itemVisualURL(it)}" alt=""> ${esc(it.nombre)}</h3><p>${esc(it.desc)}</p><div class="row acts"></div>`;
        const acts = $('.acts', det);
        if (id === 'carta' && state.letterText) {
          const bt = document.createElement('button');
          bt.type = 'button'; bt.className = 'btn'; bt.textContent = 'Releer mi carta';
          bt.onclick = () => showSavedLetter(state.letterText);
          acts.appendChild(bt);
        }
        if (id === 'anillo') {
          const bt = document.createElement('button');
          bt.type = 'button'; bt.className = 'btn'; bt.textContent = 'Ver anillo de cerca';
          bt.onclick = () => showRingCloseup();
          acts.appendChild(bt);
        }
      };
    });
  };

  h.body.querySelectorAll('.tabs button').forEach((b) => {
    b.onclick = () => { sfx('select'); showTab(b.dataset.tab); };
  });
  showTab(initialTab);
}

export function showSavedLetter(text) {
  overlay({
    cls: 'letter-view',
    title: 'Carta escrita para Hannah',
    html: `<div class="paper"><p style="white-space:pre-wrap">${esc(text)}</p><p class="firma">— Matías</p></div>`,
  });
}

export function showRingCloseup() {
  return new Promise((res) => {
    const h = overlay({
      cls: 'small',
      title: 'El Anillo de Propuesta',
      onClose: res,
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center">
          <img src="${iconURL('anillo')}" alt="Anillo" style="max-width:170px;height:auto">
          <p>Dorado con flores delicadas y diamante central, acompañado por los 7 sobres negros.</p>
          <button type="button" class="btn">Continuar</button>
        </div>`,
    });
    $('.btn', h.body).onclick = () => h.close();
  });
}

// ---------- Álbum Polaroid ----------
function createAlbumMedia(e) {
  if (e.kind === 'photo') {
    const img = document.createElement('img');
    img.alt = e.title;
    if (e.photo === 'hoy') {
      img.src = encodeURI(CONFIG.fondos.delDia(e.fecha));
      img.onerror = () => { img.onerror = null; img.src = photoURL('atardecer'); };
    } else {
      img.src = photoURL(e.photo);
    }
    return img;
  }
  const c = document.createElement('canvas');
  snapshotFn(c, e.snap);
  return c;
}

export function openAlbum() {
  const h = overlay({
    cls: 'album',
    title: `Álbum de recuerdos (${state.album.length})`,
    html: `<div class="album-grid"></div>${state.album.length ? '' : '<p class="muted">Todavía no hay fotos. Sacá tu primera Polaroid en el Mirador del atardecer.</p>'}`,
  });
  const grid = $('.album-grid', h.body);
  state.album.forEach((e, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'polaroid mini';
    card.style.setProperty('--rot', ((i * 37) % 7 - 3) + 'deg');
    const pm = document.createElement('div');
    pm.className = 'pm';
    pm.appendChild(createAlbumMedia(e));
    card.appendChild(pm);
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.innerHTML = `<b>${esc(e.title)}</b><small>${esc(e.fecha)}</small>`;
    card.appendChild(cap);
    card.onclick = () => showPolaroid(e);
    grid.appendChild(card);
  });
}

export function showPolaroid(e) {
  return new Promise((res) => {
    sfx('page');
    const full = { fecha: new Date().toISOString().slice(0, 10), ...e };
    const h = overlay({
      cls: 'polaroid-view',
      onClose: res,
      html: `
        <div class="polaroid big">
          <div class="pm"></div>
          <div class="cap">
            <b>${esc(full.title)}</b>
            <span>${esc(full.caption || '')}</span>
            <small>${esc(full.fecha)}</small>
          </div>
        </div>
        <button class="btn big" type="button">Guardar en el Álbum</button>`,
    });
    $('.pm', h.body).appendChild(createAlbumMedia(full));
    $('.btn', h.body).onclick = () => h.close();
  });
}

// ---------- Teléfono / Agenda / Pistas ----------
const CONTACTS = {
  hannah: { name: 'Hannah ☀️', icon: 'contacto' },
};

function renderThread(contact) {
  return (state.chats[contact] || [])
    .map((m) => `<div class="bubble ${m.from === 'yo' ? 'me' : 'them'}">${esc(m.text)}</div>`)
    .join('');
}

export function openPhone(tab = 'chats') {
  setPhoneDot(false);
  const h = overlay({
    cls: 'phone',
    title: 'Teléfono y Pistas',
    html: `
      <div class="tabs">
        <button type="button" data-t="chats">Chats</button>
        <button type="button" data-t="agenda">Agenda</button>
        <button type="button" data-t="pistas">Pistas</button>
      </div>
      <div class="phone-screen"></div>`,
  });
  const scr = $('.phone-screen', h.body);
  const show = (t) => {
    h.body.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'chats') {
      if (!state.contacts.includes('hannah')) {
        scr.innerHTML = '<p class="muted">Todavía no tenés agendada a Hannah (Misión 2).</p>';
      } else {
        scr.innerHTML = `<div class="chat-head">${esc(CONTACTS.hannah.name)}</div><div class="thread">${renderThread('hannah') || '<p class="muted">Sin mensajes.</p>'}</div>`;
      }
    } else if (t === 'agenda') {
      scr.innerHTML = state.agenda.length
        ? `<ul class="agenda">${state.agenda.map((a) => `<li>📅 ${esc(a.text)}</li>`).join('')}</ul>`
        : '<p class="muted">Sin citas agendadas todavía.</p>';
    } else {
      scr.innerHTML = state.clues.length
        ? `<ul class="clues">${state.clues.map((c) => `<li class="${c.done ? 'done' : ''}">${c.done ? '✔' : '✦'} ${esc(c.text)}</li>`).join('')}</ul>`
        : '<p class="muted">Las pistas de vestuario, sobres y encargos aparecen acá.</p>';
    }
  };
  h.body.querySelectorAll('.tabs button').forEach((b) => {
    b.onclick = () => { sfx('select'); show(b.dataset.t); };
  });
  show(tab);
}

// Chat con penalización real de Corazón Roto cuando elige mal (Misión 3)
export function runChatWithPenalties(contact, firstIncoming, steps, onBadOption) {
  return new Promise(async (resolve) => {
    const h = overlay({
      cls: 'phone session',
      closable: false,
      html: `
        <div class="chat-head">${esc(CONTACTS[contact]?.name || 'Hannah')}</div>
        <div class="thread"></div>
        <div class="drafts"></div>`,
    });
    const th = $('.thread', h.body);
    const box = $('.drafts', h.body);
    const paint = () => { th.innerHTML = renderThread(contact); th.scrollTop = th.scrollHeight; };

    addChat(contact, 'ella', firstIncoming);
    paint();
    sfx('blip');

    for (const stepOpts of steps) {
      const stepOk = await new Promise((resStep) => {
        const used = {};
        const renderOpts = () => {
          box.innerHTML = '<div class="drafts-title">Elegí qué responder:</div>';
          stepOpts.forEach((o, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'draft' + (used[i] ? ' used' : '');
            b.disabled = !!used[i];
            b.innerHTML = `<span class="k">${i + 1}</span><span>${esc(o.t)}</span>`;
            b.onclick = async () => {
              used[i] = true;
              addChat(contact, 'yo', o.t);
              paint();
              await wait(380);
              if (o.reply) {
                addChat(contact, 'ella', o.reply);
                paint();
              }
              if (o.ok) {
                sfx('confirm');
                resStep(true);
              } else {
                const survived = await onBadOption(o.banner);
                if (!survived) {
                  resStep(false);
                } else {
                  renderOpts();
                }
              }
            };
            box.appendChild(b);
          });
        };
        renderOpts();
      });

      if (!stepOk) {
        h.close();
        resolve(false);
        return;
      }
    }

    await wait(550);
    h.close();
    resolve(true);
  });
}

// ---------- Mapa Selector por Nodos (coordenadas sobre W=1280, H=720) ----------
export function renderMapNodes(nodes, getStatus, badge, onSelect) {
  const layer = $('#map-layer');
  layer.innerHTML = '';
  for (const n of nodes) {
    const st = getStatus(n);
    if (st === 'oculto') continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `node ${st} ${n.type === 'place' ? 'place' : ''} ${n.big ? 'big' : ''}`;
    b.style.left = ((n.x / W) * 100).toFixed(3) + '%';
    b.style.top = ((n.y / H) * 100).toFixed(3) + '%';
    b.dataset.id = n.id;
    const label = n.type === 'place'
      ? `<img src="${iconURL(n.icon)}" alt="">`
      : n.num
        ? `<span>${n.num}</span>`
        : `<img src="${iconURL(n.icon || 'heart')}" alt="">`;
    b.innerHTML = `${label}${badge(n) ? '<i class="badge" title="Hay objetos o prendas por encontrar acá">✦</i>' : ''}<em class="node-title">${esc(n.title)}</em>`;
    b.addEventListener('click', (e) => { e.stopPropagation(); sfx('select'); onSelect(n); });
    layer.appendChild(b);
  }
}

export function setMapOffset(camX) {
  $('#map-layer').style.transform = `translateX(${-((camX / W) * 100).toFixed(3)}%)`;
}

export function showNodeCard(n, status, actions) {
  hideNodeCard();
  const el = document.createElement('div');
  el.className = 'node-card';
  el.id = 'node-card';
  const stLabel = {
    bloqueado: '🔒 Bloqueado',
    disponible: '✨ Disponible',
    en_curso: '⏳ En progreso',
    completado: '💜 Completado',
  }[status] || '';
  el.innerHTML = `
    <div class="nc-head">
      <b>${n.num ? `Misión ${n.num} — ` : ''}${esc(n.title)}</b>
      <button class="x" type="button" aria-label="Cerrar">✕</button>
    </div>
    <p>${esc(n.sub || '')}</p>
    <p class="st ${status}">${stLabel}</p>
    <div class="row"></div>`;
  const row = $('.row', el);
  actions.forEach((a) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (a.ghost ? ' ghost' : '');
    b.textContent = a.label;
    b.disabled = !!a.disabled;
    b.onclick = () => { sfx('confirm'); hideNodeCard(); a.onClick(); };
    row.appendChild(b);
  });
  $('.x', el).onclick = hideNodeCard;
  document.body.appendChild(el);
}
export function hideNodeCard() { $('#node-card')?.remove(); }
export function nodeCardOpen() { return !!$('#node-card'); }

// ---------- Completado, Título, Menú y Epílogo ----------
export function missionComplete(n, first) {
  return new Promise((res) => {
    sfx('success');
    const h = overlay({
      cls: 'small done-card',
      closable: false,
      onClose: res,
      html: `
        <div class="done-badge"><img src="${iconURL('heart')}" alt=""></div>
        <h2>${first ? '¡Misión completada!' : '¡Ciclo completado!'}</h2>
        <p><b>${esc(n.title)}</b></p>
        <p class="muted">${state.hearts.length}/${MAX_HEARTS} corazones · Vínculo: ${esc(state.bond)}</p>
        <button class="btn big" type="button">Volver al mapa</button>`,
    });
    $('.btn', h.body).onclick = () => h.close();
  });
}

export function showTitle({ onContinue, onNew, canContinue }) {
  const t = $('#title-screen');
  t.hidden = false;
  t.innerHTML = `
    <div class="title-box">
      <h1><span>Crónica de</span>Matías <i>&amp;</i> Hannah</h1>
      <p class="tag">Aventura urbana con atardeceres naranjas, picnic a 40°C, dioses griegos, 7 sobres negros y ${esc(CONFIG.gato.nombre)}.</p>
      <div class="col">
        ${canContinue ? '<button class="btn big" type="button" data-a="cont">Continuar partida</button>' : ''}
        <button class="btn big ${canContinue ? 'ghost' : ''}" type="button" data-a="new">Nueva partida</button>
        <button class="btn ghost" type="button" data-a="imp">Importar progreso (.json)</button>
      </div>
      <p class="hint">WASD / Flechas o clic en escena para moverte · E / Espacio para interactuar</p>
    </div>`;
  $('[data-a="cont"]', t)?.addEventListener('click', () => { hideTitle(); onContinue(); });
  $('[data-a="new"]', t).onclick = async () => {
    if (canContinue && !(await confirmBox('¿Empezar una partida nueva desde la Misión 1? Se reemplazará el guardado actual.', 'Sí, empezar de cero'))) return;
    hideTitle();
    onNew();
  };
  $('[data-a="imp"]', t).onclick = () => importDialog(() => { hideTitle(); onContinue(); });
}
export function hideTitle() { $('#title-screen').hidden = true; }

function importDialog(after) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    const f = inp.files?.[0];
    if (!f) return;
    try {
      importSave(await f.text());
      toast('Progreso importado correctamente', 'heart');
      after && after();
    } catch (e) {
      toast('Archivo inválido: ' + e.message, 'sobre');
    }
  };
  inp.click();
}

export function openMenu({ inScene, onMap, onReset, onTitle }) {
  const h = overlay({
    cls: 'menu small',
    title: 'Menú y Opciones',
    html: `
      <div class="col">
        ${inScene ? '<button class="btn" type="button" data-a="map">🗺 Volver al mapa urbano</button>' : ''}
        <button class="btn ghost" type="button" data-a="music">${state.settings.music ? '🎵 Apagar música de fondo' : '🎵 Encender música de fondo'}</button>
        <button class="btn ghost" type="button" data-a="touch">📱 Controles táctiles: ${({ auto: 'automático', on: 'siempre visibles', off: 'ocultos' })[state.settings.touch]}</button>
        <button class="btn ghost" type="button" data-a="exp">💾 Exportar progreso (.json)</button>
        <button class="btn ghost" type="button" data-a="imp">📂 Importar progreso</button>
        <button class="btn ghost" type="button" data-a="title">🏠 Pantalla de título</button>
        <button class="btn danger" type="button" data-a="reset">↺ Reiniciar partida completa</button>
      </div>`,
  });
  const bind = (k, fn) => $(`[data-a="${k}"]`, h.body)?.addEventListener('click', fn);
  bind('map', () => { h.close(); onMap(); });
  bind('music', () => { state.settings.music = !state.settings.music; setMusicEnabled(state.settings.music); h.close(); });
  bind('touch', () => {
    const modes = ['auto', 'on', 'off'];
    state.settings.touch = modes[(modes.indexOf(state.settings.touch) + 1) % 3];
    h.close();
    hudHandler('touch-changed');
  });
  bind('exp', () => {
    const blob = new Blob([exportSave()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cronica-matias-hannah-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  bind('imp', () => { h.close(); importDialog(() => hudHandler('imported')); });
  bind('title', () => { h.close(); onTitle(); });
  bind('reset', async () => {
    if (await confirmBox('¿Reiniciar toda la historia desde cero?', 'Reiniciar partida')) {
      h.close();
      onReset();
    }
  });
}

export function showEpilogue(sum) {
  return new Promise((res) => {
    const h = overlay({
      cls: 'epilogue',
      closable: false,
      onClose: res,
      html: `
        <h2>Epílogo — Nuestra Historia</h2>
        <p class="lead">Un atardecer naranja bajo los arcos, un picnic heroico con 40°C, cartas reales, el Olimpo, siete sobres negros, un anillo y nuestro hogar junto a ${esc(CONFIG.gato.nombre)}.</p>
        <div class="ep-stats">
          <div><b>${sum.hearts}/${MAX_HEARTS}</b><span>corazones</span></div>
          <div><b>${sum.album}</b><span>recuerdos en el álbum</span></div>
          <div><b>${esc(sum.time)}</b><span>compartidos</span></div>
        </div>
        <div class="album-grid ep-album"></div>
        <button class="btn big" type="button">Seguir jugando en Modo Libre</button>`,
    });
    const grid = $('.ep-album', h.body);
    state.album.forEach((e, i) => {
      const d = document.createElement('div');
      d.className = 'polaroid mini';
      d.style.setProperty('--rot', ((i * 37) % 7 - 3) + 'deg');
      const pm = document.createElement('div'); pm.className = 'pm'; pm.appendChild(createAlbumMedia(e)); d.appendChild(pm);
      const cap = document.createElement('div'); cap.className = 'cap'; cap.innerHTML = `<b>${esc(e.title)}</b>`; d.appendChild(cap);
      grid.appendChild(d);
    });
    $('.btn', h.body).onclick = () => h.close();
  });
}

export function cutsceneCaption(text, onSkip) {
  const el = document.createElement('div');
  el.className = 'cut-caption';
  el.innerHTML = `<p>${esc(text || '')}</p><small>Tocá o apretá E / Espacio para continuar</small>`;
  el.addEventListener('pointerdown', onSkip);
  document.body.appendChild(el);
  return () => el.remove();
}

export function loadingProgress(p) {
  const bar = $('#loading i');
  if (bar) bar.style.width = Math.round(p * 100) + '%';
}
export function hideLoading() { $('#loading')?.remove(); }
export { hasSave };
