// ============================================================================
// Estado global, inventario con los ítems exactos de la campaña, bloqueo de
// progresión hasta recolectar el 100% de los ítems de cada misión,
// vestuario griego (ropa_matias + ropa_hannah), 3 corazones de paciencia por
// misión (Corazón Roto) y persistencia en localStorage.
// ============================================================================

import { CONFIG } from './data/config.js';

const STORAGE_KEY = 'cronica-matias-hannah-v3';
export const MAX_HEARTS = 16;
export const MAX_PATIENCE = 3;

export const ITEMS = {
  // Misión 1 — El atardecer
  celular: { nombre: 'Celular / Cámara', realImg: 'celular', desc: 'Estaba apoyado sobre el banco de la plaza. Indispensable para sacar la foto del atardecer.' },
  foto_polaroid: { nombre: 'Foto Polaroid del atardecer', realImg: 'foto_polaroid', desc: 'La captura del cielo encendido bajo los arcos enviada a Hannah.' },

  // Misión 2 — Facultad
  hoja_tp: { nombre: 'Hoja del TP', realImg: 'hoja_tp', group: 'apuntes_tp', desc: 'El borrador del trabajo práctico para revisar con Hannah.' },
  cuaderno_apuntes: { nombre: 'Cuaderno de apuntes', realImg: 'cuaderno_apuntes', group: 'apuntes_tp', desc: 'Tus apuntes de la cursada en la facultad.' },
  lapicera_facu: { nombre: 'Lapicera', realImg: 'lapicera', group: 'apuntes_tp', desc: 'Para anotar las correcciones junto a Hannah.' },
  contacto: { nombre: 'Contacto de Hannah', realImg: 'agenda_contacto', desc: 'El número de Hannah agendado con un solcito.' },

  // Misión 3 — Preparación invitación al picnic 40°C
  clima_40c: { nombre: 'Pronóstico 40°C', realImg: 'cartel_40c', desc: 'Anuncia 40°C de calor: ideal para sombra en la costanera.' },
  agenda_plan: { nombre: 'Agenda de planes', realImg: 'agenda_contacto', desc: 'Tus ideas anotadas para invitarla sin apuro.' },
  mapa_plaza: { nombre: 'Mapa de la Plaza Costanera', realImg: 'mapa_doblado', desc: 'El rincón con mejor arboleda para el picnic.' },

  // Misión 4 — Picnic con 40°C (manta_picnic y mate)
  manta_picnic: { nombre: 'Manta de picnic', realImg: 'manta_picnic', desc: 'Manta a cuadros para extender sobre el pasto bajo los árboles.' },
  mate: { nombre: 'Mate, termo y bombilla', realImg: 'mate', desc: 'El mate no se negocia jamás, aunque hagan 40°C de calor.' },

  // Misión 5 — Distintos coqueteos
  flor_azul: { nombre: 'Rosa azul', realImg: 'rosa_azul', desc: 'Una flor especial encontrada en el paseo.' },
  dije_brillo: { nombre: 'Dije de corazón', realImg: 'dije_corazon', desc: 'Un pequeño detalle brillante para regalarle.' },
  frasco_luz: { nombre: 'Frasco de destellos', realImg: 'frasco_amor', desc: 'Un recuerdo luminoso compartido.' },

  // Misión 6 — La carta
  papel_carta: { nombre: 'Hoja de papel en blanco', realImg: 'papel_blanco', desc: 'Hoja limpia para redactar la carta en el escritorio.' },
  lapicera_carta: { nombre: 'Lapicera de tinta', realImg: 'lapicera', desc: 'Para escribir de puño y letra.' },
  sobre_lacre: { nombre: 'Sobre con lacre de corazón', realImg: 'carta', desc: 'Sobre color crema para guardar la carta.' },
  carta: { nombre: 'Carta para Hannah', realImg: 'carta', desc: 'La carta sincera que Hannah aceptó y guardó.' },

  // Misión 9 — Paseo nocturno
  rosa_blanca: { nombre: 'Rosa blanca nocturna', realImg: 'rosa_blanca', desc: 'Un gesto sincero bajo las luces de la calle.' },

  // Misión 12 — Propuesta
  anillo: { nombre: 'Anillo de propuesta', realImg: 'anillo', desc: 'Dorado con flores y diamante central para pedirle que sea tu novia.' },

  // Acto II — Convivencia, cuidado, mudanza y Suki
  chipitas: { nombre: 'Chipitas calentitas', realImg: 'chipitas', desc: 'Bolsita de chipitas recién salidas para acompañar el mate reparador.' },
  chocolates: { nombre: 'Chocolate con leche y almendras', realImg: 'chocolates', desc: 'El favorito de Hannah para acompañarla en un día triste.' },
  camion_fletes: { nombre: 'Camión Fletes Don Ramón', realImg: 'camion_fletes', desc: 'Confirmado para llevar toda la mudanza al hogar.' },
  cama: { nombre: 'Cama de dos plazas', realImg: 'cama', group: 'muebles_mudanza', desc: 'Cama de madera con acolchado lavanda.' },
  mesa: { nombre: 'Mesa de madera', realImg: 'mesa', group: 'muebles_mudanza', desc: 'Mesa firme para los mates de cada mañana.' },
  lampara: { nombre: 'Lámpara de pie cálida', realImg: 'lampara', group: 'muebles_mudanza', desc: 'Ilumina el living con luz suave.' },
  cuadro: { nombre: 'Cuadro del atardecer', realImg: 'cuadro', group: 'muebles_mudanza', desc: 'Aquel primer cielo naranja, enmarcado para el hogar.' },
  suki_camita: { nombre: 'Camita de Suki', realImg: 'suki_camita', group: 'kit_suki', desc: 'Camita violeta acolchada con patita.' },
  suki_comedero: { nombre: 'Comedero de Suki', realImg: 'suki_comedero', group: 'kit_suki', desc: 'Platito lleno de croquetas ricas.' },
  suki_agua: { nombre: 'Plato de agua de Suki', realImg: 'suki_agua', group: 'kit_suki', desc: 'Agua fresca junto a la ventana.' },
  gato_suki: { nombre: CONFIG.gato.nombre, portraitImg: 'suki', desc: `Gatita ${CONFIG.gato.pelaje}. ${CONFIG.gato.personalidad}.` },
};

