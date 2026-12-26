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
  state, save, ITEMS, MOODS, MAX_HEARTS, MAX_PATIENCE, on, sobresCount,
  greekCounts, hasGreekPiece, resolveCharacterOutfit, isMissionSevenId,
  addChat, exportSave, importSave, hasSave, markCompleted,
} from './state.js?v=9';
import { portraitURL, iconURL, photoURL, itemVisualURL, getPostalImage, getEpiloguePhoto, POSTAL_NAVIDENA_SRC } from './assets.js?v=10';
import { sfx, isMuted, setMusicEnabled } from './audio.js?v=10';
import { CONFIG } from './data/config.js?v=10';
import { BROKEN_HEART_TEXTS, EPILOGUE_LETTER_TEXT } from './data/dialogues.js?v=10';
import { ACTION_KEYS, isTypingTarget } from './input.js?v=9';
import { W, H } from './renderer.js?v=9';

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
  lu: { name: 'Amiga', icon: 'phone' },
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
    const outfit = resolveCharacterOutfit(S.who, state.activeMissionId, state);
    const isGreek = outfit === 'matias_dios_griego' || outfit === 'hannah_diosa_griega';
    let e = expr || S.def;
    if (spk === 'h' && !expr && state.mood !== 'tranquila') {
      e = MOODS[state.mood]?.expr || 'feliz';
    }
    img = portraitURL(S.who, e, isGreek);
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
  window.addEventListener('cmh:assets-loaded', () => {
    updateHUD();
    updateGreekWidget();
  });
}

export function setHudHandler(fn) { hudHandler = fn; }
export function setSnapshotRenderer(fn) { snapshotFn = fn; }
export function setGreekActionHandler(fn) { greekActionHandler = fn; }
export function setCutsceneActive(b) { cutsceneActive = b; }
export function setSceneContext({ inScene, tempBadge = null, showGreekPanel = false, showKissPanel = false, showShamePanel = false, showEnvelopesPanel = false, showShelterPanel = false, showReadLetterBtn = false, picnicCompact = false, isGala = false }) {
  inSceneMode = !!inScene;
  tempLabel = tempBadge;
  sceneIsGala = !!isGala;
  const wrap = $('#stage-wrap');
  if (wrap) wrap.classList.toggle('m4-picnic', !!picnicCompact);
  const rlb = $('#btn-leer-carta');
  if (rlb) rlb.hidden = !showReadLetterBtn;
  const gw = $('#greek-widget');
  if (gw) gw.dataset.active = showGreekPanel ? '1' : '0';
  const kw = $('#kiss-widget');
  if (kw) {
    kw.dataset.active = showKissPanel ? '1' : '0';
    if (!showKissPanel) kw.hidden = true;
  }
  const sw = $('#shame-widget');
  if (sw) {
    sw.dataset.active = showShamePanel ? '1' : '0';
    if (!showShamePanel) sw.hidden = true;
  }
  const ew = $('#envelopes-widget');
  if (ew) {
    ew.dataset.active = showEnvelopesPanel ? '1' : '0';
    if (!showEnvelopesPanel) ew.hidden = true;
  }
  const shw = $('#shelter-widget');
  if (shw) {
    shw.dataset.active = showShelterPanel ? '1' : '0';
    if (!showShelterPanel) shw.hidden = true;
  }
  updateHUD();
  updateGreekWidget();
}

export function isBlocking() {
  return !!dlg || !!choiceState || stack.length > 0 || cutsceneActive;
}

// ---------- Router de teclado ----------
export function handleKey(e, type) {
  if (isTypingTarget(e)) return false;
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
  $('#btn-leer-carta')?.addEventListener('click', () => { sfx('page'); hudHandler('leer-carta'); });
  updateHUD();
}

