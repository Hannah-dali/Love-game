// ============================================================================
// Renderizador HD 1280×720 con window.devicePixelRatio.
// Integra el 100% de los fondos reales (mapa, el_atardecer, facultad,
// plaza_costanera, calle_noche, kiosco, hogar, refugio, barrio) y dibuja
// con sus sprites reales los muebles en Hogar, manta+mate en Picnic 40°C,
// escritorio en La Carta, Camión Fletes Don Ramón, Suki, NPCs y Pareja.
// ============================================================================

import {
  getBackground, getCharacterSheet, getSukiSheet, getNPCSheet,
  itemVisualImage, realItemImage, isRealItemLoaded, getObstacleSprite,
  getShelterCatFrame, getPettingCatFrame, getSeatedSadHannahSprite, iconCanvas,
} from './assets.js?v=9';
import { ITEMS, resolveCharacterOutfit } from './state.js?v=9';

export const W = 1280;
export const H = 720;
export const GROUND = 636;

// Escala global canónica uniforme en todo el juego (referenciada al lienzo lógico 1280×720,
// 100% independiente de las dimensiones naturales de cada imagen de fondo)
export const CHARACTER_SCALE = {
  MATIAS_HEIGHT: 158,
  HANNAH_HEIGHT: 150,
  NPC_HEIGHT: 156,
  CAT_HEIGHT: 64,
  COUPLE_STAND_HEIGHT: 162,
  COUPLE_SIT_HEIGHT: 138,
};

const VALID_OUTFIT_KEYS = new Set([
  'matias_casual',
  'matias_dios_griego',
  'hannah_casual',
  'hannah_diosa_griega',
]);

const loggedRenderErrors = new Set();
function logRenderErrorOnce(key, msg, detail = '') {
  if (loggedRenderErrors.has(key)) return;
  loggedRenderErrors.add(key);
  console.error(msg, detail);
}

function safePositive(val, fallback) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function isDrawableImg(img) {
  if (!img) return false;
  const w = Number(img.naturalWidth || img.width || 0);
  const h = Number(img.naturalHeight || img.height || 0);
  return Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0;
}

function safeResolveOutfit(who, missionId) {
  const fallback = who === 'hannah' ? 'hannah_casual' : 'matias_casual';
  const isM7 = missionId === 7 || missionId === '7' || missionId === 'm7';
  if (!isM7) return fallback;
  const key = resolveCharacterOutfit(who, missionId);
  return VALID_OUTFIT_KEYS.has(key) ? key : fallback;
}
// Plano real del césped en Misión 4 (Pincinc.png con alignY = 0.5)
export const PICNIC_ANCHOR_Y = 602;
export const PICNIC_MANTA_BOTTOM = PICNIC_ANCHOR_Y + 20; // 622px
export const PICNIC_COUPLE_Y_OFFSET = (GROUND + 6) - (PICNIC_ANCHOR_Y - 2); // 42px

// Coordenadas exactas alineadas con las ilustraciones reales de cada fondo
export const SPOTS = {
  // El_atardecer.jpeg (1280×720 1:1): aparato izq x=435, mirador central x=585, banco de madera x=855
  el_atardecer: { inicio: 135, arcoIzq: 235, aparatoIzq: 435, miradorCentro: 590, escritorio: 660, bancoPlaza: 855, aparatoDer: 1015, arcoDer: 1140, ancho: 1280 },
  // Universidad.png (panorámico 1960×720)
  facultad: { inicio: 150, bancoIzq: 310, farolIzq: 485, centro: 980, bancoDer: 1380, farolDer: 1590, cartelera: 1780, ancho: 1960 },
  // Calle urbana al atardecer pixel art.png (panorámico 1860×720)
  barrio: { inicio: 150, casa_matias: 300, arbolCentro: 760, casa_hannah: 1110, banco: 1310, farol: 1595, camion: 1620, ancho: 1860 },
  // Parque Pixelado al Atardecer.png / Pincinc.png (panorámico 1920×720)
  plaza_costanera: { inicio: 150, bancoIzq: 280, farolIzq: 380, mantaPicnic: 820, fuente: 680, bancoDer: 1340, glorieta: 1630, ancho: 1920 },
  // Calle_noche.jpeg (1280×720 1:1): farol izq x=325, guirnaldas centro x=700, farol der x=1080
  calle_noche: { inicio: 140, farolIzq: 325, posta1: 490, guirnaldas: 700, posta2: 885, farolDer: 1080, ancho: 1280 },
  // primer-beso.jpeg (1280×720 1:1): lámpara izq x=92, biblioteca x=200, mesa/ventana x=640, planta der x=985, puerta x=1140
  primer_beso: { inicio: 260, lampara: 95, biblioteca: 205, ventana: 640, mesa: 640, planta: 985, puerta: 1140, ancho: 1280 },
  // Hannah_enojada.jpeg (1280×720 1:1): pava cocina izq x=180, ventana lluvia x=640, mesa ratona x=855, sillón x=995
  hannah_enojada: { inicio: 420, pava: 185, ventana: 640, mesaRatona: 858, sillon: 995, ancho: 1280 },
  // Mudansa.jpeg (1280×720 loopable): vereda amplia, puerta edificio x=760, calle camión x=1045
  mudanza_calle: { inicio: 240, puertaEdificio: 760, camionCalle: 1045, ancho: 1280 },
  // Fondo navideño.jpeg (1280×720 loopable): living navideño con árbol, guirnaldas y ventana nocturna
  navidad_depto: { inicio: 340, arbol: 380, cama: 600, mesa: 775, puerta: 1110, ancho: 1280 },
  // Kiosco.jpeg (1280×720 1:1): mostrador x=610, farol der x=1195
  kiosco: { inicio: 150, pizarra: 245, mostrador: 615, farol: 1180, ancho: 1280 },
  // Hogar.jpeg (1280×720 1:1): pared libre izq x=242, alfombra centro x=575, puerta der x=1160
  hogar: { inicio: 1060, rinconSuki: 280, cama: 570, mesa: 805, lampara: 945, puerta: 1150, ancho: 1280 },
  // refugio.jpeg (1280×720 1:1): 5 gatitos de colores sobre el piso de madera + Sofi en recepción x=1120
  refugio: { inicio: 175, naranja: 340, siames: 480, suki: 650, calico: 805, gris: 955, recepcion: 1120, patioGatos: 650, ancho: 1280 },
};

function createOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  return [c, x];
}

function drawCover(ctx, img, dx, dy, dw, dh, alignY = 0.5) {
  if (!isDrawableImg(img) || !(dw > 0) || !(dh > 0)) return;
  const iw = safePositive(img.naturalWidth || img.width, dw);
  const ih = safePositive(img.naturalHeight || img.height, dh);
  const scale = Math.max(dw / iw, dh / ih);
  if (!Number.isFinite(scale) || scale <= 0) return;
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = Math.max(0, (iw - sw) * 0.5);
  const sy = Math.max(0, (ih - sh) * alignY);
  ctx.save();
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  } catch (err) {
    logRenderErrorOnce(`cover:${img.src || 'canvas'}`, '[renderer] Error al dibujar fondo cover:', err);
  } finally {
    ctx.restore();
  }
}

function drawPropScaled(ctx, img, centerX, bottomY, maxW, maxH) {
  if (!isDrawableImg(img)) return;
  const iw = safePositive(img.naturalWidth || img.width, 64);
  const ih = safePositive(img.naturalHeight || img.height, 64);
  const sc = Math.min(safePositive(maxW, 64) / iw, safePositive(maxH, 64) / ih);
  const dw = iw * sc;
  const dh = ih * sc;
  if (!Number.isFinite(dw) || !Number.isFinite(dh) || dw <= 0 || dh <= 0) return;
  try {
    ctx.drawImage(img, centerX - dw / 2, bottomY - dh, dw, dh);
  } catch (err) {
    logRenderErrorOnce(`prop:${img.src || 'canvas'}`, '[renderer] Error al dibujar prop en escena:', err);
  }
}