// Registrar dinámicamente ropa_matias (4) y ropa_hannah (4)
export const GREEK_MATIAS_IDS = CONFIG.vestuarioGriego.matias.map((g) => g.id);
export const GREEK_HANNAH_IDS = CONFIG.vestuarioGriego.hannah.map((g) => g.id);
export const ALL_GREEK_ITEMS = [...CONFIG.vestuarioGriego.matias, ...CONFIG.vestuarioGriego.hannah];

for (const g of ALL_GREEK_ITEMS) {
  ITEMS[g.id] = {
    nombre: g.nombre,
    greekId: g.id,
    greekOwner: g.owner,
    group: g.group,
    desc: g.pista,
    isGreek: true,
  };
}

// Los 7 sobres_negros
for (let i = 1; i <= 7; i++) {
  ITEMS['sobre' + i] = {
    nombre: `Sobre negro ${i}/7`,
    realImg: 'sobres_negros',
    group: 'sobres_negros',
    desc: `Fragmento ${i} del poema de propuesta.`,
    hidden: true,
  };
}

export const MOODS = {
  tranquila: { label: 'Tranquila / Cómplice', expr: 'complice' },
  feliz: { label: 'Contenta', expr: 'feliz' },
  molesta: { label: 'Molesta', expr: 'enojada' },
  enojada: { label: 'Enojada', expr: 'enojada' },
  triste: { label: 'Triste', expr: 'triste' },
};

