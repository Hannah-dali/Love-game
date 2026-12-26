// Gestor HD de assets: carga todos los fondos reales (mapa, el_atardecer, facultad,
// plaza_costanera, calle_noche, kiosco, hogar, refugio), sprites (matias_casual,
// hannah_casual, matias_dios_griego, hannah_diosa_griega, gato_suki, npcs) y todos
// los sprites recortados de ítems, muebles, HUD y escenas de pareja.

import { CONFIG } from './data/config.js?v=9';
import { SPRITE_META, NPC_META } from './data/spritesMeta.js?v=9';

// Constantes centralizadas fáciles de reemplazar (rutas reales verificadas en disco + slot opcional para Hannah sentada)
export const SPECIAL_ASSETS = {
  postal_navidena: CONFIG.fondos.postal_navidena || 'assets/fondos/Postal de navidad.jpeg',
  hannah_sentada_triste: CONFIG.sprites.hannah_sentada_triste || null,
  foto_final_1: CONFIG.fotos.foto_final_1 || 'assets/fotos/polaroids/Fotofinal1.jpeg',
  foto_final_2: CONFIG.fotos.foto_final_2 || 'assets/fotos/polaroids/Fotofinal2.jpeg',
};
export const POSTAL_NAVIDENA_SRC = SPECIAL_ASSETS.postal_navidena;

// Singleton global compartido: evita instancias vacías si el navegador resuelve distintos query strings
const store = (globalThis.__CMH_ASSET_STORE__ ||= {
  loaded: false,
  fondos: {},
  sprites: {},
  portraits: {},
  itemsReales: {},
  prendasGriegas: {},
  hojasObstaculos: {},
  fotos: {},
});

const loggedAssetErrors = new Set();
function logAssetErrorOnce(key, msg, detail = '') {
  if (loggedAssetErrors.has(key)) return;
  loggedAssetErrors.add(key);
  console.error(msg, detail);
}

export function isAssetsLoaded() {
  return !!store.loaded;
}

export function todayStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function loadImg(src) {
  return new Promise((res) => {
    if (!src || typeof src !== 'string') {
      logAssetErrorOnce(`bad:${src}`, '[assets] Ruta de imagen inválida:', src);
      res(null);
      return;
    }
    let settled = false;
    const img = new Image();
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      res(val);
    };
    const timer = setTimeout(() => {
      logAssetErrorOnce(`timeout:${src}`, '[assets] Tiempo agotado cargando imagen (no bloquea el resto):', src);
      finish(null);
    }, 12000);
    img.onload = () => {
      const ok = (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0;
      if (!ok) {
        logAssetErrorOnce(`empty:${src}`, '[assets] Imagen con dimensiones 0×0:', src);
        finish(null);
        return;
      }
      finish(img);
    };
    img.onerror = () => {
      logAssetErrorOnce(`err:${src}`, '[assets] No se pudo cargar la imagen (404 o formato inválido):', src);
      finish(null);
    };
    img.src = encodeURI(src);
  });
}

export async function loadAssets(onProgress = () => {}) {
  const jobs = [];
  const track = (promise, cb) => jobs.push(
    promise
      .then((img) => { try { cb(img); } catch (e) { console.error('[assets] Error registrando asset:', e); } })
      .catch((e) => { console.error('[assets] Fallo inesperado en carga de asset:', e); }),
  );

  // 1. Fondos reales existentes en disco (sin carga dinámica por fecha inexistente)
  for (const [key, val] of Object.entries(CONFIG.fondos)) {
    if (typeof val === 'string') {
      track(loadImg(val), (i) => { if (i) store.fondos[key] = i; });
    }
  }

  // 2. Fotos Polaroid (anillo, suki)
  for (const [key, src] of Object.entries(CONFIG.fotos)) {
    track(loadImg(src), (i) => { if (i) store.fotos[key] = i; });
  }

  // 3. Spritesheets principales (matias_casual, hannah_casual, matias_dios_griego, hannah_diosa_griega, gato_suki, npcs)
  for (const [key, src] of Object.entries(CONFIG.sprites)) {
    if (typeof src === 'string' && src.length > 0) {
      track(loadImg(src), (i) => { if (i) store.sprites[key] = i; });
    }
  }
  if (typeof SPECIAL_ASSETS.hannah_sentada_triste === 'string' && SPECIAL_ASSETS.hannah_sentada_triste.length > 0 && !CONFIG.sprites.hannah_sentada_triste) {
    track(loadImg(SPECIAL_ASSETS.hannah_sentada_triste), (i) => { if (i) store.sprites.hannah_sentada_triste = i; });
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

  // 7. Hojas transparentes de cajas y obstáculos (Mudanza, Misión 9 y Misión 11)
  for (const [key, src] of Object.entries(CONFIG.hojasObstaculos || {})) {
    track(loadImg(src), (i) => { if (i) store.hojasObstaculos[key] = i; });
  }

  let done = 0;
  const total = Math.max(1, jobs.length);
  jobs.forEach((j) => j.then(() => onProgress(++done / total)));
  await Promise.allSettled(jobs);
  store.loaded = true;
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('cmh:assets-loaded'));
  }
}