// ---------- Construcción de escenarios con los fondos reales ----------
export function buildLocation(loc, time = 'tarde', opts = {}) {
  const width = SPOTS[loc]?.ancho || W;
  const [c, x] = createOffscreen(width, H);
  const L = { loc, time, width, canvas: c, lamps: [] };

  let bg = null;
  let alignY = 0.55;
  if (loc === 'el_atardecer') {
    bg = getBackground('el_atardecer');
    alignY = 0.5;
  } else if (loc === 'facultad') {
    bg = getBackground('facultad');
    alignY = 0.55;
    L.lamps.push({ x: 485, y: 420, lit: true }, { x: 1590, y: 420, lit: true });
  } else if (loc === 'barrio') {
    bg = null;
    L.lamps.push({ x: SPOTS.barrio.farol, y: 345, lit: true });
  } else if (loc === 'plaza_costanera') {
    bg = time === 'verano40' ? (getBackground('plaza_picnic') || getBackground('plaza_costanera')) : getBackground('plaza_costanera');
    alignY = time === 'verano40' ? 0.5 : 0.55;
    if (time !== 'verano40') {
      L.lamps.push({ x: 380, y: 405, lit: true }, { x: 1810, y: 405, lit: true });
    }
  } else if (loc === 'calle_noche') {
    bg = getBackground('calle_noche');
    alignY = 0.5;
    const fLit = opts.faroles || {};
    L.lamps.push(
      { x: 325, y: 265, lit: fLit.f1 ?? true },
      { x: 1080, y: 265, lit: fLit.f2 ?? true },
    );
  } else if (loc === 'primer_beso') {
    bg = getBackground('primer_beso');
    if (!bg) {
      console.error('[renderer] No se encontró el fondo primer_beso (assets/fondos/primer-beso.jpeg).');
    }
    alignY = 0.5;
    L.lamps.push(
      { x: 76, y: 385, lit: true },
      { x: 640, y: 265, lit: !opts.luzTenue },
    );
  } else if (loc === 'hannah_enojada') {
    bg = getBackground('hannah_enojada');
    alignY = 0.5;
    L.lamps.push({ x: 1005, y: 315, lit: true });
  } else if (loc === 'mudanza_calle') {
    bg = getBackground('mudanza_calle');
    alignY = 0.5;
    L.lamps.push({ x: 135, y: 375, lit: true });
  } else if (loc === 'navidad_depto') {
    bg = getBackground('navidad_depto');
    alignY = 0.5;
    L.lamps.push({ x: 380, y: 420, lit: true }, { x: 820, y: 430, lit: true });
  } else if (loc === 'kiosco') {
    bg = getBackground('kiosco');
    alignY = 0.5;
    L.lamps.push({ x: 1188, y: 150, lit: true });
  } else if (loc === 'hogar') {
    bg = getBackground('hogar');
    alignY = 0.5;
  } else if (loc === 'refugio') {
    bg = getBackground('refugio');
    alignY = 0.5;
  }

  if (bg) {
    drawCover(x, bg, 0, 0, width, H, alignY);
  } else if (loc === 'barrio') {
    // Vereda residencial coherente con casas, puertas, árbol, banco y farol sobre cielo de atardecer real
    const neon = getBackground('atardecer_neon');
    if (neon) drawCover(x, neon, 0, 0, width, GROUND, 0.45);
    else {
      const g = x.createLinearGradient(0, 0, 0, GROUND);
      g.addColorStop(0, '#443878'); g.addColorStop(1, '#e88b68');
      x.fillStyle = g; x.fillRect(0, 0, width, GROUND);
    }
    const houses = [
      { x: 70, w: 360, h: 255, col: '#7d689c', doorX: SPOTS.barrio.casa_matias },
      { x: 460, w: 380, h: 275, col: '#697fa3' },
      { x: 875, w: 395, h: 290, col: '#9e7889', doorX: SPOTS.barrio.casa_hannah },
      { x: 1300, w: 480, h: 250, col: '#768f84' },
    ];
    for (const hs of houses) {
      x.fillStyle = hs.col;
      x.fillRect(hs.x, GROUND - hs.h, hs.w, hs.h);
      x.fillStyle = '#362a48';
      x.fillRect(hs.x - 6, GROUND - hs.h - 12, hs.w + 12, 12);
      for (let wx = hs.x + 36; wx < hs.x + hs.w - 105; wx += 88) {
        x.fillStyle = '#ffe5a3';
        x.fillRect(wx, GROUND - hs.h + 48, 46, 58);
      }
      if (hs.doorX) {
        x.fillStyle = '#4a3244';
        x.fillRect(hs.doorX - 26, GROUND - 116, 52, 106);
        x.fillStyle = '#ecc978';
        x.beginPath(); x.arc(hs.doorX + 16, GROUND - 60, 4, 0, Math.PI * 2); x.fill();
      }
    }
    // Árbol central, banco de madera, farol y vereda
    x.fillStyle = '#442f33'; x.fillRect(SPOTS.barrio.arbolCentro - 12, GROUND - 125, 24, 118);
    x.fillStyle = '#365e54';
    [[-34, -130, 44], [32, -126, 42], [0, -160, 52]].forEach(([ox, oy, r]) => {
      x.beginPath(); x.arc(SPOTS.barrio.arbolCentro + ox, GROUND + oy, r, 0, Math.PI * 2); x.fill();
    });
    // Banco
    const bx = SPOTS.barrio.banco;
    x.fillStyle = '#2d2740'; x.fillRect(bx - 54, GROUND - 40, 8, 34); x.fillRect(bx + 46, GROUND - 40, 8, 34);
    x.fillStyle = '#a87048'; x.fillRect(bx - 64, GROUND - 62, 128, 10); x.fillRect(bx - 64, GROUND - 46, 128, 10);
    x.fillStyle = '#bf8358'; x.fillRect(bx - 68, GROUND - 34, 136, 10);
    // Farol
    const fx = SPOTS.barrio.farol;
    x.fillStyle = '#29233b'; x.fillRect(fx - 5, GROUND - 265, 10, 260);
    x.fillStyle = '#ffe8a6'; x.fillRect(fx - 15, GROUND - 290, 30, 24);
    // Vereda
    x.fillStyle = '#7e7094'; x.fillRect(0, GROUND - 10, width, 10);
    x.fillStyle = '#534768'; x.fillRect(0, GROUND, width, H - GROUND);
  } else {
    logRenderErrorOnce(`bg:${loc}`, `[renderer] Fondo no disponible al construir la escena "${loc}". Usando respaldo.`);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a2248'); g.addColorStop(1, '#1a1530');
    x.fillStyle = g; x.fillRect(0, 0, width, H);
  }

  // Ajustes sutiles de atmósfera nocturna o lluvia sobre el parque
  if (loc === 'plaza_costanera' && time === 'noche') {
    x.fillStyle = 'rgba(14, 16, 46, 0.42)';
    x.fillRect(0, 0, width, H);
  } else if (loc === 'plaza_costanera' && time === 'lluvia') {
    x.fillStyle = 'rgba(34, 42, 68, 0.45)';
    x.fillRect(0, 0, width, H);
  } else if (loc === 'el_atardecer' && time === 'noche') {
    x.fillStyle = 'rgba(12, 14, 40, 0.34)';
    x.fillRect(0, 0, width, H);
  }

  // Props reales superpuestos según el estado de cada misión:
  // 1. Misión 4: Manta extendida + sombras de contacto + mate sobre el plano real del césped
  if (loc === 'plaza_costanera' && opts.picnicColocado) {
    const mx = SPOTS.plaza_costanera.mantaPicnic;
    x.save();
    x.fillStyle = 'rgba(18, 28, 16, 0.28)';
    x.beginPath(); x.ellipse(mx, PICNIC_ANCHOR_Y + 8, 150, 22, 0, 0, Math.PI * 2); x.fill();
    x.restore();
    drawPropScaled(x, realItemImage('manta_extendida'), mx, PICNIC_MANTA_BOTTOM, 308, 112);
    if (opts.mateColocado) {
      x.save();
      x.fillStyle = 'rgba(20, 14, 24, 0.26)';
      x.beginPath(); x.ellipse(mx + 76, PICNIC_ANCHOR_Y - 5, 26, 9, 0, 0, Math.PI * 2); x.fill();
      x.restore();
      drawPropScaled(x, realItemImage('mate'), mx + 76, PICNIC_ANCHOR_Y - 4, 64, 64);
    }
  }

  // 2. Misión 6: Escritorio real en El Atardecer para redactar la carta
  if (loc === 'el_atardecer' && opts.escritorio) {
    drawPropScaled(x, realItemImage('escritorio'), SPOTS.el_atardecer.escritorio, GROUND + 4, 190, 135);
  }

  // 2b. Misión 10 (primer-beso.jpeg): cortinas cerradas y luz tenue acogedora
  if (loc === 'primer_beso') {
    if (opts.cortinasCerradas) {
      x.save();
      const cg = x.createLinearGradient(0, 175, 0, 465);
      cg.addColorStop(0, 'rgba(232, 215, 198, 0.96)');
      cg.addColorStop(1, 'rgba(206, 186, 172, 0.96)');
      x.fillStyle = cg;
      x.fillRect(422, 182, 436, 270);
      // Pliegues suaves de la cortina cerrada
      x.strokeStyle = 'rgba(130, 108, 102, 0.28)';
      x.lineWidth = 3;
      for (let px = 456; px < 846; px += 44) {
        x.beginPath();
        x.moveTo(px, 184);
        x.lineTo(px, 450);
        x.stroke();
      }
      x.restore();
    }
    if (opts.luzTenue) {
      x.fillStyle = 'rgba(24, 16, 40, 0.28)';
      x.fillRect(0, 0, width, H);
    }
  }

  // 2c. Hannah enojada (Hannah_enojada.jpeg): mate y chipitas apoyados sobre la mesa ratona real
  if (loc === 'hannah_enojada' && opts.mesaServida) {
    drawPropScaled(x, realItemImage('mate'), SPOTS.hannah_enojada.mesaRatona - 24, 548, 56, 56);
    drawPropScaled(x, realItemImage('chipitas'), SPOTS.hannah_enojada.mesaRatona + 30, 548, 54, 54);
  }

  // 3. Hogar: Muebles reales instalados tras la mudanza + rincón de Suki (sin tapar ventana ni repisa)
  if (loc === 'hogar') {
    if (opts.amueblado) {
      drawPropScaled(x, realItemImage('cuadro'), 242, 395, 110, 110);
      drawPropScaled(x, realItemImage('cama'), SPOTS.hogar.cama, GROUND - 6, 230, 200);
      drawPropScaled(x, realItemImage('mesa'), SPOTS.hogar.mesa, GROUND - 6, 170, 132);
      drawPropScaled(x, realItemImage('mate'), SPOTS.hogar.mesa + 18, GROUND - 115, 54, 54);
      drawPropScaled(x, realItemImage('lampara'), SPOTS.hogar.lampara, GROUND - 6, 92, 210);
      L.lamps.push({ x: SPOTS.hogar.lampara, y: GROUND - 188, lit: true });
    }
    if (opts.rincon) {
      const rx = SPOTS.hogar.rinconSuki;
      if (opts.rincon.camita) drawPropScaled(x, realItemImage('suki_camita'), rx - 60, GROUND + 4, 130, 82);
      if (opts.rincon.comedero) drawPropScaled(x, realItemImage('suki_comedero'), rx + 30, GROUND + 2, 72, 52);
      if (opts.rincon.agua) drawPropScaled(x, realItemImage('suki_agua'), rx + 98, GROUND + 2, 68, 50);
    }
  }

  return L;
}