export function updateHUD() {
  if (!hud || !$('#hearts')) return;
  const recentlyHurt = Date.now() < (state.tempAngryUntil || 0);
  const mOutfit = resolveCharacterOutfit('matias', state.activeMissionId, state);
  const hOutfit = resolveCharacterOutfit('hannah', state.activeMissionId, state);
  const mGreek = mOutfit === 'matias_dios_griego';
  const hGreek = hOutfit === 'hannah_diosa_griega';

  $('#pfp-m').src = portraitURL('matias', recentlyHurt ? 'nervioso' : 'feliz', mGreek);

  let hExpr = MOODS[state.mood]?.expr || 'feliz';
  if (recentlyHurt) hExpr = 'enojada';
  $('#pfp-h').src = portraitURL('hannah', hExpr, hGreek && !recentlyHurt);

  const moodText = recentlyHurt
    ? 'Hannah: Disgustada'
    : hGreek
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

  const hudIcons = {
    inventario: 'bag',
    album: 'album',
    telefono: 'phone',
    puzzle: 'puzzle',
    mute: isMuted() ? 'sound_off' : 'sound_on',
    menu: 'gear',
  };
  for (const [act, iconId] of Object.entries(hudIcons)) {
    const btnImg = hud.querySelector(`[data-a="${act}"] img`);
    if (btnImg) btnImg.src = iconURL(iconId);
  }
  const puzzleBtn = hud.querySelector('[data-a="puzzle"]');
  if (puzzleBtn) puzzleBtn.hidden = !(sobresCount() > 0 || state.started.m12);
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
    ` : `<div class="gk-hint">Faltan: ${esc([...gc.mMissing, ...gc.hMissing].map((g) => g.nombre).join(', '))}. Viajá a los nodos con ✦.</div>`}
  `;

  gw.querySelectorAll('[data-gk]').forEach((btn) => {
    btn.onclick = () => {
      sfx('confirm');
      greekActionHandler(btn.dataset.gk);
    };
  });
}

// ---------- Panel de Cobertura, Coartada y Sospecha (Misión 10) ----------
export function updateKissWidget(data) {
  const kw = $('#kiss-widget');
  if (!kw || kw.dataset.active !== '1') {
    if (kw) kw.hidden = true;
    return;
  }
  kw.hidden = false;
  const susp = Math.max(0, Math.min(100, data.suspicion || 0));
  const suspClass = susp >= 70 ? 'high' : susp >= 40 ? 'mid' : 'low';
  kw.innerHTML = `
    <div class="kw-title">🤫 Cubrir el departamento (${data.doneCount}/${data.total})</div>
    <div class="kw-list">
      ${data.spots.map((s) => `<span class="kw-item ${s.done ? 'done' : ''}">${s.done ? '✔' : '○'} ${esc(s.label)}</span>`).join('')}
    </div>
    <div class="kw-alibi ${data.alibiOk ? 'ok' : ''}">
      Coartada (${esc(data.callerLabel || 'chequeo')}): <b>${data.alibiOk ? '✔ Superada' : 'Pendiente'}</b>
    </div>
    <div class="kw-susp">
      <span>Sospecha: <b>${susp}%</b></span>
      <div class="kw-bar"><i class="${suspClass}" style="width:${susp}%"></i></div>
    </div>
    ${data.alert ? `<div class="kw-alert">${esc(data.alert)}</div>` : ''}
  `;
}

// ---------- Medidor de Vergüenza → Risa / Comodidad (Misión 5) ----------
export function updateShameWidget(data) {
  const sw = $('#shame-widget');
  if (!sw || sw.dataset.active !== '1') {
    if (sw) sw.hidden = true;
    return;
  }
  sw.hidden = false;
  const laugh = Math.max(0, Math.min(100, Math.round(data.laugh || 0)));
  const shame = 100 - laugh;
  sw.innerHTML = `
    <div class="sw-title">${shame > 0 ? '😳 Hannah: Apenada' : '😄 Hannah: ¡Muerta de risa!'}</div>
    <div class="sw-row"><span>Vergüenza: <b>${shame}%</b></span><span>Risa: <b>${laugh}%</b></span></div>
    <div class="kw-bar"><i class="${laugh >= 80 ? 'low' : laugh >= 40 ? 'mid' : 'high'}" style="width:${laugh}%"></i></div>
    <div class="sw-meta">Detalles: <b>${data.itemsDone || 0}/${data.itemsTotal || 3}</b> · Pose torpe: <b>${data.jokeDone ? '✔' : 'pendiente'}</b></div>
  `;
}

// ---------- Panel compacto Sobres: X/7 con número de zona y acceso directo (Misión 12) ----------
export function updateEnvelopesWidget(data, onJump) {
  const ew = $('#envelopes-widget');
  if (!ew || ew.dataset.active !== '1') {
    if (ew) ew.hidden = true;
    return;
  }
  ew.hidden = false;
  ew.innerHTML = `
    <div class="ew-title">✉ Sobres: <b>${data.doneCount}/7</b></div>
    <div class="ew-list">
      ${data.items.map((it) => `
        <div class="ew-row ${it.collected ? 'done' : ''}">
          <span>${it.collected ? '✔' : '✦'} #${it.num} · ${esc(it.zoneLabel)}</span>
          ${!it.collected ? `<button type="button" class="ew-go" data-node="${esc(it.zoneNode)}" title="Ir a Zona ${it.zoneNum}">Ir #${it.zoneNum}</button>` : ''}
        </div>
      `).join('')}
    </div>
  `;
  ew.querySelectorAll('[data-node]').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      sfx('confirm');
      if (onJump) onJump(btn.dataset.node);
    };
  });
}

