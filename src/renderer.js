// ============================================================================
// Renderizador HD 1280×720 con window.devicePixelRatio.
// Integra el 100% de los fondos reales (mapa, el_atardecer, facultad,
// plaza_costanera, calle_noche, kiosco, hogar, refugio, barrio) y dibuja
// con sus sprites reales los muebles en Hogar, manta+mate en Picnic 40°C,
// escritorio en La Carta, Camión Fletes Don Ramón, Suki, NPCs y Pareja.
// ============================================================================

import {
  getBackground, getCharacterSheet, getSukiSheet, getNPCSheet,
  itemVisualImage, realItemImage, iconCanvas,
} from './assets.js';
import { ITEMS } from './state.js';

export const W = 1280;
export const H = 720;
export const GROUND = 636;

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
  // Kiosco.jpeg (1280×720 1:1): mostrador x=610, farol der x=1195
  kiosco: { inicio: 150, pizarra: 245, mostrador: 615, farol: 1180, ancho: 1280 },
  // Hogar.jpeg (1280×720 1:1): pared libre izq x=242, alfombra centro x=575, puerta der x=1160
  hogar: { inicio: 1060, rinconSuki: 280, cama: 570, mesa: 805, lampara: 945, puerta: 1150, ancho: 1280 },
  // refugio.jpeg (1280×720 1:1): piso libre centro-derecha x=735 (sin tapar al gatito naranja en x=515), Sofi x=1085
  refugio: { inicio: 160, recepcion: 1085, patioGatos: 735, ancho: 1280 },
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
  const iw = img.naturalWidth || img.width || dw;
  const ih = img.naturalHeight || img.height || dh;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) * 0.5;
  const sy = (ih - sh) * alignY;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

