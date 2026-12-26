// ============================================================================
// Estado global, inventario con los ítems exactos de la campaña, bloqueo de
// progresión hasta recolectar el 100% de los ítems de cada misión,
// vestuario griego (ropa_matias + ropa_hannah), 3 corazones de paciencia por
// misión (Corazón Roto) y persistencia en localStorage.
// ============================================================================

import { CONFIG } from './data/config.js?v=9';

const STORAGE_KEY = 'cronica-matias-hannah-v3';
export const MAX_HEARTS = 17;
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

  // Misión 9 — Paseo nocturno (notas de coraje + rosa blanca)
  m9_coraje_1: { nombre: 'Nota de coraje (1/3)', desc: 'Un empujoncito al corazón antes de hablar con Hannah.', hidden: true },
  m9_coraje_2: { nombre: 'Nota de coraje (2/3)', desc: 'Respirar hondo y animarse a ser sincero.', hidden: true },
  m9_coraje_3: { nombre: 'Nota de coraje (3/3)', desc: 'La certeza de lo que sentís por Hannah.', hidden: true },
  rosa_blanca: { nombre: 'Rosa blanca nocturna', realImg: 'rosa_blanca', desc: 'Un gesto sincero bajo las luces de la calle.' },

  // Misión 11 — Chispas de emoción nocturnas
  m11_chispa_1: { nombre: 'Chispa de emoción (1/4)', desc: 'El recuerdo vivo de cómo empezó todo.', hidden: true },
  m11_chispa_2: { nombre: 'Chispa de emoción (2/4)', desc: 'Las risas y la complicidad de cada cita.', hidden: true },
  m11_chispa_3: { nombre: 'Chispa de emoción (3/4)', desc: 'La ternura del primer beso en el departamento.', hidden: true },
  m11_chispa_4: { nombre: 'Chispa de emoción (4/4)', desc: 'El latido listo para decirle "te amo".', hidden: true },

  // Misión 12 — Propuesta
  anillo: { nombre: 'Anillo de propuesta', realImg: 'anillo', desc: 'Dorado con flores y diamante central para pedirle que sea tu novia.' },

  // Acto II — Convivencia, cuidado, mudanza y Suki
  chipitas: { nombre: 'Chipitas calentitas', realImg: 'chipitas', desc: 'Bolsita de chipitas recién salidas para acompañar el mate reparador.' },
  chocolates: { nombre: 'Chocolate con leche y almendras', realImg: 'chocolates', desc: 'El favorito de Hannah para acompañarla en un día triste.' },
  camion_fletes: { nombre: 'Camión Fletes Don Ramón', realImg: 'camion_fletes', desc: 'Don Ramón llegó con el camión para cargar la mudanza de Matías.' },
  cama: { nombre: 'Cama y colchón de Matías', realImg: 'cama', group: 'muebles_mudanza', desc: 'El colchón y la cama de Matías listos para subir al camión.' },
  mesa: { nombre: 'Mesa de madera de Matías', realImg: 'mesa', group: 'muebles_mudanza', desc: 'Mesa firme rescatada en la vereda del edificio.' },
  lampara: { nombre: 'Lámpara de pie de Matías', realImg: 'lampara', group: 'muebles_mudanza', desc: 'Su lámpara cálida para el departamento.' },
  cuadro: { nombre: 'Cuadro del atardecer', realImg: 'cuadro', group: 'muebles_mudanza', desc: 'Aquel primer cielo naranja enmarcado con cuidado.' },
  cajas_chicas: { nombre: 'Primeras cajas de Matías', realImg: 'cajas_planta', group: 'muebles_mudanza', desc: 'Las primeras cajas livianas embaladas con ayuda de Hannah.' },
  cajas_mudanza: { nombre: 'Cajas grandes de libros y ropa', realImg: 'cajas_planta', group: 'muebles_mudanza', desc: 'Las cajas grandes de Matías listas para el camión.' },
  suki_camita: { nombre: 'Camita de Suki', realImg: 'suki_camita', group: 'kit_suki', desc: 'Camita violeta acolchada con patita.' },
  suki_comedero: { nombre: 'Comedero de Suki', realImg: 'suki_comedero', group: 'kit_suki', desc: 'Platito lleno de croquetas ricas.' },
  suki_agua: { nombre: 'Plato de agua de Suki', realImg: 'suki_agua', group: 'kit_suki', desc: 'Agua fresca junto a la ventana.' },
  gato_suki: { nombre: CONFIG.gato.nombre, portraitImg: 'suki', desc: `Gatita ${CONFIG.gato.pelaje}. ${CONFIG.gato.personalidad}.` },
  gato_naranja: { nombre: 'Gatito Naranja', icon: 'kit_suki', desc: 'Compañero curioso y mimoso adoptado en el Refugio Patitas.' },
  gato_siames: { nombre: 'Gatito Siamés', icon: 'kit_suki', desc: 'Compañero dulce de ojos azules adoptado en el Refugio Patitas.' },
  gato_calico: { nombre: 'Gatita Calicó', icon: 'kit_suki', desc: 'Compañera juguetona de tres colores adoptada en el Refugio Patitas.' },
  gato_gris: { nombre: 'Gatito Gris', icon: 'kit_suki', desc: 'Compañero tranquilo y ronronero adoptado en el Refugio Patitas.' },
};