// ---------- Indicador del Refugio Patitas (Suki + 1 gatito + botón a Hogar) ----------
export function updateShelterWidget(data, onGoHome) {
  const shw = $('#shelter-widget');
  if (!shw || shw.dataset.active !== '1') {
    if (shw) shw.hidden = true;
    return;
  }
  shw.hidden = false;
  const bothOk = !!data.sukiAdopted && !!data.secondCatName;
  shw.innerHTML = `
    <div class="shw-title">🐾 Refugio "Patitas"</div>
    <div class="shw-row">Suki: <b class="${data.sukiAdopted ? 'ok' : ''}">${data.sukiAdopted ? '✓ Adoptada' : '○ Pendiente'}</b></div>
    <div class="shw-row">Segundo gatito: <b class="${data.secondCatName ? 'ok' : ''}">${data.secondCatName ? `✓ ${esc(data.secondCatName)}` : '○ Elegí uno'}</b></div>
    <div class="shw-hint">[F] Acariciar gatito · [E] Adoptar / Hablar con Sofi</div>
    ${bothOk ? '<button type="button" class="btn small-btn" data-go-home="1">🏠 Ir a Hogar</button>' : ''}
  `;
  const btn = $('[data-go-home]', shw);
  if (btn && onGoHome) {
    btn.onclick = (e) => {
      e.stopPropagation();
      sfx('confirm');
      onGoHome();
    };
  }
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

export function setPrompt(label, x, y, onActivate = null, petLabel = null, onPet = null) {
  const p = $('#prompt');
  if (!label && !petLabel) { p.hidden = true; p.onclick = null; return; }
  p.hidden = false;
  const keySig = `${petLabel || ''}|${label || ''}`;
  if (p.dataset.label !== keySig) {
    const parts = [];
    if (petLabel) parts.push(`<span class="pr-pet" data-pr="pet"><b>F</b> ${esc(petLabel)}</span>`);
    if (label) parts.push(`<span class="pr-act" data-pr="act"><b>E</b> ${esc(label)}</span>`);
    p.innerHTML = parts.join(' · ');
    p.dataset.label = keySig;
  }
  p.onclick = (e) => {
    e.stopPropagation();
    if (e.target.closest('[data-pr="pet"]') && onPet) onPet();
    else if (onActivate) onActivate();
    else if (onPet) onPet();
  };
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

export function showChrome({ hud: showHud, mapBtn, touch, jump = false, pet = false }) {
  hud.hidden = !showHud;
  $('#btn-mapa').hidden = !mapBtn;
  $('#touch').hidden = !touch && !pet;
  const jb = $('#t-jump');
  if (jb) jb.hidden = !jump;
  const pb = $('#t-pet');
  if (pb) pb.hidden = !pet;
  const ab = $('#t-act');
  if (ab) ab.hidden = !!jump;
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
        <button type="button" data-tab="griego">🏛 Prendas Griegas (${greekCounts().mDone + greekCounts().hDone}/${greekCounts().mTotal + greekCounts().hTotal})</button>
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
            : (!state.completed.m7 && isMissionSevenId(state.activeMissionId))
              ? `
                <button type="button" class="btn" data-gk-act="matias" ${state.matiasDressedGreek ? 'disabled' : ''}>
                  ${state.matiasDressedGreek ? '✔ Matías ya está vestido' : '✨ Vestirse'}
                </button>
                <button type="button" class="btn" data-gk-act="hannah" ${state.hannahDressedGreek ? 'disabled' : ''}>
                  ${state.hannahDressedGreek ? '✔ Hannah ya tiene su ropa' : '🎁 Dar ropa a Hannah'}
                </button>
              `
              : '<p class="muted">✔ Recuerdo del Olimpo completado (los trajes griegos se usan exclusivamente en la Misión 7).</p>'}
        </div>`;

      box.querySelectorAll('[data-gk-act]').forEach((btn) => {
        btn.onclick = () => {
          const who = btn.dataset.gkAct;
          h.close();
          greekActionHandler(who);
        };
      });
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
    img.src = photoURL(e.photo === 'hoy' ? 'hoy' : e.photo);
    if (e.fit === 'contain' || e.photo === 'foto_final_2' || e.photo === 'postal_navidena') {
      img.className = 'fit-contain';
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

export function showHomeCompletedModal({ onGoChristmas, onBackToMap } = {}) {
  return new Promise((res) => {
    sfx('success');
    const h = overlay({
      cls: 'small done-card',
      closable: false,
      onClose: (action) => res(action || 'christmas'),
      html: `
        <div class="done-badge"><img src="${iconURL('heart')}" alt=""></div>
        <h2>🏠 ¡Hogar completado!</h2>
        <p>La cama y la comida de <b>${esc(CONFIG.gato.nombre)}</b> ya están listas en su rincón. ¡Se desbloqueó el <b>Nivel de Navidad</b>!</p>
        <div class="col" style="width:100%">
          <button class="btn big" type="button" data-hm="xmas">🎄 Ir al Nivel de Navidad</button>
          <button class="btn ghost" type="button" data-hm="map">🗺 Volver al mapa</button>
        </div>`,
    });
    $('[data-hm="xmas"]', h.body).onclick = () => {
      sfx('confirm');
      h.close('christmas');
      if (onGoChristmas) onGoChristmas();
    };
    $('[data-hm="map"]', h.body).onclick = () => {
      sfx('select');
      h.close('map');
      if (onBackToMap) onBackToMap();
    };
  });
}

export function showChristmasCompletedModal(collectedCount) {
  return new Promise((res) => {
    sfx('success');
    const h = overlay({
      cls: 'small done-card',
      closable: false,
      onClose: res,
      html: `
        <div class="done-badge"><img src="${iconURL('heart')}" alt=""></div>
        <h2>⭐ ¡Nivel de Navidad completado!</h2>
        <p>Recolectaron <b>${collectedCount}</b> recuerdos festivos y la Estrella de Navidad junto a ${esc(CONFIG.gato.nombre)} y su hermanito.</p>
        <button class="btn big" type="button">🎄 Abrir Postal Navideña</button>`,
    });
    $('.btn', h.body).onclick = () => h.close();
  });
}

// Carta cálida del Epílogo con foto_final_1 primero y foto_final_2 después (object-fit: contain, scrolleable)
export function openEpilogueLetter({ onContinue } = {}) {
  return new Promise((res) => {
    sfx('page');
    const photo1 = getEpiloguePhoto('foto_final_1');
    const photo2 = getEpiloguePhoto('foto_final_2');

    const renderPhotoSlot = (photo, label, caption = '') => {
      const capHtml = caption ? `<figcaption class="ep-letter-photo-caption">${esc(caption)}</figcaption>` : '';
      const fallback = `
        <div class="ep-letter-photo-fallback">
          <span>✨ ${esc(label)} ✨</span>
        </div>`;
      if (!photo.img) {
        console.warn(`[epilogo_carta] No se encontró la imagen "${label}" en "${photo.src}". Mostrando marco de respaldo.`);
        return `<figure class="ep-letter-photo-frame">${fallback}${capHtml}</figure>`;
      }
      return `
        <figure class="ep-letter-photo-frame">
          <img class="ep-letter-img" src="${photo.img.src}" alt="${esc(label)}" data-expected-src="${esc(photo.src)}" data-label="${esc(label)}">
          ${capHtml}
        </figure>`;
    };

    const h = overlay({
      cls: 'ep-letter-modal',
      title: '💌 Una carta para vos',
      closable: false,
      onClose: (v) => res(v),
      html: `
        <div class="ep-letter-scroll">
          <div class="ep-letter-paper">
            <div class="ep-letter-text">${esc(EPILOGUE_LETTER_TEXT)}</div>
          </div>
          <div class="ep-letter-photos">
            ${renderPhotoSlot(photo1, 'Recuerdo especial', 'Te amoooo muchoooo')}
            ${renderPhotoSlot(photo2, 'Nuestra mini familia con Suki')}
          </div>
        </div>
        <div class="row" style="margin-top:14px">
          <button type="button" class="btn big" data-letter-continue="1">Continuar</button>
        </div>`,
    });

    h.body.querySelectorAll('.ep-letter-img').forEach((imgEl) => {
      imgEl.onerror = () => {
        const expected = imgEl.dataset.expectedSrc || '';
        const lbl = imgEl.dataset.label || 'Recuerdo especial';
        console.warn(`[epilogo_carta] Falló la carga de "${lbl}" (${expected}). Mostrando marco de respaldo.`);
        imgEl.outerHTML = `<div class="ep-letter-photo-fallback"><span>✨ ${esc(lbl)} ✨</span></div>`;
      };
    });

    $('[data-letter-continue]', h.body).onclick = () => {
      sfx('confirm');
      h.close('continue');
      if (onContinue) onContinue();
    };
  });
}

// Tarjeta del Epílogo para dejar o editar el mensajito / dedicatoria final
export function openEpilogueMessageCard({ initialText = '', onOpenLetter, onOpenPostcard, onBackToMap } = {}) {
  return new Promise((res) => {
    const startEditing = !state.epilogueMessage;
    const h = overlay({
      cls: 'ep-msg-card',
      title: '💌 Dedicatoria final del Epílogo',
      closable: false,
      onClose: (val) => res(val),
      html: `<div class="ep-card-root"></div>`,
    });
    const box = $('.ep-card-root', h.body);

    const renderEditor = (prefill) => {
      box.innerHTML = `
        <p class="muted">Dejá tu mensajito o dedicatoria especial para cerrar la historia de Matías, Hannah y sus gatitos:</p>
        <div class="paper-editor-wrap">
          <textarea id="ep-msg-ta" rows="4" maxlength="600" placeholder="Feliz Navidad, amor. Gracias por cada atardecer, cada mate y cada momento juntos…">${esc(prefill)}</textarea>
          <div class="letter-meta"><span id="ep-msg-cnt">0 / 600</span><span>Se guarda automáticamente en tu partida</span></div>
        </div>
        <p id="ep-msg-warn" class="ep-msg-warn" hidden>Escribí unas palabritas antes de guardar tu mensajito ✨</p>
        <div class="row" style="margin-top:12px;flex-wrap:wrap">
          <button type="button" class="btn big" data-save-msg="1">💾 Guardar mensajito</button>
          ${onOpenLetter ? '<button type="button" class="btn ghost" data-ep-act="letter">💌 Ver carta</button>' : ''}
          ${state.epilogueMessage ? '<button type="button" class="btn ghost" data-cancel-edit="1">Cancelar edición</button>' : ''}
        </div>`;
      const ta = $('#ep-msg-ta', box);
      const cnt = $('#ep-msg-cnt', box);
      const warn = $('#ep-msg-warn', box);
      const sync = () => {
        cnt.textContent = `${ta.value.length} / 600`;
        if (ta.value.trim().length > 0) warn.hidden = true;
      };
      ta.addEventListener('input', sync);
      sync();
      setTimeout(() => ta.focus(), 50);

      $('[data-ep-act="letter"]', box)?.addEventListener('click', () => {
        sfx('page');
        h.close('letter');
        if (onOpenLetter) onOpenLetter();
      });

      $('[data-cancel-edit]', box)?.addEventListener('click', () => {
        sfx('select');
        renderSaved();
      });

      $('[data-save-msg]', box).onclick = () => {
        const txt = ta.value.trim();
        if (!txt) {
          sfx('soft');
          warn.hidden = false;
          ta.focus();
          return;
        }
        state.epilogueMessage = txt;
        state.epilogueMessageDate = new Date().toISOString().slice(0, 10);
        markCompleted('ep');
        save();
        updateHUD();
        sfx('sparkle');
        toast('Mensajito guardado en tu partida', 'heart');
        renderSaved();
      };
    };

    const renderSaved = () => {
      box.innerHTML = `
        <p class="muted">✨ Tu dedicatoria del Epílogo quedó guardada:</p>
        <div class="postal-msg-box">
          <div>${esc(state.epilogueMessage || '')}</div>
          <small>Guardado el ${esc(state.epilogueMessageDate || new Date().toISOString().slice(0, 10))}</small>
        </div>
        <div class="row" style="margin-top:14px;flex-wrap:wrap">
          <button type="button" class="btn big" data-ep-act="postal">🎄 Ver Postal Navideña</button>
          ${onOpenLetter ? '<button type="button" class="btn ghost" data-ep-act="letter">💌 Ver carta</button>' : ''}
          <button type="button" class="btn ghost" data-ep-act="edit">✏ Editar mensajito</button>
          <button type="button" class="btn ghost" data-ep-act="map">🗺 Volver al mapa</button>
        </div>`;

      $('[data-ep-act="letter"]', box)?.addEventListener('click', () => {
        sfx('page');
        h.close('letter');
        if (onOpenLetter) onOpenLetter();
      });
      $('[data-ep-act="edit"]', box).onclick = () => {
        sfx('select');
        renderEditor(state.epilogueMessage || '');
      };
      $('[data-ep-act="postal"]', box).onclick = () => {
        sfx('confirm');
        h.close('postal');
        if (onOpenPostcard) onOpenPostcard();
      };
      $('[data-ep-act="map"]', box).onclick = () => {
        sfx('confirm');
        h.close('map');
        if (onBackToMap) onBackToMap();
      };
    };

    if (startEditing) renderEditor(initialText || '');
    else renderSaved();
  });
}

// Pantalla dedicada de Postal Navideña (object-fit: contain, nieve suave, sin recortes ni imagen rota)
export function openChristmasPostcard({ showGoEpilogue = false, onGoEpilogue, onEditMessage, onReplayChristmas, onBackToMap } = {}) {
  return new Promise((res) => {
    sfx('success');
    const postalImg = getPostalImage();
    const fallbackHTML = `
      <div class="postal-fallback">
        <h3>✨ ¡Feliz Navidad, Matías &amp; Hannah! ✨</h3>
        <p>Junto a ${esc(CONFIG.gato.nombre)} y toda la familia.</p>
      </div>`;
    if (!postalImg) {
      console.warn(`[postal_navidena] Aún no se encontró la imagen en "${POSTAL_NAVIDENA_SRC}". Mostrando tarjeta navideña de respaldo.`);
    }
    const hasMsg = !!state.epilogueMessage;
    const h = overlay({
      cls: 'postcard-modal',
      title: '🎄 Nuestra Postal Navideña',
      closable: false,
      onClose: (action) => res(action || 'map'),
      html: `
        <div class="postal-frame">
          ${postalImg
            ? `<img class="postal-img" src="${postalImg.src}" alt="Postal Navideña de Matías y Hannah">`
            : fallbackHTML}
          <div class="postal-snow"></div>
        </div>
        <div id="postal-msg-wrap" class="postal-msg-box" ${hasMsg ? '' : 'hidden'}>
          <div id="postal-msg-txt">${esc(state.epilogueMessage || '')}</div>
          <small>Guardado el ${esc(state.epilogueMessageDate || new Date().toISOString().slice(0, 10))}</small>
        </div>
        <div class="row" style="margin-top:14px;flex-wrap:wrap">
          ${hasMsg ? '<button type="button" class="btn ghost" data-pc="toggle">👁 Ocultar / Ver mensaje</button>' : ''}
          ${!showGoEpilogue && onEditMessage ? '<button type="button" class="btn ghost" data-pc="edit">✏ Editar mensajito</button>' : ''}
          <button type="button" class="btn ghost" data-pc="replay">⭐ Rejugar Navidad</button>
          ${showGoEpilogue
            ? '<button type="button" class="btn ghost" data-pc="map">🗺 Volver al mapa</button><button type="button" class="btn big" data-pc="epilogue">✨ Ir al Epílogo</button>'
            : '<button type="button" class="btn big" data-pc="map">🗺 Volver al mapa</button>'}
        </div>`,
    });

    const imgEl = $('.postal-img', h.body);
    if (imgEl) {
      imgEl.onerror = () => {
        console.warn(`[postal_navidena] Falló la decodificación de "${POSTAL_NAVIDENA_SRC}". Mostrando respaldo limpio.`);
        imgEl.outerHTML = fallbackHTML;
      };
    }

    const msgWrap = $('#postal-msg-wrap', h.body);
    $('[data-pc="toggle"]', h.body)?.addEventListener('click', () => {
      sfx('select');
      msgWrap.hidden = !msgWrap.hidden;
    });
    $('[data-pc="edit"]', h.body)?.addEventListener('click', async () => {
      sfx('select');
      h.close('edit');
      if (onEditMessage) await onEditMessage();
    });
    $('[data-pc="replay"]', h.body)?.addEventListener('click', () => {
      sfx('confirm');
      h.close('replay');
      if (onReplayChristmas) onReplayChristmas();
    });
    $('[data-pc="epilogue"]', h.body)?.addEventListener('click', () => {
      sfx('confirm');
      h.close('epilogue');
      if (onGoEpilogue) onGoEpilogue();
    });
    $('[data-pc="map"]', h.body)?.addEventListener('click', () => {
      sfx('confirm');
      h.close('map');
      if (onBackToMap) onBackToMap();
    });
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
