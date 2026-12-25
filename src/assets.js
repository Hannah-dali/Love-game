// Gestor HD de assets: carga todos los fondos reales (mapa, el_atardecer, facultad,
// plaza_costanera, calle_noche, kiosco, hogar, refugio), sprites (matias_casual,
// hannah_casual, matias_dios_griego, hannah_diosa_griega, gato_suki, npcs) y todos
// los sprites recortados de ítems, muebles, HUD y escenas de pareja.

import { CONFIG } from './data/config.js';
import { SPRITE_META, NPC_META } from './data/spritesMeta.js';

const store = {
  fondos: {},
  sprites: {},
  portraits: {},
  itemsReales: {},
  prendasGriegas: {},
  fotos: {},
};

export function todayStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function loadImg(src) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = encodeURI(src);
  });
}

export async function loadAssets(onProgress = () => {}) {
  const jobs = [];
  const track = (promise, cb) => jobs.push(promise.then(cb));

  // 1. Fondos reales
  for (const [key, val] of Object.entries(CONFIG.fondos)) {
    if (typeof val === 'string') {
      track(loadImg(val), (i) => { if (i) store.fondos[key] = i; });
    }
  }
  track(loadImg(CONFIG.fondos.delDia(todayStr())), (i) => { if (i) store.fondos.hoy = i; });

  // 2. Fotos Polaroid (anillo, suki)
  for (const [key, src] of Object.entries(CONFIG.fotos)) {
    track(loadImg(src), (i) => { if (i) store.fotos[key] = i; });
  }

  // 3. Spritesheets principales (matias_casual, hannah_casual, matias_dios_griego, hannah_diosa_griega, gato_suki, npcs)
  for (const [key, src] of Object.entries(CONFIG.sprites)) {
    track(loadImg(src), (i) => { if (i) store.sprites[key] = i; });
  }

  // 4. Retratos faciales HD
  for (const who of ['matias', 'hannah']) {
    for (const expr of CONFIG.retratos[who]) {
      track(loadImg(`${CONFIG.retratos.carpeta}${who}_${expr}.png`), (i) => {
        if (i) store.portraits[`${who}_${expr}`] = i;
      });
    }
  }
  track(loadImg(CONFIG.retratos.suki), (i) => { if (i) store.portraits.suki = i; });
  track(loadImg(CONFIG.retratos.ramon), (i) => { if (i) store.portraits.ramon = i; });

  // 5. Todos los ítems reales, muebles, HUD y pareja
  for (const [key, src] of Object.entries(CONFIG.itemsReales)) {
    track(loadImg(src), (i) => { if (i) store.itemsReales[key] = i; });
  }

  // 6. Las 8 prendas griegas individuales (ropa_matias y ropa_hannah)
  for (const g of [...CONFIG.vestuarioGriego.matias, ...CONFIG.vestuarioGriego.hannah]) {
    track(loadImg(g.src), (i) => { if (i) store.prendasGriegas[g.id] = i; });
  }

  let done = 0;
  const total = Math.max(1, jobs.length);
  jobs.forEach((j) => j.then(() => onProgress(++done / total)));
  await Promise.all(jobs);
}

export function getBackground(key) {
  return store.fondos[key] || null;
}

export function photoImage(key) {
  if (key === 'hoy') return store.fondos.hoy || store.fondos.atardecer_foto || store.fondos.el_atardecer;
  if (key === 'atardecer') return store.fondos.atardecer_foto || store.fondos.el_atardecer;
  if (key === 'crepusculo') return store.fondos.crepusculo_foto || store.fondos.el_atardecer;
  if (key === 'anillo') return store.fotos.anillo || store.itemsReales.anillo;
  if (key === 'suki') return store.fotos.suki || store.portraits.suki;
  return store.fondos[key] || store.fotos[key] || null;
}

export function photoURL(key) {
  const img = photoImage(key);
  if (!img) return iconURL('foto_polaroid');
  return img instanceof HTMLImageElement ? img.src : img.toDataURL();
}

export function getCharacterSheet(who, isGreek = false, isGala = false) {
  if (who === 'matias') {
    if (isGreek && store.sprites.matias_dios_griego && SPRITE_META.matias_griego) {
      return { img: store.sprites.matias_dios_griego, meta: SPRITE_META.matias_griego, isGreek: true };
    }
    if (isGala && store.sprites.matias_gala && SPRITE_META.matias_gala) {
      return { img: store.sprites.matias_gala, meta: SPRITE_META.matias_gala, isGala: true };
    }
    if (store.sprites.matias_casual && SPRITE_META.matias) {
      return { img: store.sprites.matias_casual, meta: SPRITE_META.matias };
    }
  } else if (who === 'hannah') {
    if (isGreek && store.sprites.hannah_diosa_griega && SPRITE_META.hannah_griego) {
      return { img: store.sprites.hannah_diosa_griega, meta: SPRITE_META.hannah_griego, isGreek: true };
    }
    if (isGala && store.sprites.hannah_gala && SPRITE_META.hannah_gala) {
      return { img: store.sprites.hannah_gala, meta: SPRITE_META.hannah_gala, isGala: true };
    }
    if (store.sprites.hannah_casual && SPRITE_META.hannah) {
      return { img: store.sprites.hannah_casual, meta: SPRITE_META.hannah };
    }
  }
  return null;
}