// 3 fases progresivas de la mudanza de Matías (2 ítems por fase = 6 ítems totales, 100% dentro de Mudanza)
export const MOVE_PHASES = [
  { phase: 1, title: 'Fase 1/3 — Primeras cajas y cuadro', speed: 285, spacing: [450, 530], items: ['cajas_chicas', 'cuadro'] },
  { phase: 2, title: 'Fase 2/3 — Mesa y lámpara', speed: 325, spacing: [410, 490], items: ['mesa', 'lampara'] },
  { phase: 3, title: 'Fase 3/3 — Cama y cajas grandes', speed: 360, spacing: [375, 455], items: ['cama', 'cajas_mudanza'] },
];
export const REQUIRED_MOVE_ITEMS = MOVE_PHASES.flatMap((p) => p.items);
export const REQUIRED_HOME_ITEMS = ['suki_camita', 'suki_comedero'];
export const REQUIRED_M9_ITEMS = ['m9_coraje_1', 'm9_coraje_2', 'm9_coraje_3', 'rosa_blanca'];
export const REQUIRED_M11_ITEMS = ['m11_chispa_1', 'm11_chispa_2', 'm11_chispa_3', 'm11_chispa_4'];
export const SHELTER_CAT_COLORS = [
  { id: 'suki', itemId: 'gato_suki', nombre: 'Suki', obligatorio: true },
  { id: 'naranja', itemId: 'gato_naranja', nombre: 'Mandarina (Naranja)' },
  { id: 'siames', itemId: 'gato_siames', nombre: 'Mochi (Siamés)' },
  { id: 'calico', itemId: 'gato_calico', nombre: 'Canela (Calicó)' },
  { id: 'gris', itemId: 'gato_gris', nombre: 'Ceniza (Gris)' },
];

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
    secondCatId: null,
    pettedCats: {},
    shelterCompleted: false,
    homeUnlocked: false,
    homeCompleted: false,
    christmasUnlocked: false,
    christmasCompleted: false,
    epilogueUnlocked: false,
    epilogueMessage: '',
    epilogueMessageDate: '',
    activeMissionId: null,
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
function normalizeState(parsed) {
  const base = createInitialState();
  const s = Object.assign(base, parsed || {});
  s.settings = Object.assign(base.settings, parsed?.settings || {});
  s.inventory = s.inventory && typeof s.inventory === 'object' ? { ...s.inventory } : {};
  s.collectedEver = s.collectedEver && typeof s.collectedEver === 'object' ? { ...s.collectedEver } : {};
  s.flags = s.flags && typeof s.flags === 'object' ? { ...s.flags } : {};
  s.completed = s.completed && typeof s.completed === 'object' ? { ...s.completed } : {};
  s.started = s.started && typeof s.started === 'object' ? { ...s.started } : {};
  // Sincronizar prendas e ítems existentes en inventario hacia collectedEver (migración de saves viejos)
  for (const [id, qty] of Object.entries(s.inventory)) {
    if (qty > 0) s.collectedEver[id] = true;
  }
  // Sincronizar flags de vestuario griego viejos o incompletos
  if (s.matiasDressedGreek) {
    GREEK_MATIAS_IDS.forEach((id) => { s.collectedEver[id] = true; });
  }
  if (s.hannahDressedGreek || s.hannahReceivedGreekClothes) {
    s.hannahDressedGreek = true;
    s.hannahReceivedGreekClothes = true;
    GREEK_HANNAH_IDS.forEach((id) => { s.collectedEver[id] = true; });
  }
  // Si el jugador ya completó m7 en un guardado viejo, asegurar todas las prendas registradas
  if (s.completed.m7) {
    ALL_GREEK_ITEMS.forEach((g) => { s.collectedEver[g.id] = true; });
  }
  // Sincronizar sobres negros 1..7 (incluyendo claves legadas sobre_1..sobre_7)
  for (let i = 1; i <= 7; i++) {
    const id = 'sobre' + i;
    const legacyId = 'sobre_' + i;
    if (s.inventory[legacyId] > 0) {
      s.inventory[id] = Math.max(s.inventory[id] || 0, s.inventory[legacyId]);
      delete s.inventory[legacyId];
    }
    if (s.collectedEver[legacyId]) {
      s.collectedEver[id] = true;
      delete s.collectedEver[legacyId];
    }
    if (s.inventory[id] > 0) s.collectedEver[id] = true;
  }
  // Si el puzzle ya estaba resuelto en un save viejo, asegurar consistencia de los 7 sobres
  if (s.puzzleSolved) {
    for (let i = 1; i <= 7; i++) s.collectedEver['sobre' + i] = true;
  }
  // Limpiar flags viejos de la antigua versión exterior de Misión 10 si existieran
  delete s.flags['m10.f1'];
  delete s.flags['m10.f2'];
  // Normalizar datos viejos de Mudanza dispersa y tramos de M9 / M11 para nunca bloquear saves previos
  delete s.flags['a3.hunt'];
  if (Array.isArray(s.clues)) {
    s.clues = s.clues.filter((c) => !String(c?.id || '').startsWith('a3.'));
  }
  if (s.completed.m9) {
    REQUIRED_M9_ITEMS.forEach((id) => { s.collectedEver[id] = true; });
  }
  if (s.completed.m11) {
    REQUIRED_M11_ITEMS.forEach((id) => { s.collectedEver[id] = true; });
  }
  if (s.completed.a3) {
    [...REQUIRED_MOVE_ITEMS, 'camion_fletes'].forEach((id) => { s.collectedEver[id] = true; });
  }
  // REGLA DURA DE VESTIMENTA: fuera de Misión 7 activa, jamás mantener flags de disfraz griego activos
  if (s.completed.m7 || s.lastNode !== 'm7') {
    s.matiasDressedGreek = false;
    s.hannahDressedGreek = false;
  }
  // Unificar estado de adopción del Refugio Patitas y migrar alias viejos (gato_suki / adoptedSuki)
  if (s.adoptedSuki || s.inventory?.gato_suki > 0 || s.collectedEver?.gato_suki) {
    s.sukiAdopted = true;
  }
  delete s.adoptedSuki;
  if (s.sukiAdopted) {
    s.collectedEver.gato_suki = true;
  }
  if (s.secondCatId && ['naranja', 'siames', 'calico', 'gris'].includes(s.secondCatId)) {
    s.collectedEver['gato_' + s.secondCatId] = true;
  } else {
    s.secondCatId = null;
  }

  // Cadena estricta: Refugio (a4) → Hogar (casa) → Nivel de Navidad (navidad) → Epílogo (ep)
  if (s.sukiAdopted && s.secondCatId) {
    s.shelterCompleted = true;
    s.homeUnlocked = true;
    if (!s.completed.a4) s.completed.a4 = Date.now();
  } else {
    s.shelterCompleted = false;
    s.homeUnlocked = false;
    delete s.completed.a4;
  }

  const placedBed = !!(s.flags['casa.camita'] || s.flags['a4.camita']);
  const placedFood = !!(s.flags['casa.comedero'] || s.flags['a4.comedero']);
  if (s.shelterCompleted && (s.homeCompleted || s.completed.casa || (placedBed && placedFood))) {
    s.homeCompleted = true;
    s.flags['casa.camita'] = true;
    s.flags['casa.comedero'] = true;
    s.collectedEver.suki_camita = true;
    s.collectedEver.suki_comedero = true;
    if (!s.completed.casa) s.completed.casa = Date.now();
    s.christmasUnlocked = true;
  } else {
    // Si Hogar no está completado, Nivel de Navidad y Epílogo permanecen bloqueados (no se saltea Hogar)
    s.homeCompleted = false;
    delete s.completed.casa;
    s.christmasUnlocked = false;
    s.christmasCompleted = false;
    delete s.completed.navidad;
    s.epilogueUnlocked = false;
    delete s.completed.ep;
    if (s.shelterCompleted && ['a4', 'navidad', 'ep'].includes(s.lastNode)) {
      s.lastNode = 'casa';
    }
  }

  if (s.homeCompleted && (s.completed.navidad || s.christmasCompleted)) {
    s.christmasCompleted = true;
    if (!s.completed.navidad) s.completed.navidad = Date.now();
    s.epilogueUnlocked = true;
  } else {
    // Si Nivel de Navidad no está completado, Epílogo permanece bloqueado
    s.christmasCompleted = false;
    delete s.completed.navidad;
    s.epilogueUnlocked = false;
    delete s.completed.ep;
  }

  if (!s.epilogueUnlocked || !s.epilogueMessage) {
    delete s.completed.ep;
  }
  // Actualizar Polaroids existentes en el álbum con las fotos reales sin repeticiones
  const polaroidUpgrade = {
    m2: { kind: 'photo', photo: 'polaroid_facu' },
    m4: { kind: 'photo', photo: 'polaroid_picnic' },
    a4: { kind: 'photo', photo: 'polaroid_adopcion' },
    casa: { kind: 'scene', snap: 'hogar_suki' },
    navidad: { kind: 'photo', photo: 'postal_navidena', fit: 'contain' },
    ep_final: { kind: 'photo', photo: 'foto_final_2', fit: 'contain' },
    ep_hogar: { id: 'ep_final', title: 'Epílogo en familia', kind: 'photo', photo: 'foto_final_2', fit: 'contain' },
  };
  if (Array.isArray(s.album)) {
    const seenIds = new Set();
    const migrated = [];
    for (const entry of s.album) {
      if (!entry || !entry.id) continue;
      let next = entry;
      if (entry.id.startsWith('a2')) {
        next = { ...entry, kind: 'photo', photo: 'polaroid_triste' };
      } else if (polaroidUpgrade[entry.id]) {
        const upg = polaroidUpgrade[entry.id];
        next = { ...entry, ...upg };
        if (next.kind === 'scene') delete next.photo;
        if (next.kind === 'photo') delete next.snap;
      }
      if (seenIds.has(next.id)) continue;
      seenIds.add(next.id);
      migrated.push(next);
    }
    s.album = migrated;
  }
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    state = normalizeState(JSON.parse(raw));
    saveNow();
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
  state = normalizeState(datos);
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
  for (let i = 1; i <= 7; i++) if (wasCollected('sobre' + i)) c++;
  return c;
}