// ---------- Camión real "Fletes Don Ramón" ----------
export function drawTruck(x, X, baseY) {
  const truckImg = realItemImage('camion_fletes');
  if (truckImg) {
    drawPropScaled(x, truckImg, X, baseY + 6, 370, 230);
    return;
  }
  x.fillStyle = '#f3ead8';
  x.fillRect(X - 150, baseY - 130, 240, 110);
}

// ---------- Personajes HD con escala canónica fija y resolver único de vestimenta ----------
export function drawChar(x, who, X, feetY, o = {}) {
  if (!Number.isFinite(X) || !Number.isFinite(feetY)) return;
  const canonicalH = safePositive(
    who === 'hannah' ? CHARACTER_SCALE.HANNAH_HEIGHT : CHARACTER_SCALE.MATIAS_HEIGHT,
    154,
  );
  const scale = safePositive(o.scale, 1);
  const targetH = canonicalH * scale;
  const alpha = o.alpha != null && Number.isFinite(Number(o.alpha))
    ? Math.max(0, Math.min(1, Number(o.alpha)))
    : 1;

  // Si existe un sprite dedicado de Hannah sentada triste en assets.js, usarlo a escala canónica sin recortar
  if (who === 'hannah' && o.seatedSad) {
    const seatedImg = getSeatedSadHannahSprite();
    if (isDrawableImg(seatedImg)) {
      const iw = safePositive(seatedImg.naturalWidth || seatedImg.width, 140);
      const ih = safePositive(seatedImg.naturalHeight || seatedImg.height, 220);
      const drawH = targetH * 0.9;
      const drawW = drawH * (iw / ih);
      x.save();
      try {
        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = 'high';
        x.translate(X, feetY);
        x.globalAlpha = alpha;
        x.fillStyle = 'rgba(10, 8, 20, 0.32)';
        x.beginPath(); x.ellipse(0, -3, 30 * scale, 8 * scale, 0, 0, Math.PI * 2); x.fill();
        if ((o.dir || 1) < 0) x.scale(-1, 1);
        x.drawImage(seatedImg, -drawW / 2, -drawH, drawW, drawH);
      } catch (err) {
        logRenderErrorOnce('drawChar:hannah_sentada', '[renderer] Error dibujando hannah_sentada_triste:', err);
      } finally {
        x.restore();
      }
      return;
    }
  }

  const fallbackKey = who === 'hannah' ? 'hannah_casual' : 'matias_casual';
  const outfitKey = safeResolveOutfit(who, o.missionId);
  const sheet = getCharacterSheet(who, outfitKey) || getCharacterSheet(who, fallbackKey);
  if (!sheet || !isDrawableImg(sheet.img) || !sheet.meta) {
    logRenderErrorOnce(`char:${who}:${outfitKey}`, `[renderer] Sprite de personaje no disponible: ${who} (${outfitKey})`);
    return;
  }
  const m = sheet.meta;
  const frameW = safePositive(m.cellW, 0);
  const frameH = safePositive(m.cellH, 0);
  if (frameW <= 0 || frameH <= 0) {
    logRenderErrorOnce(`meta:${who}`, `[renderer] Dimensiones de fotograma inválidas para ${who}:`, m);
    return;
  }

  const pose = o.pose || 'front';
  let row = 0, frame = 0;
  if (pose === 'walk' && m.rows?.walk) {
    row = m.rows.walk.row || 0;
    frame = Math.floor(Math.max(0, Number(o.frame) || 0)) % Math.max(1, m.rows.walk.frames || 1);
  } else {
    const idleFrames = Math.max(1, m.rows?.idle?.frames || 1);
    row = m.rows?.idle?.row || 0;
    frame = pose === 'side' ? Math.min(5, idleFrames - 1)
      : pose === 'back' ? Math.min(6, idleFrames - 1)
        : pose === 'three' ? Math.min(4, idleFrames - 1)
          : (o.blink ? Math.min(1, idleFrames - 1) : 0);
  }

  // NUNCA recortar frameH artificialmente: siempre se dibuja el cuerpo completo hasta las zapatillas
  const ratio = frameW / frameH;
  const drawW = targetH * ratio;
  const drawH = targetH;
  if (!Number.isFinite(drawW) || !Number.isFinite(drawH) || drawW <= 0 || drawH <= 0) {
    logRenderErrorOnce(`nan:${who}`, `[renderer] Escala inválida calculada para ${who}:`, { drawW, drawH });
    return;
  }
  const flip = (o.dir || 1) < 0 && pose !== 'front' && pose !== 'back';

  x.save();
  try {
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.translate(X, feetY);
    x.globalAlpha = alpha;

    x.fillStyle = 'rgba(10, 8, 20, 0.32)';
    x.beginPath(); x.ellipse(0, -3, 28 * scale, 7 * scale, 0, 0, Math.PI * 2); x.fill();

    if (flip) x.scale(-1, 1);
    x.drawImage(sheet.img, frame * frameW, row * frameH, frameW, frameH, -drawW / 2, -drawH, drawW, drawH);
  } catch (err) {
    logRenderErrorOnce(`drawChar:${who}`, `[renderer] Error dibujando a ${who}:`, err);
  } finally {
    x.restore();
  }
}