function createInitialState() {
  return {
    version: 3,
    createdAt: Date.now(),
    playMs: 0,
    act: 1,
    completed: {},
    started: {},
    collectedEver: {}, // Registra cada ítem que Matías recogió físicamente en escena
    hearts: [],
    loveMeter: 12,
    patience: MAX_PATIENCE,
    inventory: {},
    flags: {},
    album: [],
    contacts: [],
    chats: {},
    agenda: [],
    clues: [],
    mood: 'tranquila',
    tempAngryUntil: 0,
    bond: 'Conocidos de la facu',
    matiasDressedGreek: false,
    hannahDressedGreek: false,
    hannahReceivedGreekClothes: false,
    letterText: '',
    puzzleOrder: [],
    puzzleSolved: false,
    sukiAdopted: false,
    replays: {},
    lastNode: 'm1',
    settings: { muted: false, music: true, touch: 'auto' },
  };
}

export let state = createInitialState();

// ---------- Eventos ----------
const listeners = {};
export function on(ev, fn) { (listeners[ev] ||= []).push(fn); }
export function emit(ev, data) {
  (listeners[ev] || []).forEach((f) => f(data));
  (listeners['*'] || []).forEach((f) => f(ev, data));
}

// ---------- Persistencia ----------
let saveTimer = null;
export function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 120);
}
export function saveNow() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('Error guardando:', e); }
}
export function hasSave() {
  try { return !!localStorage.getItem(STORAGE_KEY); } catch { return false; }
}
export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    state = Object.assign(base, parsed);
    state.settings = Object.assign(base.settings, parsed.settings || {});
    state.collectedEver = state.collectedEver || {};
    return true;
  } catch (e) {
    console.warn('Guardado inválido, iniciando limpio:', e);
    return false;
  }
}
export function resetGame() {
  const prevSettings = { ...state.settings };
  state = createInitialState();
  state.settings = prevSettings;
  saveNow();
  emit('reset');
}
export function exportSave() {
  return JSON.stringify({ juego: 'cronica-matias-hannah-v3', exportado: new Date().toISOString(), datos: state }, null, 2);
}
export function importSave(text) {
  const obj = JSON.parse(text);
  const datos = obj && obj.datos ? obj.datos : obj;
  if (!datos || typeof datos !== 'object' || !('completed' in datos)) {
    throw new Error('Archivo de guardado inválido.');
  }
  const base = createInitialState();
  state = Object.assign(base, datos);
  state.settings = Object.assign(base.settings, datos.settings || {});
  state.collectedEver = state.collectedEver || {};
  saveNow();
  emit('reset');
}

// ---------- Inventario y verificación 100% de recolección ----------
export function has(id) { return (state.inventory[id] || 0) > 0; }
export function wasCollected(id) { return has(id) || !!state.collectedEver[id]; }

export function give(id, n = 1) {
  state.inventory[id] = (state.inventory[id] || 0) + n;
  state.collectedEver[id] = true;
  save();
  emit('inventory', { id, added: n });
}

export function take(id, n = 1) {
  if (!has(id)) return false;
  state.inventory[id] -= n;
  if (state.inventory[id] <= 0) delete state.inventory[id];
  save();
  emit('inventory', { id, removed: n });
  return true;
}

export function clearCollected(ids = []) {
  for (const id of ids) {
    delete state.inventory[id];
    delete state.collectedEver[id];
  }
  save();
}

export function sobresCount() {
  let c = 0;
  for (let i = 1; i <= 7; i++) if (has('sobre' + i)) c++;
  return c;
}