export function getSukiSheet() {
  if (store.sprites.gato_suki && SPRITE_META.suki) {
    return { img: store.sprites.gato_suki, meta: SPRITE_META.suki };
  }
  return null;
}

export function getNPCSheet() {
  if (store.sprites.npcs && NPC_META) {
    return { img: store.sprites.npcs, meta: NPC_META };
  }
  return null;
}

export function portraitURL(who, expr = 'neutral', isGreek = false, isGala = false) {
  if (who === 'suki') return store.portraits.suki ? store.portraits.suki.src : iconURL('kit_suki');
  if (who === 'ramon') return store.portraits.ramon ? store.portraits.ramon.src : iconURL('camion_fletes');
  if (isGreek && ['griego', 'feliz', 'complice', 'neutral'].includes(expr)) {
    const gk = `${who}_griego`;
    if (store.portraits[gk]) return store.portraits[gk].src;
  }
  if (isGala && ['feliz', 'complice', 'neutral', 'risa', 'guino'].includes(expr)) {
    const gal = `${who}_gala`;
    if (store.portraits[gal]) return store.portraits[gal].src;
  }
  const k = `${who}_${expr}`;
  if (store.portraits[k]) return store.portraits[k].src;
  if (store.portraits[`${who}_neutral`]) return store.portraits[`${who}_neutral`].src;
  return iconURL('heart');
}

export function realItemImage(key) {
  return store.itemsReales[key] || store.prendasGriegas[key] || null;
}

export function itemVisualImage(itemDef) {
  if (!itemDef) return fallbackBadgeCanvas();
  if (itemDef.greekId && store.prendasGriegas[itemDef.greekId]) return store.prendasGriegas[itemDef.greekId];
  if (itemDef.realImg && store.itemsReales[itemDef.realImg]) return store.itemsReales[itemDef.realImg];
  if (itemDef.portraitImg && store.portraits[itemDef.portraitImg]) return store.portraits[itemDef.portraitImg];
  if (itemDef.icon && store.itemsReales[itemDef.icon]) return store.itemsReales[itemDef.icon];
  return iconCanvas(itemDef.icon || 'star');
}

export function itemVisualURL(itemDef) {
  const img = itemVisualImage(itemDef);
  return img instanceof HTMLImageElement ? img.src : img.toDataURL();
}

// Mapa directo de nombres de íconos UI/juego hacia los sprites reales recortados
const ICON_TO_REAL = {
  celular: 'celular',
  foto: 'foto_polaroid',
  foto_polaroid: 'foto_polaroid',
  apuntes_tp: 'hoja_tp',
  papel: 'papel_blanco',
  libro: 'cuaderno_apuntes',
  lapicera: 'lapicera',
  contacto: 'agenda_contacto',
  mapa_item: 'mapa_doblado',
  sol: 'cartel_40c',
  manta: 'manta_picnic',
  manta_picnic: 'manta_picnic',
  mate: 'mate',
  carta: 'carta',
  chipitas: 'chipitas',
  comida: 'chipitas',
  chocolates: 'chocolates',
  choco_amargo: 'choco_amargo',
  bombones_licor: 'bombones_licor',
  camion: 'camion_fletes',
  camion_fletes: 'camion_fletes',
  cama: 'cama',
  mesa: 'mesa',
  lampara: 'lampara',
  cuadro: 'cuadro',
  kit_gato: 'suki_comedero',
  kit_suki: 'suki_comedero',
  agua_gato: 'suki_agua',
  camita_gato: 'suki_camita',
  anillo: 'anillo',
  sobre: 'sobres_negros',
  sobres_negros: 'sobres_negros',
  heart: 'corazon_lleno',
  heart_empty: 'corazon_vacio',
  heart_broken: 'corazon_roto',
  bag: 'hud_bag',
  album: 'hud_album',
  phone: 'hud_phone',
  puzzle: 'hud_puzzle',
  sound_on: 'hud_sound_on',
  sound_off: 'hud_sound_off',
  gear: 'hud_gear',
  star: 'corazon_lleno',
};

let fbCanvas = null;
function fallbackBadgeCanvas() {
  if (fbCanvas) return fbCanvas;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ecc978';
  x.beginPath(); x.arc(32, 32, 22, 0, Math.PI * 2); x.fill();
  fbCanvas = c;
  return c;
}

export function iconCanvas(id) {
  const realKey = ICON_TO_REAL[id] || id;
  if (store.itemsReales[realKey]) return store.itemsReales[realKey];
  if (store.prendasGriegas[realKey]) return store.prendasGriegas[realKey];
  return fallbackBadgeCanvas();
}

export function iconURL(id) {
  const realKey = ICON_TO_REAL[id] || id;
  if (store.itemsReales[realKey]) return store.itemsReales[realKey].src;
  if (store.prendasGriegas[realKey]) return store.prendasGriegas[realKey].src;
  return fallbackBadgeCanvas().toDataURL();
}