function drawPropScaled(ctx, img, centerX, bottomY, maxW, maxH) {
  if (!img) return;
  const iw = img.naturalWidth || img.width || 64;
  const ih = img.naturalHeight || img.height || 64;
  const sc = Math.min(maxW / iw, maxH / ih);
  const dw = iw * sc;
  const dh = ih * sc;
  ctx.drawImage(img, centerX - dw / 2, bottomY - dh, dw, dh);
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
    bg = getBackground('calle_barrio_opcional');
    alignY = 1.0;
    L.lamps.push({ x: SPOTS.barrio.farol, y: 345, lit: true });
  } else if (loc === 'plaza_costanera') {
    bg = time === 'verano40' ? (getBackground('plaza_picnic') || getBackground('plaza_costanera')) : getBackground('plaza_costanera');
    alignY = time === 'verano40' ? 0.65 : 0.55;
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
  // 1. Misión 4: Manta extendida + Termo y mate sobre el pasto del picnic a 40°C
  if (loc === 'plaza_costanera' && opts.picnicColocado) {
    drawPropScaled(x, realItemImage('manta_extendida'), SPOTS.plaza_costanera.mantaPicnic, GROUND + 18, 300, 130);
    if (opts.mateColocado) {
      drawPropScaled(x, realItemImage('mate'), SPOTS.plaza_costanera.mantaPicnic + 72, GROUND - 4, 74, 74);
    }
  }

  // 2. Misión 6: Escritorio real en El Atardecer para redactar la carta
  if (loc === 'el_atardecer' && opts.escritorio) {
    drawPropScaled(x, realItemImage('escritorio'), SPOTS.el_atardecer.escritorio, GROUND + 4, 190, 135);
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

// ---------- Personajes HD (Matías y Hannah casuales o Dioses Griegos) ----------
export function drawChar(x, who, X, feetY, o = {}) {
  const sheet = getCharacterSheet(who, !!o.isGreek, !!o.isGala);
  if (!sheet) return;
  const m = sheet.meta;
  const pose = o.pose || 'front';
  let row = 0, frame = 0;
  if (pose === 'walk') {
    row = m.rows.walk.row;
    frame = Math.floor(o.frame || 0) % m.rows.walk.frames;
  } else {
    row = m.rows.idle.row;
    frame = pose === 'side' ? Math.min(5, m.rows.idle.frames - 1)
      : pose === 'back' ? Math.min(6, m.rows.idle.frames - 1)
        : pose === 'three' ? Math.min(4, m.rows.idle.frames - 1)
          : (o.blink ? 1 : 0);
  }

  const targetH = o.scale ? 186 * o.scale : 186;
  const ratio = m.cellW / m.cellH;
  const drawW = targetH * ratio;
  const drawH = o.sit ? targetH * 0.8 : targetH;
  const srcH = o.sit ? Math.round(m.cellH * 0.8) : m.cellH;
  const flip = (o.dir || 1) < 0 && pose !== 'front' && pose !== 'back';

  x.save();
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.translate(X, feetY);
  if (o.alpha != null) x.globalAlpha = o.alpha;

  x.fillStyle = 'rgba(10, 8, 20, 0.32)';
  x.beginPath(); x.ellipse(0, -3, 32 * (o.scale || 1), 8 * (o.scale || 1), 0, 0, Math.PI * 2); x.fill();

  if (flip) x.scale(-1, 1);
  const dy = o.sit ? -drawH + 16 : -drawH;
  x.drawImage(sheet.img, frame * m.cellW, row * m.cellH, m.cellW, srcH, -drawW / 2, dy, drawW, drawH);
  x.restore();
}

// ---------- Suki (gato_suki) ----------
export function drawCat(x, X, feetY, o = {}) {
  const sheet = getSukiSheet();
  const t = o.t || 0;
  x.save();
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.translate(X, feetY);

  x.fillStyle = 'rgba(10, 8, 20, 0.28)';
  x.beginPath(); x.ellipse(0, -2, 24 * (o.scale || 1), 6 * (o.scale || 1), 0, 0, Math.PI * 2); x.fill();

  if ((o.dir || 1) < 0) x.scale(-1, 1);
  if (sheet) {
    const m = sheet.meta;
    const anim = o.sleep ? 'sleep' : o.walking ? 'walk' : o.play ? 'play' : 'idle';
    const rowInfo = m.rows[anim] || m.rows.idle;
    const fps = o.walking ? 8 : o.sleep ? 1.5 : 3;
    const frame = o.sleep ? rowInfo.frames - 1 : Math.floor(t * fps) % rowInfo.frames;
    const targetH = o.scale ? 74 * o.scale : 74;
    const drawW = targetH * (m.cellW / m.cellH);
    x.drawImage(sheet.img, frame * m.cellW, rowInfo.row * m.cellH, m.cellW, m.cellH, -drawW / 2, -targetH, drawW, targetH);
  }
  x.restore();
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
    if (ramonImg) {
      const targetH = 186;
      const drawW = targetH * ((ramonImg.naturalWidth || 104) / (ramonImg.naturalHeight || 244));
      x.drawImage(ramonImg, -drawW / 2, -targetH, drawW, targetH);
      x.restore();
      return;
    }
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
    const targetH = 182;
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

// ---------- Ítems recolectables reales en escena (con halo y destellos) ----------
function drawCollectibleHD(x, ob, X, baseY, t, playerX, isNearest) {
  const itemDef = ITEMS[ob.itemId] || ITEMS[ob.id] || (ob.icon ? { icon: ob.icon } : null);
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

  if (itemDef || ob.icon) {
    const img = itemVisualImage(itemDef || { icon: ob.icon });
    const iw = img.naturalWidth || img.width || 64;
    const ih = img.naturalHeight || img.height || 64;
    const maxBox = ob.size || (itemDef?.isGreek ? 76 : 62);
    const sc = Math.min(maxBox / iw, maxBox / ih);
    const dw = iw * sc;
    const dh = ih * sc;
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, X - dw / 2, cy - dh / 2, dw, dh);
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
    const camX = Math.round(S.camX);

    x.drawImage(S.L.canvas, -camX, 0);
    if (S.warmSunsetAlpha > 0) {
      x.save();
      const sg = x.createLinearGradient(0, 0, 0, 440);
      sg.addColorStop(0, `rgba(255, 138, 72, ${S.warmSunsetAlpha * 0.28})`);
      sg.addColorStop(0.65, `rgba(255, 178, 92, ${S.warmSunsetAlpha * 0.34})`);
      sg.addColorStop(1, 'rgba(255, 150, 80, 0)');
      x.fillStyle = sg;
      x.fillRect(0, 0, W, 450);
      x.restore();
    }
    if (S.skyOverlayAlpha > 0) {
      x.fillStyle = `rgba(24, 18, 54, ${S.skyOverlayAlpha * 0.44})`;
      x.fillRect(0, 0, W, H);
    }

    for (const ob of S.objects) {
      if (!S.isVisible(ob)) continue;
      const ox = typeof ob.x === 'function' ? ob.x() : ob.x;
      const screenX = ox - camX;
      if (screenX < -220 || screenX > W + 220) continue;
      if (ob.draw) ob.draw(x, screenX, GROUND, this.t, this);
      else if (ob.itemId || ob.icon || ITEMS[ob.id]) {
        drawCollectibleHD(x, ob, screenX, GROUND, this.t, S.player.x, S.nearest === ob);
      }
    }

    for (const n of S.npcs) drawNPC(x, n.kind, n.x - camX, GROUND, this.t, n.dir || 1, false);
    for (const hz of S.hazards) drawNPC(x, hz.kind || 'peaton1', hz.x - camX, GROUND, this.t, hz.vx >= 0 ? 1 : -1, true);

    // Si hay una pose especial de pareja activa (espejada si Matías está a la izquierda para no saltar de lado)
    if (S.coupleSprite && realItemImage(S.coupleSprite)) {
      const cImg = realItemImage(S.coupleSprite);
      const targetH = S.coupleSprite.includes('sentados') ? 148 : 196;
      const dw = targetH * ((cImg.naturalWidth || 260) / (cImg.naturalHeight || 300));
      const cx = ((S.player.x + S.hannah.x) / 2) - camX;
      const matiasOnLeft = S.player.x <= S.hannah.x;
      x.save();
      x.translate(cx, GROUND + 6 - S.coupleYOffset);
      // En las hojas originales de pareja, Hannah está a la izquierda y Matías a la derecha
      if (matiasOnLeft) x.scale(-1, 1);
      x.drawImage(cImg, -dw / 2, -targetH, dw, targetH);
      x.restore();
    } else {
      const actors = [];
      if (S.hannah.visible) actors.push(['hannah', S.hannah, S.hannahGreek]);
      actors.push(['matias', S.player, S.matiasGreek]);
      for (const [who, ent, isGreek] of actors) {
        const pose = ent.moving ? 'walk' : (ent.pose || 'front');
        drawChar(x, who, ent.x - camX, GROUND + (ent.yOff || 0), {
          pose,
          dir: ent.dir,
          frame: ent.walkT * 10,
          blink: Math.sin(this.t * 1.4 + (who === 'hannah' ? 2 : 0)) > 0.985,
          isGreek,
          isGala: S.isGala && !isGreek,
          sit: ent.sit,
          alpha: ent.alpha,
        });
        if (ent.emote) drawEmote(x, ent.emote, ent.x - camX, GROUND - (ent.sit ? 156 : 192), this.t);
      }
    }

    if (S.cat.visible) {
      drawCat(x, S.cat.x - camX, GROUND, {
        dir: S.cat.dir, walking: S.cat.moving, sleep: S.cat.sleep, play: S.cat.play, t: this.t,
      });
      if (S.cat.emote) drawEmote(x, S.cat.emote, S.cat.x - camX, GROUND - 82, this.t);
    }

    this.drawLampsGlow(S.L, camX);
    if (S.heat40) this.drawHeatEffect();
    if (S.rain) this.drawRain(dt);
    this.updateParticles(dt);
    this.drawParticles(x, camX);
    if (S.vignette) this.drawVignette(S.vignette);
    if (S.fade > 0) {
      x.fillStyle = `rgba(18, 14, 32, ${S.fade})`;
      x.fillRect(0, 0, W, H);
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
      drawChar(x, 'matias', mx - (M.hannahToo ? 14 : 0), my, { scale: 0.34, isGreek: M.matiasGreek });
      if (M.hannahToo) drawChar(x, 'hannah', mx + 16, my, { scale: 0.34, isGreek: M.hannahGreek });
      if (M.cat) drawCat(x, mx + 38, my + 2, { scale: 0.42, dir: -1, t: this.t });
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
      const targetH = c.coupleSprite.includes('sentados') ? 165 : 206;
      const dw = targetH * ((cImg.naturalWidth || 250) / (cImg.naturalHeight || 420));
      const cx = c.fxX != null ? c.fxX : W / 2;
      x.save();
      x.translate(cx, GROUND + 4);
      x.scale(-1, 1); // Matías a la izquierda, Hannah a la derecha como en la aproximación
      x.drawImage(cImg, -dw / 2, -targetH, dw, targetH);
      x.restore();
    } else {
      for (const ch of c.chars || []) {
        const cx = ch.x0 + (ch.x1 - ch.x0) * ease;
        if (ch.who === 'cat') {
          drawCat(x, cx - camX, GROUND, { t: this.t, dir: ch.dir, walking: p < 1 && ch.x0 !== ch.x1 });
        } else {
          drawChar(x, ch.who, cx - camX, GROUND, {
            pose: p < 1 && ch.x0 !== ch.x1 ? 'walk' : (ch.pose || 'side'),
            dir: ch.dir,
            frame: this.t * 10,
            isGreek: !!c.isGreek,
            isGala: !!c.isGala,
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
      const targetH = def.coupleSprite.includes('sentados') ? 160 : 200;
      const dw = targetH * ((cImg.naturalWidth || 250) / (cImg.naturalHeight || 420));
      tx.drawImage(cImg, W / 2 - dw / 2, GROUND - targetH + 4 - (def.coupleYOffset || 0), dw, targetH);
    } else {
      for (const ch of def.chars || []) {
        if (ch.who === 'cat') drawCat(tx, ch.x - camX, GROUND, { dir: ch.dir, sleep: ch.sleep, t: 1 });
        else drawChar(tx, ch.who, ch.x - camX, GROUND, { pose: ch.pose || 'front', dir: ch.dir, isGreek: !!def.isGreek });
      }
    }
    x.drawImage(tmp, 180, 70, 920, 650, 0, 0, 640, 480);
  }
}