// ---------- Vestuario Griego (ropa_matias y ropa_hannah) ----------
export function hasGreekPiece(id) {
  if (has(id)) return true;
  if (GREEK_MATIAS_IDS.includes(id) && state.matiasDressedGreek) return true;
  if (GREEK_HANNAH_IDS.includes(id) && (state.hannahDressedGreek || state.hannahReceivedGreekClothes)) return true;
  return false;
}
export function greekCounts() {
  const mDone = GREEK_MATIAS_IDS.filter(hasGreekPiece).length;
  const hDone = GREEK_HANNAH_IDS.filter(hasGreekPiece).length;
  return {
    mDone,
    mTotal: GREEK_MATIAS_IDS.length,
    hDone,
    hTotal: GREEK_HANNAH_IDS.length,
    allCollected: mDone === GREEK_MATIAS_IDS.length && hDone === GREEK_HANNAH_IDS.length,
    bothDressed: !!state.matiasDressedGreek && !!state.hannahDressedGreek,
  };
}
export function dressMatiasGreek() {
  if (!greekCounts().allCollected || state.matiasDressedGreek) return false;
  state.matiasDressedGreek = true;
  save();
  emit('greek-update', { who: 'matias' });
  return true;
}
export function giveHannahGreekClothes() {
  if (!greekCounts().allCollected || state.hannahDressedGreek) return false;
  state.hannahReceivedGreekClothes = true;
  state.hannahDressedGreek = true;
  save();
  emit('greek-update', { who: 'hannah' });
  return true;
}
export function toggleGreekAfterM7(enable) {
  if (!state.completed.m7) return;
  state.matiasDressedGreek = enable;
  state.hannahDressedGreek = enable;
  save();
  emit('greek-update', { who: 'both' });
}

// ---------- Banderas y progreso ----------
export function flag(k) { return state.flags[k]; }
export function setFlag(k, v = true) {
  if (v === false || v === null) delete state.flags[k];
  else state.flags[k] = v;
  save();
  emit('flags', k);
}
export function isDone(id) { return !!state.completed[id]; }
export function markStarted(id) {
  if (!state.started[id]) { state.started[id] = Date.now(); save(); }
}
export function markCompleted(id) {
  state.completed[id] = Date.now();
  save();
  emit('completed', id);
}

// ---------- Paciencia (3 corazones por misión) y Barra de Amor ----------
export function resetPatience() {
  state.patience = MAX_PATIENCE;
  save();
  emit('patience', { patience: state.patience, reset: true });
}
export function damagePatience(bannerText) {
  state.patience = Math.max(0, (state.patience ?? MAX_PATIENCE) - 1);
  state.loveMeter = Math.max(0, (state.loveMeter || 0) - 6);
  state.tempAngryUntil = Date.now() + 6500;
  save();
  emit('heart-broken', { patience: state.patience, bannerText });
  return state.patience;
}
export function boostLove(amount = 6) {
  state.loveMeter = Math.min(100, (state.loveMeter || 0) + amount);
  save();
  emit('love', state.loveMeter);
}
export function addHeart(id) {
  boostLove(7);
  if (state.hearts.includes(id)) return false;
  state.hearts.push(id);
  save();
  emit('heart', { id, count: state.hearts.length });
  return true;
}
export function setBond(label) { state.bond = label; save(); emit('bond', label); }
export function setMood(m) { state.mood = m; save(); emit('mood', m); }

// ---------- Álbum y Teléfono ----------
export function addAlbum(entry) {
  const idx = state.album.findIndex((a) => a.id === entry.id);
  const full = { ...entry, fecha: entry.fecha || new Date().toISOString().slice(0, 10) };
  if (idx >= 0) { state.album[idx] = full; save(); return false; }
  state.album.push(full);
  save();
  emit('album', full);
  return true;
}
export function addContact(id) {
  if (!state.contacts.includes(id)) { state.contacts.push(id); save(); emit('phone'); }
}
export function addChat(contact, from, text) {
  (state.chats[contact] ||= []).push({ from, text, t: Date.now() });
  save();
  emit('phone');
}
export function addAgenda(text) {
  if (!state.agenda.some((a) => a.text === text)) {
    state.agenda.push({ text, t: Date.now() });
    save();
    emit('phone');
  }
}
export function addClue(id, text) {
  const ex = state.clues.find((c) => c.id === id);
  if (ex) { ex.text = text; save(); return; }
  state.clues.push({ id, text, done: false });
  save();
  emit('clues');
}
export function solveClue(id) {
  const c = state.clues.find((x) => x.id === id);
  if (c && !c.done) { c.done = true; save(); emit('clues'); }
}