// ---------- Vestuario Griego (ropa_matias y ropa_hannah) ----------
export function hasGreekPiece(id) {
  if (wasCollected(id)) return true;
  if (GREEK_MATIAS_IDS.includes(id) && state.matiasDressedGreek) return true;
  if (GREEK_HANNAH_IDS.includes(id) && (state.hannahDressedGreek || state.hannahReceivedGreekClothes)) return true;
  return false;
}
export function greekCounts() {
  const mMissing = CONFIG.vestuarioGriego.matias.filter((g) => !hasGreekPiece(g.id));
  const hMissing = CONFIG.vestuarioGriego.hannah.filter((g) => !hasGreekPiece(g.id));
  const mTotal = CONFIG.vestuarioGriego.matias.length;
  const hTotal = CONFIG.vestuarioGriego.hannah.length;
  const mDone = mTotal - mMissing.length;
  const hDone = hTotal - hMissing.length;
  return {
    mDone,
    mTotal,
    hDone,
    hTotal,
    mMissing,
    hMissing,
    allCollected: mMissing.length === 0 && hMissing.length === 0,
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
export function toggleGreekAfterM7() {
  // Deshabilitado por regla estricta: los trajes de dioses griegos son exclusivos de la Misión 7.
  return false;
}

// ============================================================================
// FUNCIÓN CENTRALIZADA ÚNICA DE VESTIMENTA (REGLA ESTRICTA E INVIOLABLE):
// Solo devuelve traje griego si y solo si Number(missionId) === 7 (o 'm7') y
// el flag de disfraz está activo. En TODOS los demás niveles, lugares, mapa,
// Mudanza, Refugio Patitas, Nivel de Navidad y Epílogo fuerza *_casual.
// ============================================================================
export function isMissionSevenId(missionId) {
  if (missionId === 7 || missionId === '7' || missionId === 'm7') return true;
  if (typeof missionId === 'number') return Number(missionId) === 7;
  return false;
}

export function resolveCharacterOutfit(character, missionId = state.activeMissionId, st = state) {
  const isMatias = character === 'matias' || character === 'm' || character === 'mp';
  if (isMissionSevenId(missionId)) {
    if (isMatias && st?.matiasDressedGreek) return 'matias_dios_griego';
    if (!isMatias && st?.hannahDressedGreek) return 'hannah_diosa_griega';
  }
  return isMatias ? 'matias_casual' : 'hannah_casual';
}

export function clearGreekOutfitsOutsideM7(missionId) {
  if (!isMissionSevenId(missionId) && (state.matiasDressedGreek || state.hannahDressedGreek)) {
    state.matiasDressedGreek = false;
    state.hannahDressedGreek = false;
    save();
    emit('greek-update', { who: 'both' });
  }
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