export function getBackground(key) {
  return store.fondos[key] || null;
}

export function photoImage(key) {
  if (key === 'hoy' || key === 'atardecer') return store.fondos.el_atardecer || store.fondos.atardecer_foto || null;
  if (key === 'crepusculo') return store.fondos.crepusculo_foto || store.fondos.el_atardecer || null;
  if (key === 'anillo') return store.fotos.anillo || store.itemsReales.anillo || null;
  if (key === 'suki') return store.fotos.suki || store.portraits.suki || null;
  return store.fondos[key] || store.fotos[key] || null;
}

export function photoURL(key) {
  const img = photoImage(key);
  if (!img) return iconURL('foto_polaroid');
  return img instanceof HTMLImageElement ? img.src : img.toDataURL();
}

export function getCharacterSheet(who, outfitKey = null) {
  if (who === 'matias') {
    if (outfitKey === 'matias_dios_griego' && store.sprites.matias_dios_griego && SPRITE_META.matias_griego) {
      return { img: store.sprites.matias_dios_griego, meta: SPRITE_META.matias_griego, isGreek: true };
    }
    if (store.sprites.matias_casual && SPRITE_META.matias) {
      return { img: store.sprites.matias_casual, meta: SPRITE_META.matias };
    }
  } else if (who === 'hannah') {
    if (outfitKey === 'hannah_diosa_griega' && store.sprites.hannah_diosa_griega && SPRITE_META.hannah_griego) {
      return { img: store.sprites.hannah_diosa_griega, meta: SPRITE_META.hannah_griego, isGreek: true };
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

export function portraitURL(who, expr = 'neutral', isGreek = false) {
  if (who === 'suki') return store.portraits.suki ? store.portraits.suki.src : iconURL('kit_suki');
  if (who === 'ramon') return store.portraits.ramon ? store.portraits.ramon.src : iconURL('camion_fletes');
  if (isGreek && ['griego', 'feliz', 'complice', 'neutral'].includes(expr)) {
    const gk = `${who}_griego`;
    if (store.portraits[gk]) return store.portraits[gk].src;
  }
  const k = `${who}_${expr}`;
  if (store.portraits[k]) return store.portraits[k].src;
  if (store.portraits[`${who}_neutral`]) return store.portraits[`${who}_neutral`].src;
  if (store.loaded) {
    logAssetErrorOnce(`portrait:${who}:${expr}`, `[assets] Retrato no disponible: ${who}_${expr}`);
  }
  return iconURL('heart');
}

export function realItemImage(key) {
  return store.itemsReales[key] || store.prendasGriegas[key] || null;
}

export function isRealItemLoaded(key) {
  const img = store.itemsReales[key] || store.prendasGriegas[key];
  return !!(img && (img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0);
}

export function getObstacleSprite(sheetKey, spriteKey) {
  const img = store.hojasObstaculos[sheetKey];
  const rect = CONFIG.obstaculosRects?.[sheetKey]?.[spriteKey];
  if (!img || !rect || (img.naturalWidth || img.width) <= 0) return null;
  const [sx, sy, sw, sh] = rect;
  if (sw <= 0 || sh <= 0) return null;
  return { img, sx, sy, sw, sh };
}

export function getShelterCatFrame(colorId, frameIdx = 0) {
  const img = store.hojasObstaculos.gatitos;
  const frames = CONFIG.gatitosRefugioFrames?.[colorId];
  if (!img || !frames || !frames.length || (img.naturalWidth || img.width) <= 0) return null;
  const [sx, sy, sw, sh] = frames[Math.abs(Math.floor(frameIdx)) % frames.length];
  return sw > 0 && sh > 0 ? { img, sx, sy, sw, sh } : null;
}

export function getPettingCatFrame(colorId, frameIdx = 0) {
  const img = store.hojasObstaculos.caricias;
  const frames = CONFIG.cariciasFrames?.[colorId];
  if (!img || !frames || !frames.length || (img.naturalWidth || img.width) <= 0) return null;
  const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(frameIdx)));
  const [sx, sy, sw, sh] = frames[idx];
  return sw > 0 && sh > 0 ? { img, sx, sy, sw, sh } : null;
}

export function getPostalImage() {
  return store.fondos.postal_navidena || null;
}

export function getSeatedSadHannahSprite() {
  return store.sprites.hannah_sentada_triste || null;
}

export function getEpiloguePhoto(key) {
  const src = SPECIAL_ASSETS[key] || CONFIG.fotos[key] || '';
  return { img: store.fotos[key] || null, src };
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
  if (store.loaded) {
    logAssetErrorOnce(`icon:${id}`, `[assets] Ícono no encontrado en store: ${id} (${realKey})`);
  }
  return fallbackBadgeCanvas();
}

export function iconURL(id) {
  const realKey = ICON_TO_REAL[id] || id;
  if (store.itemsReales[realKey]) return store.itemsReales[realKey].src;
  if (store.prendasGriegas[realKey]) return store.prendasGriegas[realKey].src;
  if (store.loaded) {
    logAssetErrorOnce(`iconURL:${id}`, `[assets] URL de ícono no encontrada en store: ${id} (${realKey})`);
  }
  return fallbackBadgeCanvas().toDataURL();
}