// ---------- Gatitos a escala canónica (Suki + 4 colores del Refugio Patitas) ----------
export function drawColoredCat(x, colorId = 'suki', X, feetY, o = {}) {
  const t = o.t || 0;
  const targetH = o.scale ? CHARACTER_SCALE.CAT_HEIGHT * o.scale : CHARACTER_SCALE.CAT_HEIGHT;
  const animSeq = o.walking ? [1, 2, 3, 4] : o.play ? [5, 6, 7, 6] : o.sleep ? [7] : [0, 0, 6, 0];
  const fps = o.walking ? 7.5 : o.play ? 5 : 1.6;
  const fIdx = animSeq[Math.floor(t * fps + Math.abs(X) * 0.01) % animSeq.length];
  const crop = getShelterCatFrame(colorId, fIdx);

  if (!crop && colorId === 'suki') {
    const sheet = getSukiSheet();
    if (sheet) {
      x.save();
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = 'high';
      x.translate(X, feetY);
      x.fillStyle = 'rgba(10, 8, 20, 0.28)';
      x.beginPath(); x.ellipse(0, -2, 22 * (o.scale || 1), 6 * (o.scale || 1), 0, 0, Math.PI * 2); x.fill();
      if ((o.dir || 1) < 0) x.scale(-1, 1);
      const m = sheet.meta;
      const anim = o.sleep ? 'sleep' : o.walking ? 'walk' : o.play ? 'play' : 'idle';
      const rowInfo = m.rows[anim] || m.rows.idle;
      const frame = o.sleep ? rowInfo.frames - 1 : Math.floor(t * (o.walking ? 8 : 3)) % rowInfo.frames;
      const drawW = targetH * (m.cellW / m.cellH);
      x.drawImage(sheet.img, frame * m.cellW, rowInfo.row * m.cellH, m.cellW, m.cellH, -drawW / 2, -targetH, drawW, targetH);
      x.restore();
      return;
    }
  }

  x.save();
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.translate(X, feetY);
  x.fillStyle = 'rgba(10, 8, 20, 0.28)';
  x.beginPath(); x.ellipse(0, -2, 22 * (o.scale || 1), 6 * (o.scale || 1), 0, 0, Math.PI * 2); x.fill();
  if ((o.dir || 1) < 0) x.scale(-1, 1);

  if (crop) {
    const drawW = targetH * (crop.sw / crop.sh);
    x.drawImage(crop.img, crop.sx, crop.sy, crop.sw, crop.sh, -drawW / 2, -targetH, drawW, targetH);
  } else {
    const cols = { naranja: '#e58b42', siames: '#e7d5be', calico: '#f0e6d8', gris: '#8b939c', suki: '#23242c' };
    x.fillStyle = cols[colorId] || '#23242c';
    x.beginPath(); x.ellipse(0, -targetH * 0.36, targetH * 0.36, targetH * 0.28, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(targetH * 0.2, -targetH * 0.66, targetH * 0.22, 0, Math.PI * 2); x.fill();
  }
  x.restore();
}

export function drawCat(x, X, feetY, o = {}) {
  drawColoredCat(x, o.colorId || 'suki', X, feetY, o);
}

// ---------- Animación de 6 fotogramas de Matías agachándose y acariciando al gatito ----------
export function drawPettingSequence(x, colorId, frameIdx, X, feetY) {
  const crop = getPettingCatFrame(colorId || 'suki', frameIdx);
  if (!crop) return false;
  const standRefH = 305;
  const scaleFactor = CHARACTER_SCALE.MATIAS_HEIGHT / standRefH;
  const drawH = crop.sh * scaleFactor;
  const drawW = crop.sw * scaleFactor;
  x.save();
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.translate(X, feetY);
  x.fillStyle = 'rgba(10, 8, 20, 0.32)';
  x.beginPath(); x.ellipse(0, -3, drawW * 0.38, 8, 0, 0, Math.PI * 2); x.fill();
  x.drawImage(crop.img, crop.sx, crop.sy, crop.sw, crop.sh, -drawW / 2, -drawH, drawW, drawH);
  x.restore();
  return true;
}

// ---------- NPCs reales (NPCS.png + Don Ramón real) ----------
const NPC_ALIASES = {
  peaton1: 'chico_anteojos',
  peaton2: 'chica_auris',
  peaton3: 'chico_rubio',
  peaton4: 'chica_castana',
  kiosquero: 'chico_gorra',
  sofi: 'sofi',
};

export function drawNPC(x, kind, X, feetY, t = 0, dir = 1, walking = false) {
  x.save();
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.translate(X, feetY);
  x.fillStyle = 'rgba(10, 8, 20, 0.3)';
  x.beginPath(); x.ellipse(0, -3, 28, 7, 0, 0, Math.PI * 2); x.fill();
  if (dir < 0) x.scale(-1, 1);

  if (kind === 'ramon') {
    const ramonImg = realItemImage('don_ramon_idle');
    if (ramonImg && (ramonImg.naturalWidth || ramonImg.width) > 0) {
      const targetH = CHARACTER_SCALE.NPC_HEIGHT;
      const drawW = targetH * ((ramonImg.naturalWidth || 104) / (ramonImg.naturalHeight || 244));
      x.drawImage(ramonImg, -drawW / 2, -targetH, drawW, targetH);
      x.restore();
      return;
    }
    // Respaldo visual prolijo para Don Ramón si faltara su sprite recortado
    x.fillStyle = '#2d4868';
    x.fillRect(-22, -112, 44, 62);
    x.fillStyle = '#1f2b3d';
    x.fillRect(-20, -52, 18, 50);
    x.fillRect(2, -52, 18, 50);
    x.fillStyle = '#ecc29c';
    x.beginPath(); x.arc(0, -132, 18, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#d86042';
    x.fillRect(-20, -150, 40, 12);
    x.restore();
    return;
  }

  const sheet = getNPCSheet();
  const key = NPC_ALIASES[kind] || kind;
  const frames = sheet?.meta?.[key] || sheet?.meta?.chico_anteojos;
  if (sheet && frames && frames.length) {
    let fIdx = 0;
    if (walking && frames.length >= 4) {
      const cycle = [1, 2, 3, 2];
      fIdx = cycle[Math.floor((t * 6.5 + Math.abs(X) * 0.002)) % cycle.length];
    } else if (walking && frames.length >= 2) {
      fIdx = Math.floor(t * 5.5) % frames.length;
    }
    const [sx, sy, sw, sh] = frames[fIdx];
    const targetH = CHARACTER_SCALE.NPC_HEIGHT;
    const drawW = targetH * (sw / sh);
    x.drawImage(sheet.img, sx, sy, sw, sh, -drawW / 2, -targetH, drawW, targetH);
  }
  x.restore();
}

// ---------- Emotes ----------
export function drawEmote(x, kind, X, Y, t = 0) {
  const b = Math.sin(t * 4.5) * 4;
  x.save();
  x.translate(X, Y + b);
  if (kind === 'heart') {
    const hImg = realItemImage('corazon_lleno') || iconCanvas('heart');
    x.drawImage(hImg, -18, -36, 36, 34);
  } else if (kind === 'broken') {
    const bImg = realItemImage('corazon_roto') || iconCanvas('heart_broken');
    x.drawImage(bImg, -18, -36, 36, 34);
  } else {
    x.fillStyle = kind === '!' ? '#fae08c' : kind === 'angry' ? '#f29aa6' : '#e8dff5';
    x.beginPath();
    x.roundRect?.(-18, -40, 36, 34, 10) || x.rect(-18, -40, 36, 34);
    x.fill();
    x.strokeStyle = '#2a223d'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = '#2a223d';
    x.font = '800 19px "Segoe UI", sans-serif';
    x.textAlign = 'center';
    const txt = kind === '!' ? '!' : kind === 'angry' ? '💢' : kind === 'tear' ? '💧' : kind === 'zz' ? 'Zzz' : '…';
    x.fillText(txt, 0, -16);
  }
  x.restore();
}

// Respaldo visual obligatorio para sobres_negros si el sprite no cargó o es 0×0
function drawBlackEnvelopeFallback(x, X, cy, w = 54, h = 36, t = 0) {
  const pulse = 0.72 + Math.sin(t * 4.5) * 0.28;
  x.save();
  x.translate(X, cy);
  x.shadowColor = `rgba(203, 188, 229, ${0.75 * pulse})`;
  x.shadowBlur = 14;
  x.fillStyle = '#191528';
  x.strokeStyle = '#cbbce5';
  x.lineWidth = 2.2;
  x.beginPath();
  x.roundRect?.(-w / 2, -h / 2, w, h, 5) || x.rect(-w / 2, -h / 2, w, h);
  x.fill();
  x.stroke();
  x.shadowBlur = 0;
  // Solapa triangular plateada/lila
  x.beginPath();
  x.moveTo(-w / 2 + 2, -h / 2 + 2);
  x.lineTo(0, 3);
  x.lineTo(w / 2 - 2, -h / 2 + 2);
  x.strokeStyle = 'rgba(231, 223, 243, 0.85)';
  x.lineWidth = 1.6;
  x.stroke();
  // Lacre dorado central
  x.fillStyle = '#ecc978';
  x.beginPath();
  x.arc(0, 2, 5.2, 0, Math.PI * 2);
  x.fill();
  x.restore();
}

// ---------- Ítems recolectables reales en escena (con halo y destellos) ----------
function drawCollectibleHD(x, ob, X, baseY, t, playerX, isNearest) {
  const itemDef = !ob.emoji ? (ITEMS[ob.itemId] || ITEMS[ob.id] || (ob.icon ? { icon: ob.icon } : null)) : null;
  const isEnvelope = itemDef?.group === 'sobres_negros' || /^sobre_?\d+$/.test(String(ob.itemId || ob.id || ''));
  let alpha = 1;
  if (ob.hidden) {
    const d = Math.abs(playerX - ob.x);
    alpha = Math.max(0.15, Math.min(1, 1 - (d - 60) / 260));
  }
  const floatY = Math.sin(t * 3.4 + ob.x * 0.02) * 5;
  const cy = baseY - (ob.y || 48) + floatY;

  x.save();
  x.globalAlpha = alpha;

  if (ob.glow !== false) {
    const pulse = 0.78 + Math.sin(t * 4.2 + ob.x) * 0.22;
    const rad = isNearest ? 56 : 44;
    const g = x.createRadialGradient(X, cy, 4, X, cy, rad);
    g.addColorStop(0, `rgba(255, 238, 172, ${0.78 * pulse})`);
    g.addColorStop(0.55, `rgba(218, 194, 250, ${0.34 * pulse})`);
    g.addColorStop(1, 'rgba(255, 238, 172, 0)');
    x.fillStyle = g;
    x.beginPath(); x.arc(X, cy, rad, 0, Math.PI * 2); x.fill();
  }

  if (ob.emoji) {
    x.save();
    x.font = `${ob.emojiSize || 42}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(ob.emoji, X, cy + 2);
    x.restore();
  } else if (isEnvelope && !isRealItemLoaded('sobres_negros')) {
    drawBlackEnvelopeFallback(x, X, cy, 56, 38, t);
  } else if (itemDef || ob.icon) {
    const img = itemVisualImage(itemDef || { icon: ob.icon });
    const iw = img?.naturalWidth || img?.width || 0;
    const ih = img?.naturalHeight || img?.height || 0;
    if (isEnvelope && (iw <= 0 || ih <= 0)) {
      drawBlackEnvelopeFallback(x, X, cy, 56, 38, t);
    } else if (iw > 0 && ih > 0) {
      const maxBox = ob.size || (itemDef?.isGreek ? 76 : 62);
      const sc = Math.min(maxBox / iw, maxBox / ih);
      const dw = iw * sc;
      const dh = ih * sc;
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, X - dw / 2, cy - dh / 2, dw, dh);
    }
  }

  if (ob.glow !== false) {
    x.fillStyle = '#fff9de';
    for (let i = 0; i < 3; i++) {
      const a = t * 2.5 + i * 2.1 + ob.x * 0.01;
      const sx = X + Math.cos(a) * 30;
      const sy = cy + Math.sin(a * 1.3) * 18;
      x.beginPath(); x.arc(sx, sy, isNearest ? 3.2 : 2.4, 0, Math.PI * 2); x.fill();
    }
  }
  x.restore();
}

// ---------- Tira horizontal continua (loopable sin saltos ni cortes) + Obstáculos ----------
const loopStripCache = {};
export function getSeamlessLoopStrip(locKey) {
  if (loopStripCache[locKey]) return loopStripCache[locKey];
  const period = W * 2; // 2560px: [Tile normal (0..1280) + Tile espejado (1280..2560)] => unión C0 exacta en ambos bordes
  const [c, x] = createOffscreen(period, H);
  const bg = getBackground(locKey);
  if (bg) {
    const [tile, tx] = createOffscreen(W, H);
    drawCover(tx, bg, 0, 0, W, H, 0.5);
    x.drawImage(tile, 0, 0);
    x.save();
    x.translate(period, 0);
    x.scale(-1, 1);
    x.drawImage(tile, 0, 0);
    x.restore();
  } else {
    x.fillStyle = '#242038';
    x.fillRect(0, 0, period, H);
  }
  loopStripCache[locKey] = { canvas: c, period };
  return loopStripCache[locKey];
}

export function drawObstacleOrProp(x, spec, centerX, bottomY) {
  const maxW = spec.w || 86;
  const maxH = spec.h || 82;
  x.save();
  x.fillStyle = 'rgba(12, 10, 22, 0.32)';
  x.beginPath();
  x.ellipse(centerX, bottomY - 3, maxW * 0.42, 8, 0, 0, Math.PI * 2);
  x.fill();

  const crop = spec.sheet && spec.sprite ? getObstacleSprite(spec.sheet, spec.sprite) : null;
  if (crop && crop.sw > 0 && crop.sh > 0) {
    const sc = Math.min(maxW / crop.sw, maxH / crop.sh);
    const dw = crop.sw * sc;
    const dh = crop.sh * sc;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(crop.img, crop.sx, crop.sy, crop.sw, crop.sh, centerX - dw / 2, bottomY - dh, dw, dh);
  } else {
    // Respaldo pixel art prolijo si algún recorte devolviera 0×0
    const bw = maxW * 0.78;
    const bh = maxH * 0.78;
    x.fillStyle = '#b98552';
    x.strokeStyle = '#4a311e';
    x.lineWidth = 2.5;
    x.fillRect(centerX - bw / 2, bottomY - bh, bw, bh);
    x.strokeRect(centerX - bw / 2, bottomY - bh, bw, bh);
    x.strokeStyle = '#dfc092';
    x.beginPath();
    x.moveTo(centerX - bw / 2 + 4, bottomY - bh / 2);
    x.lineTo(centerX + bw / 2 - 4, bottomY - bh / 2);
    x.stroke();
  }
  x.restore();
}
// ============================================================================
// Clase Renderer principal
// ============================================================================
export class Renderer {
  constructor(canvas) {
    this.c = canvas;
    this.x = canvas.getContext('2d');
    this.dpr = 1;
    this.t = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.particles = [];
    this.cut = null;
    this.mapBase = null;
    this.mapW = W;
    this.syncDPR();
  }

  syncDPR() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (this.dpr !== dpr || this.c.width !== Math.round(W * dpr)) {
      this.dpr = dpr;
      this.c.width = Math.round(W * dpr);
      this.c.height = Math.round(H * dpr);
    }
  }

  shake(duration = 0.4, mag = 11) {
    this.shakeT = duration;
    this.shakeMag = mag;
  }

  spawn(kind, X, Y, n = 10, o = {}) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        kind,
        x: X + (Math.random() - 0.5) * (o.spread || 56),
        y: Y + (Math.random() - 0.5) * (o.spreadY || 28),
        vx: (Math.random() - 0.5) * (o.vx || 60),
        vy: -(o.vy || 65) * (0.5 + Math.random()),
        life: o.life || 1.5,
        max: o.life || 1.5,
        world: o.world !== false,
        c: o.c || '#f7a8b8',
      });
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.kind === 'firework' || p.kind === 'broken') p.vy += 120 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  drawParticles(x, camX) {
    const hImg = realItemImage('corazon_lleno') || iconCanvas('heart');
    const bImg = realItemImage('corazon_roto') || iconCanvas('heart_broken');
    for (const p of this.particles) {
      const px = p.world ? p.x - camX : p.x;
      x.save();
      x.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.4));
      if (p.kind === 'heart') x.drawImage(hImg, px - 11, p.y - 10, 22, 20);
      else if (p.kind === 'broken') x.drawImage(bImg, px - 12, p.y - 11, 24, 22);
      else {
        x.fillStyle = p.kind === 'sparkle' ? '#fff4bd' : p.c;
        x.beginPath(); x.arc(px, p.y, p.kind === 'firework' ? 3.6 : 2.8, 0, Math.PI * 2); x.fill();
      }
      x.restore();
    }
  }

  beginFrame(dt) {
    this.syncDPR();
    this.t += dt;
    const x = this.x;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    if (this.shakeT > 0) {
      this.shakeT = Math.max(0, this.shakeT - dt);
      const s = (this.shakeT / 0.4) * this.shakeMag;
      x.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 1.4);
    }
  }

  drawLampsGlow(L, camX) {
    const x = this.x;
    x.save();
    x.globalCompositeOperation = 'lighter';
    for (const l of L.lamps || []) {
      if (!l.lit) continue;
      const lx = l.x - camX;
      if (lx < -180 || lx > W + 180) continue;
      const r = l.small ? 36 : 140;
      const g = x.createRadialGradient(lx, l.y, 2, lx, l.y, r);
      g.addColorStop(0, 'rgba(255,224,150,0.42)');
      g.addColorStop(1, 'rgba(255,210,130,0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(lx, l.y, r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }

  drawHeatEffect() {
    const x = this.x;
    const pulse = 0.13 + Math.sin(this.t * 2.2) * 0.04;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(255, 196, 110, ${pulse})`);
    g.addColorStop(0.65, 'rgba(255, 170, 90, 0.03)');
    g.addColorStop(1, `rgba(255, 140, 75, ${pulse * 0.8})`);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }

  drawRain(dt) {
    const x = this.x;
    if (!this._rain) {
      this._rain = Array.from({ length: 130 }, () => ({
        x: Math.random() * W, y: Math.random() * H, s: 420 + Math.random() * 200,
      }));
    }
    x.strokeStyle = 'rgba(205, 220, 250, 0.44)';
    x.lineWidth = 1.6;
    x.beginPath();
    for (const d of this._rain) {
      d.y += d.s * dt;
      d.x -= d.s * 0.16 * dt;
      if (d.y > H) { d.y = -16; d.x = Math.random() * (W + 140); }
      x.moveTo(d.x, d.y);
      x.lineTo(d.x - 4, d.y + 16);
    }
    x.stroke();
  }

  drawSnow(dt) {
    const x = this.x;
    if (!this._snow) {
      this._snow = Array.from({ length: 70 }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.6 + Math.random() * 2.4,
        vy: 38 + Math.random() * 44,
        phase: Math.random() * Math.PI * 2,
      }));
    }
    x.save();
    x.fillStyle = 'rgba(255, 250, 245, 0.72)';
    for (const f of this._snow) {
      f.y += f.vy * dt;
      f.x += Math.sin(this.t * 1.4 + f.phase) * 18 * dt;
      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;
      x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }

  drawVignette(alpha = 0.35) {
    const x = this.x;
    const g = x.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.68);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(14,10,28,${alpha})`);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  }

  drawScene(S, dt) {
    this.beginFrame(dt);
    const x = this.x;
    const camX = Math.round(Number(S.camX) || 0);

    // 1º CAPA: Fondo y atmósfera de cielo
    x.save();
    try {
      x.globalAlpha = 1;
      if (S.L?.canvas) x.drawImage(S.L.canvas, -camX, 0);
      if (S.warmSunsetAlpha > 0) {
        const sg = x.createLinearGradient(0, 0, 0, 440);
        sg.addColorStop(0, `rgba(255, 138, 72, ${S.warmSunsetAlpha * 0.28})`);
        sg.addColorStop(0.65, `rgba(255, 178, 92, ${S.warmSunsetAlpha * 0.34})`);
        sg.addColorStop(1, 'rgba(255, 150, 80, 0)');
        x.fillStyle = sg;
        x.fillRect(0, 0, W, 450);
      }
      if (S.skyOverlayAlpha > 0) {
        x.fillStyle = `rgba(24, 18, 54, ${S.skyOverlayAlpha * 0.44})`;
        x.fillRect(0, 0, W, H);
      }
    } catch (err) {
      logRenderErrorOnce('layer:bg', '[renderer] Error en capa de fondo:', err);
    } finally {
      x.restore();
    }

    // 2º CAPA: Objetos e ítems recolectables del escenario
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    for (const ob of S.objects || []) {
      if (!S.isVisible(ob)) continue;
      const ox = typeof ob.x === 'function' ? ob.x() : ob.x;
      const screenX = ox - camX;
      if (!Number.isFinite(screenX) || screenX < -220 || screenX > W + 220) continue;
      x.save();
      try {
        x.globalAlpha = 1;
        if (ob.draw) ob.draw(x, screenX, GROUND, this.t, this);
        else if (ob.itemId || ob.icon || ITEMS[ob.id]) {
          drawCollectibleHD(x, ob, screenX, GROUND, this.t, S.player.x, S.nearest === ob);
        }
      } catch (err) {
        logRenderErrorOnce(`obj:${ob.id || ob.itemId || 'anon'}`, `[renderer] Error dibujando objeto "${ob.id || ob.itemId}":`, err);
      } finally {
        x.restore();
      }
    }

    // 3º CAPA: Personajes (NPCs, Matías, Hannah y gatitos)
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    for (const n of S.npcs || []) {
      try { drawNPC(x, n.kind, n.x - camX, GROUND, this.t, n.dir || 1, false); }
      catch (err) { logRenderErrorOnce(`npc:${n.kind}`, '[renderer] Error dibujando NPC:', err); }
    }
    for (const hz of S.hazards || []) {
      try { drawNPC(x, hz.kind || 'peaton1', hz.x - camX, GROUND, this.t, hz.vx >= 0 ? 1 : -1, true); }
      catch (err) { logRenderErrorOnce(`hz:${hz.kind}`, '[renderer] Error dibujando peatón:', err); }
    }

    // Si hay una pose especial de pareja activa (espejada si Matías está a la izquierda para no saltar de lado)
    const cImg = S.coupleSprite ? realItemImage(S.coupleSprite) : null;
    if (cImg && isDrawableImg(cImg)) {
      const isSeated = S.coupleSprite.includes('sentados');
      const targetH = safePositive(isSeated ? CHARACTER_SCALE.COUPLE_SIT_HEIGHT : CHARACTER_SCALE.COUPLE_STAND_HEIGHT, 150);
      const dw = targetH * (safePositive(cImg.naturalWidth || cImg.width, 260) / safePositive(cImg.naturalHeight || cImg.height, 300));
      const cx = isSeated && S.coupleCenterX != null
        ? S.coupleCenterX - camX
        : ((S.player.x + S.hannah.x) / 2) - camX;
      const matiasOnLeft = S.player.x <= S.hannah.x;
      x.save();
      try {
        x.globalAlpha = 1;
        x.translate(cx, GROUND + 6 - (S.coupleYOffset || 0));
        if (isSeated) {
          x.fillStyle = 'rgba(20, 14, 24, 0.28)';
          x.beginPath(); x.ellipse(0, -4, 68, 12, 0, 0, Math.PI * 2); x.fill();
        }
        // En las hojas originales de pareja, Hannah está a la izquierda y Matías a la derecha
        if (matiasOnLeft) x.scale(-1, 1);
        x.drawImage(cImg, -dw / 2, -targetH, dw, targetH);
      } catch (err) {
        logRenderErrorOnce(`couple:${S.coupleSprite}`, '[renderer] Error dibujando sprite de pareja:', err);
      } finally {
        x.restore();
      }
    } else {
      const actors = [];
      if (S.hannah?.visible) actors.push(['hannah', S.hannah]);
      if (!S.pettingAnim && S.player) actors.push(['matias', S.player]);
      for (const [who, ent] of actors) {
        const pose = ent.moving ? 'walk' : (ent.pose || 'front');
        drawChar(x, who, ent.x - camX, GROUND + (ent.yOff || 0), {
          pose,
          dir: ent.dir,
          frame: (ent.walkT || 0) * 10,
          blink: Math.sin(this.t * 1.4 + (who === 'hannah' ? 2 : 0)) > 0.985,
          missionId: S.missionId,
          seatedSad: !!(ent.seatedSad || ent.sit),
          alpha: ent.alpha,
        });
        if (ent.emote) {
          try { drawEmote(x, ent.emote, ent.x - camX, GROUND + (ent.yOff || 0) - 166, this.t); }
          catch (err) { logRenderErrorOnce(`emote:${who}`, '[renderer] Error dibujando emote:', err); }
        }
      }
      if (S.pettingAnim) {
        try {
          const ok = drawPettingSequence(x, S.pettingAnim.colorId, S.pettingAnim.frame, S.pettingAnim.x - camX, GROUND + (S.player?.yOff || 0));
          if (!ok && S.player) {
            drawChar(x, 'matias', S.player.x - camX, GROUND + (S.player.yOff || 0), { pose: 'front', missionId: S.missionId });
          }
        } catch (err) {
          logRenderErrorOnce('petting', '[renderer] Error dibujando animación de caricia:', err);
        }
      }
    }

    if (S.cat?.visible && S.pettingAnim?.colorId !== 'suki') {
      try {
        drawColoredCat(x, 'suki', S.cat.x - camX, GROUND + (S.cat.yOff || 0), {
          dir: S.cat.dir, walking: S.cat.moving, sleep: S.cat.sleep, play: S.cat.play, t: this.t,
        });
        if (S.cat.emote) drawEmote(x, S.cat.emote, S.cat.x - camX, GROUND - 74, this.t);
      } catch (err) {
        logRenderErrorOnce('cat:suki', '[renderer] Error dibujando a Suki:', err);
      }
    }

    if (S.secondCat?.visible && S.pettingAnim?.colorId !== S.secondCat.colorId) {
      try {
        drawColoredCat(x, S.secondCat.colorId, S.secondCat.x - camX, GROUND + (S.secondCat.yOff || 0), {
          dir: S.secondCat.dir, walking: S.secondCat.moving, sleep: S.secondCat.sleep, play: S.secondCat.play, t: this.t + 0.7,
        });
        if (S.secondCat.emote) drawEmote(x, S.secondCat.emote, S.secondCat.x - camX, GROUND - 74, this.t);
      } catch (err) {
        logRenderErrorOnce(`cat:${S.secondCat.colorId}`, '[renderer] Error dibujando segundo gatito:', err);
      }
    }

    // 4º CAPA: Brillos de farolas, clima, partículas y viñeta
    x.save();
    try {
      x.globalAlpha = 1;
      x.globalCompositeOperation = 'source-over';
      this.drawLampsGlow(S.L, camX);
      if (S.heat40) this.drawHeatEffect();
      if (S.rain) this.drawRain(dt);
      if (S.snow) this.drawSnow(dt);
      this.updateParticles(dt);
      this.drawParticles(x, camX);
      if (S.vignette) this.drawVignette(S.vignette);
      if (S.fade > 0) {
        x.globalAlpha = 1;
        x.fillStyle = `rgba(18, 14, 32, ${S.fade})`;
        x.fillRect(0, 0, W, H);
      }
    } catch (err) {
      logRenderErrorOnce('layer:fx', '[renderer] Error en capa de brillos/partículas:', err);
    } finally {
      x.restore();
    }
  }

  // ---------- Mapa selector en vista completa 1280×720 sobre fondo_mapa.jpeg ----------
  buildMap() {
    this.mapW = W;
    const [c, x] = createOffscreen(W, H);
    const mapImg = getBackground('mapa');
    if (mapImg) {
      drawCover(x, mapImg, 0, 0, W, H, 0.5);
    } else {
      x.fillStyle = '#202942';
      x.fillRect(0, 0, W, H);
    }
    this.mapBase = c;
  }

  drawMap(M, dt) {
    this.beginFrame(dt);
    const x = this.x;
    x.drawImage(this.mapBase, 0, 0);

    // Sendero luminoso conectando los nodos de misión sobre la ciudad
    for (let i = 0; i < M.path.length - 1; i++) {
      const a = M.path[i], b = M.path[i + 1];
      const lit = M.isLit(a.id);
      x.save();
      x.strokeStyle = lit ? 'rgba(255, 240, 198, 0.92)' : 'rgba(215, 200, 245, 0.45)';
      x.lineWidth = lit ? 4 : 2.5;
      x.setLineDash(lit ? [] : [7, 7]);
      x.beginPath();
      x.moveTo(a.x, a.y);
      x.lineTo(b.x, b.y);
      x.stroke();
      x.restore();
    }

    for (const sp of M.spurs) {
      x.save();
      x.strokeStyle = 'rgba(159, 214, 194, 0.72)';
      x.lineWidth = 2.5;
      x.setLineDash([5, 5]);
      x.beginPath();
      x.moveTo(sp.a.x, sp.a.y);
      x.lineTo(sp.b.x, sp.b.y);
      x.stroke();
      x.restore();
    }

    if (M.marker) {
      const mx = M.marker.x;
      const my = M.marker.y - 22;
      drawChar(x, 'matias', mx - (M.hannahToo ? 14 : 0), my, { scale: 0.36, missionId: null });
      if (M.hannahToo) drawChar(x, 'hannah', mx + 16, my, { scale: 0.36, missionId: null });
      if (M.cat) drawColoredCat(x, 'suki', mx + 36, my + 2, { scale: 0.45, dir: -1, t: this.t });
      if (M.secondCatColor) drawColoredCat(x, M.secondCatColor, mx - 34, my + 2, { scale: 0.45, dir: 1, t: this.t + 0.5 });
    }
  }

  // ---------- Cinemáticas HD (con soporte para sprites reales de pareja) ----------
  startCutscene(def) {
    this.cut = { ...def, t: 0, L: buildLocation(def.loc, def.time, def.opts || {}) };
    this.particles = [];
  }

  drawCutscene(dt) {
    const c = this.cut;
    if (!c) return;
    this.beginFrame(dt);
    c.t += dt;
    const x = this.x;
    const p = Math.min(1, c.t / (c.dur * 0.65));
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const camX = c.cam || 0;

    x.drawImage(c.L.canvas, -camX, 0);

    if (p >= 0.85 && c.coupleSprite && realItemImage(c.coupleSprite)) {
      const cImg = realItemImage(c.coupleSprite);
      const targetH = c.coupleSprite.includes('sentados') ? CHARACTER_SCALE.COUPLE_SIT_HEIGHT : CHARACTER_SCALE.COUPLE_STAND_HEIGHT;
      const dw = targetH * ((cImg.naturalWidth || 250) / (cImg.naturalHeight || 420));
      const cx = c.fxX != null ? c.fxX : W / 2;
      x.save();
      x.translate(cx, GROUND + 4 - (c.coupleYOffset || 0));
      x.scale(-1, 1);
      x.drawImage(cImg, -dw / 2, -targetH, dw, targetH);
      x.restore();
    } else {
      for (const ch of c.chars || []) {
        const cx = ch.x0 + (ch.x1 - ch.x0) * ease;
        if (ch.who === 'cat' || ch.who === 'cat2') {
          drawColoredCat(x, ch.colorId || 'suki', cx - camX, GROUND, { t: this.t, dir: ch.dir, walking: p < 1 && ch.x0 !== ch.x1 });
        } else {
          drawChar(x, ch.who, cx - camX, GROUND - (c.coupleYOffset || 0), {
            pose: p < 1 && ch.x0 !== ch.x1 ? 'walk' : (ch.pose || 'side'),
            dir: ch.dir,
            frame: this.t * 10,
            missionId: c.missionId ?? null,
          });
        }
      }
    }
    this.drawLampsGlow(c.L, camX);

    const fxX = c.fxX != null ? c.fxX : W / 2;
    if (p >= 0.9) {
      if (c.fx === 'hearts' && Math.random() < 0.32) this.spawn('heart', fxX, GROUND - 180, 1, { world: false, spread: 80 });
      if (c.fx === 'sparkle' && Math.random() < 0.35) this.spawn('sparkle', fxX, GROUND - 150, 2, { world: false, spread: 180 });
      if (c.fx === 'fireworks' && Math.random() < 0.08) {
        const bx = 220 + Math.random() * (W - 440), by = 110 + Math.random() * 170;
        const col = ['#f7a8b8', '#ecc978', '#9fd6c2', '#cbbce5'][(Math.random() * 4) | 0];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          this.particles.push({ kind: 'firework', c: col, x: bx, y: by, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 1.4, max: 1.4, world: false });
        }
      }
    }
    this.updateParticles(dt);
    this.drawParticles(x, 0);
    if (c.big && p >= 0.95) {
      x.fillStyle = '#fae094';
      x.font = '800 62px "Segoe UI", sans-serif';
      x.textAlign = 'center';
      x.fillText(c.big, W / 2, 130);
    }
    this.drawVignette(0.42);
  }

  // ---------- Renderizado de Tramos de Destreza / Saltos (Mudanza, Misión 9 y Misión 11) ----------
  drawDexterity(D, dt) {
    this.beginFrame(dt);
    const x = this.x;
    const strip = getSeamlessLoopStrip(D.loc);
    const off = ((D.scrollX % strip.period) + strip.period) % strip.period;
    x.drawImage(strip.canvas, -off, 0);
    if (off + W > strip.period) {
      x.drawImage(strip.canvas, strip.period - off, 0);
    }

    const gY = D.groundY || GROUND;

    // Hannah acompañando/alentando desde la vereda o el living con escala canónica y ropa casual
    if (D.showHannah) {
      drawChar(x, 'hannah', D.hannahX, gY - 18, {
        pose: D.scrolling ? 'walk' : 'front',
        dir: 1,
        frame: this.t * 8.5,
        missionId: null,
      });
      if (D.hannahEmote) drawEmote(x, D.hannahEmote, D.hannahX, gY - 182, this.t);
    }

    // Gatitos acompañando en el Nivel de Navidad
    if (D.showCats) {
      drawColoredCat(x, 'suki', D.hannahX - 56, gY - 10, { dir: 1, walking: D.scrolling, play: !D.scrolling, t: this.t });
      if (D.secondCatColor) {
        drawColoredCat(x, D.secondCatColor, D.hannahX + 54, gY - 10, { dir: 1, walking: D.scrolling, play: !D.scrolling, t: this.t + 0.6 });
      }
    }

    // Obstáculos activos sobre la vereda
    for (const ob of D.obstacles) {
      const sx = ob.worldX - D.scrollX;
      if (sx < -180 || sx > W + 180) continue;
      drawObstacleOrProp(x, ob, sx, gY + 4);
    }

    // Ítems coleccionables brillantes en el recorrido (a ras del piso o en altura para saltar)
    for (const it of D.collectibles) {
      if (it.taken) continue;
      const sx = it.worldX - D.scrollX;
      if (sx < -140 || sx > W + 140) continue;
      const floatY = Math.sin(this.t * 4 + it.worldX * 0.015) * 6;
      const cy = gY - (it.altY || 52) + floatY;

      // Halo dorado pulsante
      const pulse = 0.8 + Math.sin(this.t * 5 + it.worldX) * 0.2;
      const g = x.createRadialGradient(sx, cy, 4, sx, cy, 48);
      g.addColorStop(0, `rgba(255, 236, 158, ${0.88 * pulse})`);
      g.addColorStop(0.55, `rgba(236, 201, 120, ${0.38 * pulse})`);
      g.addColorStop(1, 'rgba(255, 236, 158, 0)');
      x.fillStyle = g;
      x.beginPath(); x.arc(sx, cy, 48, 0, Math.PI * 2); x.fill();

      const crop = it.sheet && it.sprite ? getObstacleSprite(it.sheet, it.sprite) : null;
      if (crop) {
        const box = it.size || 62;
        const sc = Math.min(box / crop.sw, box / crop.sh);
        const dw = crop.sw * sc, dh = crop.sh * sc;
        x.drawImage(crop.img, crop.sx, crop.sy, crop.sw, crop.sh, sx - dw / 2, cy - dh / 2, dw, dh);
      } else {
        const def = ITEMS[it.itemId];
        const img = itemVisualImage(def || { icon: 'heart' });
        const iw = img?.naturalWidth || img?.width || 64;
        const ih = img?.naturalHeight || img?.height || 64;
        const box = it.size || 72;
        const sc = Math.min(box / iw, box / ih);
        const dw = iw * sc, dh = ih * sc;
        x.drawImage(img, sx - dw / 2, cy - dh / 2, dw, dh);
      }
    }

    // Sombra de Matías sobre el suelo (se achica al saltar) + sprite de Matías
    const jumpScale = Math.max(0.45, 1 - (D.jumpY || 0) / 260);
    x.fillStyle = 'rgba(10, 8, 20, 0.34)';
    x.beginPath();
    x.ellipse(D.playerX, gY - 2, 30 * jumpScale, 8 * jumpScale, 0, 0, Math.PI * 2);
    x.fill();

    const blinkAlpha = D.invuln > 0 && Math.floor(this.t * 16) % 2 === 0 ? 0.45 : 1;
    drawChar(x, 'matias', D.playerX, gY - (D.jumpY || 0), {
      pose: D.scrolling || D.jumpY > 2 ? 'walk' : 'front',
      dir: 1,
      frame: D.jumpY > 8 ? 1 : this.t * 11,
      alpha: blinkAlpha,
      missionId: null,
    });

    // Llegada final de Don Ramón con el camión de mudanzas
    if (D.truckX != null) {
      drawTruck(x, D.truckX, gY + 32);
      if (D.ramonVisible) {
        drawNPC(x, 'ramon', D.truckX - 185, gY + 6, this.t, -1, false);
      }
    }

    if (D.snow) this.drawSnow(dt);
    this.updateParticles(dt);
    this.drawParticles(x, 0);
    if (D.loc === 'calle_noche') this.drawVignette(0.28);
  }

  renderSnapshot(canvas, def) {
    canvas.width = 640;
    canvas.height = 480;
    const x = canvas.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    const [tmp, tx] = createOffscreen(W, H);
    const L = buildLocation(def.loc, def.time, def.opts || {});
    const camX = def.cam || 0;
    tx.drawImage(L.canvas, -camX, 0);
    if (def.coupleSprite && realItemImage(def.coupleSprite)) {
      const cImg = realItemImage(def.coupleSprite);
      const targetH = def.coupleSprite.includes('sentados') ? CHARACTER_SCALE.COUPLE_SIT_HEIGHT : CHARACTER_SCALE.COUPLE_STAND_HEIGHT;
      const dw = targetH * ((cImg.naturalWidth || 250) / (cImg.naturalHeight || 420));
      tx.drawImage(cImg, W / 2 - dw / 2, GROUND - targetH + 4 - (def.coupleYOffset || 0), dw, targetH);
    } else {
      for (const ch of def.chars || []) {
        if (ch.who === 'cat') drawCat(tx, ch.x - camX, GROUND, { dir: ch.dir, sleep: ch.sleep, t: 1 });
        else drawChar(tx, ch.who, ch.x - camX, GROUND, { pose: ch.pose || 'front', dir: ch.dir, missionId: def.missionId ?? null });
      }
    }
    x.drawImage(tmp, 180, 70, 920, 650, 0, 0, 640, 480);
  }
}
