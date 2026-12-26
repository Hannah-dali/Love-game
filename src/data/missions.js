// ============================================================================
// Campaña completa: 12 niveles del Acto I + Clímax + Acto II (convivencia)
// - Regla crítica de bloqueo: cada nivel declara `requiredItems`; los destellos
//   del nodo en el mapa NO desaparecen y el nivel NO se completa hasta recoger
//   el 100% de sus ítems (en M1 es indispensable recoger `celular` del banco).
// - En Misión 4 (Picnic a 40°C) extienden la manta y toman `mate`.
// - En Misión 7 todas las prendas griegas están en nodos ya desbloqueados.
// ============================================================================

import { SPOTS, PICNIC_COUPLE_Y_OFFSET, drawColoredCat } from '../renderer.js?v=9';
import {
  state, save, has, wasCollected, flag, isDone, sobresCount, ITEMS,
  MOVE_PHASES, REQUIRED_MOVE_ITEMS, REQUIRED_HOME_ITEMS, REQUIRED_M9_ITEMS, REQUIRED_M11_ITEMS, SHELTER_CAT_COLORS,
  greekCounts, hasGreekPiece, ALL_GREEK_ITEMS, GREEK_MATIAS_IDS, GREEK_HANNAH_IDS,
} from '../state.js?v=9';
import { CONFIG } from './config.js?v=9';
import { DIALOGUES, FRAGMENTOS, MISSION10_CUSTOM, validateLetter } from './dialogues.js?v=9';

const SUKI = CONFIG.gato.nombre;
export { FRAGMENTOS };

// Fuente única de verdad para los 7 sobres negros: [loc, x, zoneNodeId, zoneNum, zoneLabel]
export const ENVELOPE_SPOTS = [
  ['el_atardecer', SPOTS.el_atardecer.aparatoIzq - 35, 'm1', 1, 'Zona 1 — El atardecer'],
  ['facultad', SPOTS.facultad.bancoIzq + 35, 'm2', 2, 'Zona 2 — Facultad (banco izq.)'],
  ['facultad', SPOTS.facultad.centro, 'm2', 2, 'Zona 2 — Facultad (centro)'],
  ['plaza_costanera', SPOTS.plaza_costanera.fuente - 60, 'm3', 3, 'Zona 3 — Parque (fuente)'],
  ['plaza_costanera', SPOTS.plaza_costanera.fuente + 440, 'm5', 5, 'Zona 5 — Parque (camino)'],
  ['calle_noche', SPOTS.calle_noche.farolIzq + 45, 'm8', 8, 'Zona 8 — Calle de Noche (izq.)'],
  ['calle_noche', SPOTS.calle_noche.farolDer - 45, 'm9', 9, 'Zona 9 — Calle de Noche (der.)'],
];

// Verifica si Matías ya completó el 100% de los objetivos/ítems obligatorios del nodo
export function missingNodeItems(node) {
  if (!node) return [];
  if (node.id === 'a4') {
    const miss = [];
    if (!state.sukiAdopted) miss.push('gato_suki');
    if (!state.secondCatId) miss.push('segundo_gatito');
    return miss;
  }
  if (node.id === 'casa') {
    const miss = REQUIRED_HOME_ITEMS.filter((id) => !wasCollected(id));
    if (!flag('casa.camita') && !miss.includes('suki_camita')) miss.push('suki_camita');
    if (!flag('casa.comedero') && !miss.includes('suki_comedero')) miss.push('suki_comedero');
    return miss;
  }
  if (node.id === 'navidad') {
    return state.christmasCompleted ? [] : ['estrella_navidad'];
  }
  if (node.id === 'ep') {
    return state.epilogueMessage ? [] : ['mensajito_epilogo'];
  }
  const req = node.requiredItems || [];
  return req.filter((id) => {
    if (ITEMS[id]?.isGreek) return !wasCollected(id) && !hasGreekPiece(id);
    return !wasCollected(id);
  });
}

export function hasAllNodeItems(node) {
  return missingNodeItems(node).length === 0;
}

// ---------- Cinemáticas HD (con sprites reales de pareja y dioses griegos) ----------
export const CUTS = {
  griego: {
    loc: 'plaza_costanera', time: 'noche', cam: 320, dur: 4.8, missionId: 7,
    chars: [
      { who: 'matias', x0: 840, x1: 920, dir: 1 },
      { who: 'hannah', x0: 1090, x1: 1005, dir: -1 },
    ],
    fx: 'sparkle', fxX: 640,
  },
  mano: {
    loc: 'calle_noche', time: 'noche', cam: 0, dur: 4.5,
    coupleSprite: 'pareja_mano',
    chars: [
      { who: 'matias', x0: 560, x1: 620, dir: 1 },
      { who: 'hannah', x0: 730, x1: 665, dir: -1 },
    ],
    fx: 'hearts', fxX: 640,
  },
  beso: {
    loc: 'primer_beso', time: 'interior', cam: 0, dur: 5.5,
    opts: { cortinasCerradas: true, luzTenue: true },
    coupleSprite: 'pareja_beso',
    coupleYOffset: 54,
    chars: [
      { who: 'matias', x0: 560, x1: 625, dir: 1 },
      { who: 'hannah', x0: 740, x1: 668, dir: -1 },
    ],
    fx: 'hearts', fxX: 646,
  },
  propuesta: {
    loc: 'el_atardecer', time: 'noche', cam: 0, dur: 6.2, isGala: true,
    chars: [
      { who: 'matias', x0: 530, x1: 605, dir: 1 },
      { who: 'hannah', x0: 720, x1: 652, dir: -1 },
    ],
    fx: 'fireworks', fxX: 628, big: '¡SÍ, QUIERO!',
  },
  abrazo: {
    loc: 'hannah_enojada', time: 'interior', cam: 0, dur: 4.8,
    opts: { mesaServida: true },
    coupleSprite: 'pareja_sentados_abrazo',
    coupleYOffset: 44,
    chars: [
      { who: 'matias', x0: 660, x1: 720, dir: 1 },
      { who: 'hannah', x0: 820, x1: 765, dir: -1 },
    ],
    fx: 'hearts', fxX: 742,
  },
  hogar: {
    loc: 'hogar', time: 'interior', cam: 0, dur: 5.0, opts: { amueblado: true },
    coupleSprite: 'pareja_mano',
    chars: [
      { who: 'matias', x0: 580, x1: 625, dir: 1 },
      { who: 'hannah', x0: 720, x1: 670, dir: -1 },
    ],
    fx: 'hearts', fxX: 645,
  },
  gato: {
    loc: 'hogar', time: 'interior', cam: 0, dur: 5.4,
    opts: { amueblado: true, rincon: { camita: true, comedero: true, agua: true } },
    chars: [
      { who: 'matias', x0: 560, x1: 560, dir: 1, pose: 'front' },
      { who: 'hannah', x0: 710, x1: 710, dir: -1, pose: 'front' },
      { who: 'cat', x0: 1060, x1: 635, dir: -1 },
    ],
    fx: 'hearts', fxX: 635,
  },
};

// ---------- Snapshots HD para el Álbum ----------
export const SNAPS = {
  facu: { loc: 'facultad', time: 'atardecer', cam: 740, chars: [{ who: 'matias', x: 1335, pose: 'side', dir: 1 }, { who: 'hannah', x: 1415, pose: 'side', dir: -1 }] },
  picnic: { loc: 'plaza_costanera', time: 'verano40', cam: 180, opts: { picnicColocado: true, mateColocado: true }, coupleSprite: 'pareja_sentados_mano', coupleYOffset: PICNIC_COUPLE_Y_OFFSET },
  coqueteos: { loc: 'plaza_costanera', time: 'tarde', cam: 100, chars: [{ who: 'matias', x: 695, pose: 'front' }, { who: 'hannah', x: 775, pose: 'front' }] },
  carta: { loc: 'el_atardecer', time: 'atardecer', cam: 0, opts: { escritorio: true }, chars: [{ who: 'matias', x: 745, pose: 'side', dir: 1 }, { who: 'hannah', x: 825, pose: 'front' }] },
  olimpo: { loc: 'plaza_costanera', time: 'noche', cam: 320, missionId: 7, chars: [{ who: 'matias', x: 920, pose: 'front' }, { who: 'hannah', x: 1015, pose: 'front' }] },
  mano: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_mano' },
  te_quiero: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_acercamiento' },
  beso: { loc: 'primer_beso', time: 'interior', cam: 0, opts: { cortinasCerradas: true, luzTenue: true }, coupleSprite: 'pareja_beso', coupleYOffset: 54 },
  te_amo: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_mano' },
  reconciliacion: { loc: 'hannah_enojada', time: 'interior', cam: 0, opts: { mesaServida: true }, coupleSprite: 'pareja_sentados_abrazo', coupleYOffset: 44 },
  mudanza_matias: { loc: 'mudanza_calle', time: 'tarde', cam: 0, chars: [{ who: 'matias', x: 675, pose: 'front' }, { who: 'hannah', x: 765, pose: 'front' }] },
  dia_dificil: { loc: 'plaza_costanera', time: 'lluvia', cam: 680, chars: [{ who: 'matias', x: 1295, pose: 'side', dir: 1 }, { who: 'hannah', x: 1360, pose: 'side', dir: -1 }] },
  hogar: { loc: 'hogar', time: 'interior', cam: 0, opts: { amueblado: true }, coupleSprite: 'pareja_mano' },
  hogar_suki: {
    loc: 'hogar',
    time: 'interior',
    cam: 0,
    opts: { amueblado: true, rincon: { camita: true, comedero: true, agua: true } },
    chars: [
      { who: 'cat', x: 255, dir: 1, sleep: true },
      { who: 'matias', x: 540, pose: 'front', dir: 1 },
      { who: 'hannah', x: 660, pose: 'front', dir: -1 },
    ],
  },
};

const hogarOpts = () => ({
  amueblado: isDone('a3') || !!flag('a3.fin'),
  rincon: {
    camita: !!(flag('casa.camita') || flag('a4.camita') || state.homeCompleted),
    comedero: !!(flag('casa.comedero') || flag('a4.comedero') || state.homeCompleted),
    agua: !!(flag('casa.comedero') || flag('a4.agua') || state.homeCompleted),
  },
});

const MUEBLES = ['cama', 'mesa', 'lampara', 'cuadro'];
const mueblesCount = () => MUEBLES.filter(has).length;

function talkHannah(ctx, label, act, when) {
  return {
    id: 'hannah_npc',
    get x() { return ctx.hannah.x; },
    label,
    glow: false,
    r: 95,
    promptY: 205,
    when: () => ctx.hannah.visible && (!when || when()),
    act,
  };
}

// ============================================================================
// Ítems repartidos por el mapa para Misión 7 (ropa_matias + ropa_hannah),
// Misión 12 (7 sobres_negros + anillo) y Acto II (mate, muebles_mudanza)
// ============================================================================
export function extras(loc, ctx) {
  const list = [];

  // 1. Prendas de ropa_matias (4) y ropa_hannah (4) — TODAS en locaciones ya desbloqueadas en Misión 7
  const greekCoords = {
    matias_tunica: SPOTS.el_atardecer.arcoIzq + 35,
    hannah_sandalias: SPOTS.el_atardecer.bancoPlaza + 40,
    matias_faja: SPOTS.facultad.bancoDer - 55,
    hannah_cinta: SPOTS.facultad.farolIzq + 45,
    matias_laurel: SPOTS.plaza_costanera.bancoIzq + 40,
    hannah_vestido: SPOTS.plaza_costanera.glorieta - 60,
    matias_sandalias: SPOTS.plaza_costanera.inicio + 470,
    hannah_diadema: SPOTS.plaza_costanera.bancoDer - 130,
  };

  for (const g of ALL_GREEK_ITEMS) {
    if (g.loc !== loc) continue;
    const gx = greekCoords[g.id] || 560;
    list.push({
      id: g.id,
      itemId: g.id,
      x: gx,
      size: 76,
      label: `Recoger: ${g.nombre}`,
      when: () => flag('m7.hunt') && !isDone('m7') && !hasGreekPiece(g.id),
      act: async () => {
        ctx.give(g.id);
        ctx.solve('m7.' + g.id);
        ctx.sparkles(gx);
        const gc = greekCounts();
        if (gc.allCollected) {
          ctx.toast('¡8/8 prendas reunidas! Volvé a la Misión 7 para Vestirse y Dar ropa a Hannah.', 'star');
          ctx.objective('¡Vestuario completo! Volvé a Misión 7 y usá "Vestirse" y "Dar ropa a Hannah"');
        } else {
          ctx.objective(`Ropa de Matías (${gc.mDone}/4) · Ropa de Hannah (${gc.hDone}/4)`);
        }
      },
    });
  }

  // 2. Los 7 sobres_negros (Misión 12) — fuente única ENVELOPE_SPOTS (todos accesibles en M12)
  ENVELOPE_SPOTS.forEach(([eLoc, ex], idx) => {
    if (eLoc !== loc) return;
    const id = 'sobre' + (idx + 1);
    list.push({
      id,
      itemId: id,
      isEnvelope: true,
      x: ex,
      y: 52,
      r: 98,
      promptY: 142,
      size: 64,
      label: `Recoger sobre (${idx + 1}/7)`,
      when: () => flag('m12.hunt') && !isDone('m12') && !wasCollected(id),
      act: async () => {
        ctx.give(id);
        ctx.solve(id);
        ctx.sparkles(ex);
        ctx.refreshEnvelopesWidget?.();
        await ctx.talk([
          ['n', `Sobre negro ${idx + 1}/7: "${FRAGMENTOS[idx]}"`],
          ['m', sobresCount() === 7 ? '¡Ya tengo los 7 sobres negros!' : 'Un fragmento más del poema.', 'feliz'],
        ]);
        const c = sobresCount();
        ctx.objective(c === 7
          ? '¡7/7 sobres! Abrí el Visor de Puzzle en el HUD y armá la frase completa'
          : `Sobres negros recolectados: ${c}/7 (seguí las zonas con ✦ o el panel Sobres)`);
      },
    });
  });

  // 3. El anillo oculto en El Atardecer tras resolver el puzzle de los 7 sobres
  if (loc === 'el_atardecer') {
    list.push({
      id: 'anillo_oculto',
      itemId: 'anillo',
      x: SPOTS.el_atardecer.miradorCentro,
      size: 70,
      hidden: true,
      label: 'Recoger el Anillo oculto bajo el arco',
      when: () => state.puzzleSolved && !has('anillo') && !isDone('m12'),
      act: async () => {
        ctx.give('anillo');
        ctx.solve('anillo');
        ctx.sparkles(SPOTS.el_atardecer.miradorCentro);
        await ctx.talk(DIALOGUES.m12.foundRing);
        ctx.objective('¡Tenés el poema y el anillo! Acercate a Hannah para la propuesta');
      },
    });
  }

  return list;
}

// ---------- Productos del Kiosco El Faro (chipitas, chocolates, trampas + cama y comida para Suki) ----------
export function kioscoProducts() {
  return [
    {
      id: 'suki_camita',
      nombre: `Cama acolchada para ${SUKI}`,
      icon: 'camita_gato',
      desc: `Camita violeta suave para ubicar en el rincón de ${SUKI} en Hogar.`,
      precio: 3200,
      when: () => !!state.homeUnlocked || isDone('a4'),
    },
    {
      id: 'suki_comedero',
      nombre: `Comida rica para ${SUKI}`,
      icon: 'kit_suki',
      desc: `Platito lleno de croquetas nutritivas para ${SUKI} en Hogar.`,
      precio: 2400,
      when: () => !!state.homeUnlocked || isDone('a4'),
    },
    { id: 'chipitas', nombre: 'Chipitas calentitas', icon: 'chipitas', desc: 'Bolsita recién horneada para acompañar el mate.', precio: 1800 },
    { id: 'choco_almendras', nombre: 'Chocolate con leche y almendras', icon: 'chocolates', desc: 'El chocolate favorito de Hannah.', precio: 2600 },
    { id: 'choco_amargo', nombre: 'Chocolate 70% Cacao amargo', icon: 'choco_amargo', desc: 'Tableta oscura muy amarga.', precio: 2700 },
    { id: 'bombones_licor', nombre: 'Caja de bombones con licor', icon: 'bombones_licor', desc: 'Rellenos fuertes de licor.', precio: 4100 },
  ];
}

async function handleKioscoBuy(ctx, prod) {
  if (prod.id === 'suki_camita') {
    if (has('suki_camita') || flag('casa.camita')) {
      await ctx.talk(DIALOGUES.casa.alreadyBoughtItem(`la cama de ${SUKI}`));
      return wasCollected('suki_comedero');
    }
    ctx.give('suki_camita');
    if (wasCollected('suki_comedero')) {
      await ctx.talk(DIALOGUES.casa.boughtBothAtKiosco);
      ctx.objective(`¡Tenés la cama y la comida de ${SUKI}! Volvé a Hogar para armarle su rincón`);
      return true;
    }
    await ctx.talk(DIALOGUES.casa.boughtBedNeedFood);
    ctx.objective(`Ahora llevate también la comida para ${SUKI} del mostrador`);
    return false;
  }
  if (prod.id === 'suki_comedero') {
    if (has('suki_comedero') || flag('casa.comedero')) {
      await ctx.talk(DIALOGUES.casa.alreadyBoughtItem(`la comida de ${SUKI}`));
      return wasCollected('suki_camita');
    }
    ctx.give('suki_comedero');
    if (wasCollected('suki_camita')) {
      await ctx.talk(DIALOGUES.casa.boughtBothAtKiosco);
      ctx.objective(`¡Tenés la cama y la comida de ${SUKI}! Volvé a Hogar para armarle su rincón`);
      return true;
    }
    await ctx.talk(DIALOGUES.casa.boughtFoodNeedBed);
    ctx.objective(`Ahora llevate también la cama acolchada para ${SUKI} del mostrador`);
    return false;
  }
  if (prod.id === 'chipitas') {
    if (!has('chipitas')) ctx.give('chipitas');
    await ctx.talk([['kiosco', '¡Acá tenés las chipitas calentitas! Ideales para unos mates de reconciliación.']]);
    return true;
  }
  if (prod.id === 'choco_almendras') {
    if (!has('chocolates')) ctx.give('chocolates');
    await ctx.talk([['kiosco', '¡Chocolate con leche y almendras! Elegiste justo el que le encanta a Hannah.']]);
    return true;
  }
  if (prod.id === 'choco_amargo' || prod.id === 'bombones_licor') {
    const survived = await ctx.breakHeart(DIALOGUES.a2.wrongChocoBanner);
    return !survived;
  }
  return false;
}

// ============================================================================
// Nodos del Mapa Selector sobre fondo_mapa.jpeg (1280×720)
// ============================================================================
export const NODES = [
  // ===================== ACTO I: LA CONQUISTA (1 a 11) =====================
  {
    id: 'm1', type: 'mission', num: 1, act: 1,
    title: 'El atardecer',
    sub: 'Esquivá distracciones, recogé obligatoriamente tu celular sobre el banco de plaza y sacá la Polaroid del cielo.',
    loc: 'el_atardecer', time: 'atardecer',
    x: 120, y: 580, requires: [], music: 'tierno',
    requiredItems: ['celular', 'foto_polaroid'],
    scene: (ctx) => {
      let sunTimer = 0;
      const maxSun = 32;
      return {
        playerX: 135,
        warmSunsetAlpha: 1,
        hazards: [
          { kind: 'chica_auris', x: 460, minX: 300, maxX: 720, vx: 125 },
        ],
        onHazardHit: () => {
          sunTimer = Math.min(maxSun - 3, sunTimer + 2.8);
          ctx.sfx('soft');
          ctx.toast(DIALOGUES.m1.distractionHit, 'celular');
        },
        onTick: (dt) => {
          if (flag('m1.foto')) return;
          sunTimer += dt;
          const prog = Math.min(1, sunTimer / maxSun);
          ctx.scene.warmSunsetAlpha = Math.max(0, 1 - prog);
          ctx.scene.skyOverlayAlpha = prog * 0.6;
          if (sunTimer >= maxSun) {
            sunTimer = 4;
            ctx.scene.warmSunsetAlpha = 0.85;
            ctx.scene.skyOverlayAlpha = 0.1;
            ctx.toast('¡El sol está bajando! Recogé el celular del banco y encuadrá el cielo.', 'celular');
          }
        },
        objects: [
          // CELULAR APOYADO SOBRE EL BANCO DE MADERA DE LA PLAZA (x=855, y=94 arriba del suelo)
          {
            id: 'celular_banco',
            itemId: 'celular',
            x: SPOTS.el_atardecer.bancoPlaza,
            y: 94,
            size: 64,
            r: 95,
            promptY: 165,
            label: 'Recoger Celular apoyado en el banco de plaza',
            when: () => !has('celular') && !wasCollected('celular'),
            act: async () => {
              ctx.give('celular');
              ctx.sparkles(SPOTS.el_atardecer.bancoPlaza);
              await ctx.talk(DIALOGUES.m1.gotPhone);
              ctx.objective('¡Celular en mano! Ubicate en el mirador central y encuadrá el atardecer');
            },
          },
          {
            id: 'punto_foto_mirador',
            icon: 'foto_polaroid',
            x: SPOTS.el_atardecer.miradorCentro,
            r: 170,
            label: 'Encuadrar el cielo del atardecer',
            when: () => !flag('m1.foto'),
            act: async () => {
              if (!has('celular')) {
                ctx.sfx('soft');
                await ctx.talk(DIALOGUES.m1.needPhoneFirst);
                ctx.objective('¡Indispensable! Recogé primero tu Celular sobre el banco de madera (derecha)');
                return;
              }
              await ctx.mg.camera();
              ctx.set('m1.foto', true);
              ctx.give('foto_polaroid');
              await ctx.talk(DIALOGUES.m1.afterPhoto);
              const entry = {
                id: 'm1',
                title: 'El atardecer',
                caption: 'La Polaroid bajo los arcos que inició nuestra historia.',
                kind: 'photo',
                photo: 'hoy',
              };
              ctx.album(entry);
              await ctx.polaroid(entry);
              await ctx.complete({ bond: 'Un cielo naranja compartido' });
            },
          },
        ],
      };
    },
    async intro(ctx) {
      if (!has('celular')) {
        await ctx.talk(DIALOGUES.m1.intro);
        ctx.objective('Recogé tu Celular sobre el banco de plaza (derecha) antes de sacar la foto');
      } else {
        ctx.objective('Encuadrá el cielo desde el mirador central con tu Celular');
      }
    },
  },

  {
    id: 'm2', type: 'mission', num: 2, act: 1,
    title: 'Ayuda en la facu',
    sub: 'Recogé el 100% de tus apuntes_tp en el campus y hablá con Hannah en 3 pasos.',
    loc: 'facultad', time: 'atardecer',
    x: 270, y: 270, requires: ['m1'], music: 'mapa',
    requiredItems: ['hoja_tp', 'cuaderno_apuntes', 'lapicera_facu', 'contacto'],
    scene: (ctx) => {
      const tpIds = ['hoja_tp', 'cuaderno_apuntes', 'lapicera_facu'];
      const tpCount = () => tpIds.filter(has).length;
      const makeItem = (id, x) => ({
        id, itemId: id, x, size: 64,
        label: `Recoger ${ITEMS[id].nombre}`,
        when: () => !has(id) && !isDone('m2'),
        act: async () => {
          ctx.give(id);
          ctx.sparkles(x);
          const c = tpCount();
          ctx.objective(c < 3 ? `Apuntes del TP recogidos: ${c}/3` : '¡Apuntes completos! Hablá con Hannah junto al banco derecho');
        },
      });
      return {
        playerX: 150,
        hannah: { x: SPOTS.facultad.bancoDer + 40, pose: 'front', dir: -1 },
        hazards: [
          { kind: 'chica_castana', x: 640, minX: 380, maxX: 900, vx: 90, passive: true },
          { kind: 'chico_libro', x: 1120, minX: 940, maxX: 1280, vx: -85, passive: true },
        ],
        objects: [
          makeItem('hoja_tp', SPOTS.facultad.bancoIzq + 20),
          makeItem('cuaderno_apuntes', SPOTS.facultad.centro - 60),
          makeItem('lapicera_facu', SPOTS.facultad.cartelera - 50),
          talkHannah(ctx, 'Hablar con Hannah', async () => {
            if (tpCount() < 3) {
              await ctx.talk(DIALOGUES.m2.missingItems);
              ctx.objective(`Recogé los 3 materiales de apuntes_tp antes de hablar (${tpCount()}/3)`);
              return;
            }
            await ctx.walk('m', ctx.hannah.x - 90);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m2.step1Prompt, DIALOGUES.m2.step1))) return;
            if (!(await ctx.askStrict(DIALOGUES.m2.step2Prompt, DIALOGUES.m2.step2))) return;
            if (!(await ctx.askStrict(DIALOGUES.m2.step3Prompt, DIALOGUES.m2.step3))) return;

            ctx.give('contacto');
            ctx.contact('hannah');
            ctx.chat('hannah', 'ella', '¡Hola Mati! Soy Hannah 😊');
            ctx.chat('hannah', 'yo', '¡Agendada, Hannah! Mil gracias por la ayuda con el TP 🙌');
            ctx.album({ id: 'm2', title: 'Ayuda en la facu', caption: 'El TP destrabado y el contacto de Hannah agendado.', kind: 'photo', photo: 'polaroid_facu' });
            await ctx.complete({ bond: 'Compañeros de cursada' });
          }),
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m2.intro);
      ctx.objective('Recogé Hoja del TP, Cuaderno de apuntes y Lapicera por el campus (0/3)');
    },
  },

  {
    id: 'm3', type: 'mission', num: 3, act: 1,
    title: 'Invitación a cita',
    sub: 'Prepará los 3 elementos de la salida e invitá a Hannah por chat al picnic con 40°C.',
    loc: 'plaza_costanera', time: 'tarde',
    x: 455, y: 185, requires: ['m2'], music: 'tierno',
    requiredItems: ['clima_40c', 'agenda_plan', 'mapa_plaza'],
    scene: (ctx) => {
      const prepIds = ['clima_40c', 'agenda_plan', 'mapa_plaza'];
      const prepCount = () => prepIds.filter(has).length;
      const makePrep = (id, x) => ({
        id, itemId: id, x, size: 64,
        label: `Recoger ${ITEMS[id].nombre}`,
        when: () => !has(id) && !isDone('m3'),
        act: async () => {
          ctx.give(id);
          ctx.sparkles(x);
          const c = prepCount();
          ctx.objective(c < 3 ? `Preparación de la invitación: ${c}/3` : 'Sentate en el banco de madera para invitar a Hannah por chat');
        },
      });
      return {
        playerX: 150,
        objects: [
          makePrep('agenda_plan', SPOTS.plaza_costanera.bancoIzq),
          makePrep('clima_40c', SPOTS.plaza_costanera.fuente),
          makePrep('mapa_plaza', SPOTS.plaza_costanera.glorieta),
          {
            id: 'banco_chat', icon: 'phone', x: SPOTS.plaza_costanera.bancoDer, y: 86,
            label: 'Abrir chat e invitar a Hannah al picnic',
            when: () => !isDone('m3'),
            act: async () => {
              if (prepCount() < 3) {
                await ctx.talk(DIALOGUES.m3.needPrep);
                return;
              }
              const ok = await ctx.chatDecision('hannah', DIALOGUES.m3.chatStart, [
                DIALOGUES.m3.step1,
                DIALOGUES.m3.step2,
                DIALOGUES.m3.step3,
              ]);
              if (!ok) return;
              // Consumimos las notas de preparación (collectedEver ya registró el 100%)
              ['clima_40c', 'agenda_plan', 'mapa_plaza'].forEach((id) => ctx.take(id));
              ctx.agenda('Sábado 17:30 — Picnic con mate a 40°C en la Plaza Costanera 🧺🧉');
              ctx.hearts();
              await ctx.complete({ bond: 'Picnic en la costanera confirmado' });
            },
          },
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m3.intro);
      ctx.objective('Recogé Agenda, Pronóstico 40°C y Mapa de la Plaza por el parque (0/3)');
    },
  },

  {
    id: 'm4', type: 'mission', num: 4, act: 1,
    title: 'La cita: Picnic con 40°C',
    sub: 'Disculpate por llegar tarde, recogé y extendé la manta_picnic y tomá mate (solo mate) con 40°C.',
    loc: 'plaza_costanera', time: 'verano40', tempBadge: '40°C',
    x: 325, y: 455, requires: ['m3'], music: 'tierno',
    requiredItems: ['manta_picnic', 'mate'],
    scene: (ctx) => {
      const picIds = ['manta_picnic', 'mate'];
      const picCount = () => picIds.filter(has).length;
      return {
        playerX: 160,
        heat40: true,
        coupleYOffset: PICNIC_COUPLE_Y_OFFSET,
        coupleCenterX: SPOTS.plaza_costanera.mantaPicnic - 18,
        locOpts: { picnicColocado: !!flag('m4.armado'), mateColocado: !!flag('m4.armado') },
        hannah: {
          x: SPOTS.plaza_costanera.mantaPicnic + 120,
          pose: 'front',
          dir: -1,
          emote: flag('m4.disculpado') ? null : 'angry',
        },
        objects: [
          {
            id: 'item_manta', itemId: 'manta_picnic', x: 420, size: 70,
            label: 'Recoger Manta de picnic',
            when: () => flag('m4.disculpado') && !flag('m4.armado') && !has('manta_picnic'),
            act: async () => {
              ctx.give('manta_picnic');
              ctx.sparkles(420);
              ctx.objective(picCount() < 2 ? 'Ítems del picnic: 1/2 (falta el Mate)' : 'Extendé la manta y el mate sobre el pasto central');
            },
          },
          {
            id: 'item_mate', itemId: 'mate', x: 1290, size: 72,
            label: 'Recoger Mate, termo y bombilla',
            when: () => flag('m4.disculpado') && !flag('m4.armado') && !has('mate'),
            act: async () => {
              ctx.give('mate');
              ctx.sparkles(1290);
              ctx.objective(picCount() < 2 ? 'Ítems del picnic: 1/2 (falta la Manta)' : 'Extendé la manta y el mate sobre el pasto central');
            },
          },
          {
            id: 'extender_manta', icon: 'manta_picnic', x: SPOTS.plaza_costanera.mantaPicnic,
            label: 'Extender manta_picnic y apoyar el mate',
            when: () => flag('m4.disculpado') && !flag('m4.armado') && picCount() === 2,
            act: async () => {
              ctx.set('m4.armado', true);
              ctx.take('manta_picnic');
              ctx.rebuild({ picnicColocado: true, mateColocado: true });
              ctx.sparkles(SPOTS.plaza_costanera.mantaPicnic);
              ctx.toast('¡Manta extendida y mate listo bajo los 40°C!', 'mate');
              ctx.objective('Hablá con Hannah para compartir los mates del picnic');
            },
          },
          talkHannah(ctx, 'Hablar con Hannah', async () => {
            await ctx.walk('m', ctx.hannah.x - 95);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!flag('m4.disculpado')) {
              if (!(await ctx.askStrict(DIALOGUES.m4.latePrompt, DIALOGUES.m4.lateChoices))) return;
              ctx.set('m4.disculpado', true);
              ctx.hannah.emote = null;
              ctx.mood('tranquila');
              ctx.objective('Recogé la Manta de picnic (izquierda) y el Mate (derecha) (0/2)');
              return;
            }
            if (!flag('m4.armado')) {
              await ctx.talk(DIALOGUES.m4.needPicnicItems);
              return;
            }

            ctx.scene.coupleSprite = 'pareja_sentados_mano';
            if (!(await ctx.askStrict(DIALOGUES.m4.ritualPrompt, DIALOGUES.m4.ritualChoices))) {
              ctx.scene.coupleSprite = null;
              return;
            }

            ctx.hearts(12);
            // Consumimos el mate de esta cita para que en el Acto II (a1) Matías prepare uno fresco
            ctx.take('mate');
            ctx.album({
              id: 'm4',
              title: 'Picnic y mate a 40°C',
              caption: 'Manta a cuadros, 40 grados de verano y un termo de mate compartido.',
              kind: 'photo',
              photo: 'polaroid_picnic',
            });
            await ctx.complete({ bond: 'Cómplices del mate a 40°C' });
          }),
        ],
      };
    },
    async intro(ctx) {
      ctx.mood('molesta');
      await ctx.talk(DIALOGUES.m4.intro);
      ctx.objective('Disculpate sinceramente con Hannah por llegar tarde');
    },
  },

  {
    id: 'm5', type: 'mission', num: 5, act: 1,
    title: 'Distintos coqueteos',
    sub: 'Hannah quedó apenada por el intento de beso. Juntá los 3 detalles, hacela reír para sacarle la vergüenza y superá el timing.',
    loc: 'plaza_costanera', time: 'tarde',
    x: 445, y: 485, requires: ['m4'], music: 'fiesta',
    requiredItems: ['flor_azul', 'dije_brillo', 'frasco_luz'],
    scene: (ctx) => {
      const gIds = ['flor_azul', 'dije_brillo', 'frasco_luz'];
      const gCount = () => gIds.filter(has).length;
      let laugh = Math.min(100, Number(flag('m5.laugh') || 0));
      const syncShame = () => {
        ctx.updateShameWidget({ laugh, itemsDone: gCount(), itemsTotal: gIds.length, jokeDone: !!flag('m5.joke') });
      };
      const addLaugh = (delta) => {
        laugh = Math.max(0, Math.min(100, laugh + delta));
        ctx.set('m5.laugh', laugh);
        syncShame();
      };
      const makeDetail = (id, x) => ({
        id, itemId: id, x, size: 62,
        label: `Recoger ${ITEMS[id].nombre}`,
        when: () => !has(id) && !isDone('m5'),
        act: async () => {
          ctx.give(id);
          ctx.sparkles(x);
          addLaugh(10);
          const c = gCount();
          ctx.objective(c < 3
            ? `Detalles: ${c}/3 · Risa: ${laugh}% (sacale la vergüenza a Hannah)`
            : '¡Tenés los 3 detalles! Si falta risa, hacé tu pose torpe o acercate a Hannah');
        },
      });
      return {
        playerX: 160,
        hannah: { x: SPOTS.plaza_costanera.fuente + 95, pose: 'front', dir: -1, emote: laugh >= 65 ? null : 'tear' },
        objects: [
          makeDetail('flor_azul', 340),
          makeDetail('dije_brillo', 1180),
          makeDetail('frasco_luz', 1590),
          {
            id: 'm5_pose_torpe', icon: 'heart', x: SPOTS.plaza_costanera.fuente - 110, size: 60,
            label: DIALOGUES.m5.jokeSpotLabel,
            when: () => !flag('m5.joke') && !isDone('m5'),
            act: async () => {
              ctx.set('m5.joke', true);
              await ctx.talk(DIALOGUES.m5.jokeSpotLines);
              ctx.hannah.emote = 'heart';
              ctx.sparkles(ctx.hannah.x);
              addLaugh(35);
              ctx.objective(`¡La hiciste tentar! Risa: ${laugh}% · Detalles: ${gCount()}/3`);
            },
          },
          talkHannah(ctx, 'Coquetear y hacer reír a Hannah', async () => {
            if (gCount() < 3) {
              await ctx.talk(DIALOGUES.m5.missingGestures);
              return;
            }
            await ctx.walk('m', ctx.hannah.x - 88);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!flag('m5.icebroken')) {
              const ok0 = await ctx.askStrict(DIALOGUES.m5.embarrassmentIntro, DIALOGUES.m5.embarrassmentChoices, {
                onFail: () => addLaugh(-15),
              });
              if (!ok0) return;
              ctx.set('m5.icebroken', true);
              addLaugh(25);
              ctx.hannah.emote = null;
              ctx.mood('tranquila');
            }

            const ok1 = await ctx.askStrict(DIALOGUES.m5.flirt1Prompt, DIALOGUES.m5.flirt1, {
              onFail: () => addLaugh(-15),
            });
            if (!ok1) return;
            addLaugh(15);

            const ok = await ctx.mg.timing({
              title: 'Sostener la mirada en el momento justo',
              text: 'Apretá cuando el marcador pase por la zona cálida.',
              rounds: 2,
              strict: true,
            });
            if (!ok) {
              addLaugh(-15);
              if (!(await ctx.breakHeart('Perdiste el timing de la réplica. Intentá con más calma.'))) return;
              return;
            }
            const ok2 = await ctx.askStrict(DIALOGUES.m5.flirt2Prompt, DIALOGUES.m5.flirt2, {
              onFail: () => addLaugh(-15),
            });
            if (!ok2) return;
            addLaugh(15);

            if (laugh < 100) {
              await ctx.talk([['h', 'Me hacés sonreír, pero todavía me falta una risita más para olvidarme del papelón… ¡hacé tu pose torpe junto a la fuente!', 'complice']]);
              ctx.objective(`¡Casi! Hacé la pose torpe junto a la fuente (Risa: ${laugh}%/100%)`);
              return;
            }

            ctx.hannah.emote = 'heart';
            ctx.mood('feliz');
            ctx.hearts();
            ctx.album({ id: 'm5', title: 'Tarde de coqueteos', caption: 'Se fue la vergüenza entre risas, detalles brillantes y miradas.', kind: 'scene', snap: 'coqueteos' });
            await ctx.complete({ bond: 'Risas cómplices que vencen la vergüenza' });
          }),
        ],
      };
    },
    async intro(ctx) {
      ctx.mood('molesta');
      await ctx.talk(DIALOGUES.m5.intro);
      ctx.updateShameWidget({ laugh: Number(flag('m5.laugh') || 0), itemsDone: 0, itemsTotal: 3, jokeDone: !!flag('m5.joke') });
      ctx.objective('Recogé los 3 detalles, hacé tu pose torpe y hacé reír a Hannah (0%)');
    },
  },

  {
    id: 'm6', type: 'mission', num: 6, act: 1,
    title: 'La carta',
    sub: 'Hannah pide una carta en El Atardecer: juntá papel, lapicera y sobre, y redactala en el escritorio.',
    loc: 'el_atardecer', time: 'atardecer',
    x: 205, y: 535, requires: ['m5'], music: 'tierno',
    requiredItems: ['papel_carta', 'lapicera_carta', 'sobre_lacre', 'carta'],
    scene: (ctx) => {
      const supIds = ['papel_carta', 'lapicera_carta', 'sobre_lacre'];
      const hasSupplies = () => supIds.every(has);
      const makeSup = (id, x, y = 48) => ({
        id, itemId: id, x, y, size: 60,
        label: `Recoger ${ITEMS[id].nombre}`,
        when: () => flag('m6.requested') && !has(id) && !flag('m6.draftReady'),
        act: async () => {
          ctx.give(id);
          ctx.sparkles(x);
          const c = supIds.filter(has).length;
          ctx.objective(c < 3 ? `Materiales de la carta: ${c}/3` : 'Andá al escritorio central para redactar la carta');
        },
      });
      return {
        playerX: 160,
        locOpts: { escritorio: true },
        hannah: {
          x: SPOTS.el_atardecer.arcoDer - 95,
          pose: 'front',
          dir: -1,
          emote: flag('m6.requested') ? null : '!',
        },
        objects: [
          makeSup('papel_carta', SPOTS.el_atardecer.bancoPlaza, 106),
          makeSup('lapicera_carta', 310),
          makeSup('sobre_lacre', 480),
          {
            id: 'usar_escritorio', icon: 'carta', x: SPOTS.el_atardecer.escritorio, r: 95, promptY: 165,
            label: 'Escribir la carta en el escritorio',
            when: () => flag('m6.requested') && !flag('m6.draftReady'),
            act: async () => {
              if (!hasSupplies()) {
                await ctx.talk(flag('m6.rejectedOnce') ? DIALOGUES.m6.needNewSheet : DIALOGUES.m6.needSupplies);
                return;
              }
              const written = await ctx.mg.writeLetter(state.letterText || '');
              if (written === null) return;
              state.letterText = written;
              ctx.set('m6.draftReady', true);
              ctx.toast('Carta lista en el sobre. Entregásela a Hannah.', 'carta');
              ctx.objective('Llevale la carta a Hannah (derecha)');
            },
          },
          talkHannah(ctx, 'Hablar con Hannah', async () => {
            if (!flag('m6.requested')) {
              await ctx.talk(DIALOGUES.m6.request);
              ctx.set('m6.requested', true);
              ctx.hannah.emote = null;
              ctx.objective('Recogé Hoja en blanco (banco), Lapicera y Sobre con lacre (0/3)');
              return;
            }
            if (!flag('m6.draftReady')) {
              await ctx.talk([['h', 'Juntá tus cosas y redactala tranquila en el escritorio, acá te espero.', 'complice']]);
              return;
            }
            const check = validateLetter(state.letterText);
            if (!check.ok) {
              ctx.set('m6.draftReady', false);
              ctx.set('m6.rejectedOnce', true);
              ctx.take('papel_carta');
              await ctx.talk(check.hannahReply);
              if (!(await ctx.breakHeart(check.banner))) return;
              ctx.objective('Recogé una nueva Hoja en blanco sobre el banco y reescribí la carta');
              return;
            }
            await ctx.talk(check.hannahReply);
            ['papel_carta', 'lapicera_carta', 'sobre_lacre'].forEach((id) => ctx.take(id));
            ctx.give('carta');
            ctx.hannah.emote = 'heart';
            ctx.hearts();
            ctx.album({ id: 'm6', title: 'La carta en el mirador', caption: 'Escrita de puño y letra frente al cielo del canal.', kind: 'scene', snap: 'carta' });
            await ctx.complete({ bond: 'Una carta guardada en el alma' });
          }),
        ],
      };
    },
    async intro(ctx) {
      if (!flag('m6.requested')) {
        await ctx.talk(DIALOGUES.m6.intro);
        ctx.objective('Acercate a Hannah (!) a la derecha');
      } else {
        ctx.objective(flag('m6.draftReady') ? 'Entregale la carta a Hannah' : 'Recogé papel, lapicera y sobre, y redactá la carta en el escritorio');
      }
    },
  },

  {
    id: 'm7', type: 'mission', num: 7, act: 1,
    title: 'Juego de roles: Dioses griegos',
    sub: `Buscá toda ropa_matias (${GREEK_MATIAS_IDS.length}/${GREEK_MATIAS_IDS.length}) y ropa_hannah (${GREEK_HANNAH_IDS.length}/${GREEK_HANNAH_IDS.length}) en los nodos con ✦, vístanse ambos y actúen el rol.`,
    loc: 'plaza_costanera', time: 'noche',
    x: 900, y: 255, requires: ['m6'], music: 'fiesta',
    requiredItems: ALL_GREEK_ITEMS.map((g) => g.id),
    scene: (ctx) => ({
      playerX: 520,
      matiasGreek: state.matiasDressedGreek,
      hannahGreek: state.hannahDressedGreek,
      hannah: {
        x: 980,
        pose: 'front',
        dir: -1,
        emote: greekCounts().allCollected && !greekCounts().bothDressed ? '!' : null,
      },
      objects: [
        talkHannah(ctx, 'Hablar con Hannah (Olimpo)', async () => {
          const gc = greekCounts();
          if (!gc.allCollected) {
            await ctx.talk(DIALOGUES.m7.stillMissing(gc.mDone, gc.hDone));
            return;
          }
          if (!gc.bothDressed) {
            await ctx.promptGreekDressing();
            return;
          }
          await ctx.runGreekRoleplay();
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('m7.hunt')) {
        await ctx.talk(DIALOGUES.m7.intro);
        ctx.set('m7.hunt', true);
        for (const g of ALL_GREEK_ITEMS) ctx.clue('m7.' + g.id, `${g.nombre}: ${g.pista}`);
        ctx.toast('Checklist de Vestuario del Olimpo activo en pantalla', 'star');
      }
      const gc = greekCounts();
      if (!gc.allCollected) {
        const missNames = [...gc.mMissing, ...gc.hMissing].map((g) => g.nombre).join(', ');
        ctx.objective(`Ropa de Matías (${gc.mDone}/${gc.mTotal}) · Ropa de Hannah (${gc.hDone}/${gc.hTotal}) — Falta: ${missNames}`);
      } else if (!gc.bothDressed) {
        ctx.objective(`¡${gc.mTotal + gc.hTotal}/${gc.mTotal + gc.hTotal} prendas listas! Tocá "Vestirse" y "Dar ropa a Hannah"`);
      } else {
        ctx.objective('¡Ambos son Dioses Griegos! Hablá con Hannah para el teatro del Olimpo');
      }
    },
  },

  {
    id: 'm8', type: 'mission', num: 8, act: 1,
    title: 'Darse la mano',
    sub: 'En la Calle de Noche, encontrá el momento tranquilo y entrelazá tu mano con la de Hannah.',
    loc: 'calle_noche', time: 'noche',
    x: 685, y: 575, requires: ['m7'], music: 'noche',
    requiredItems: [],
    scene: (ctx) => ({
      playerX: 150,
      hannah: { x: SPOTS.calle_noche.guirnaldas + 45, pose: 'front', dir: -1 },
      objects: [
        {
          id: 'posta_serena', icon: 'heart', x: SPOTS.calle_noche.posta1,
          label: 'Respirar bajo la primera farola nocturna',
          when: () => !flag('m8.posta'),
          act: async () => {
            ctx.set('m8.posta', true);
            ctx.sparkles(SPOTS.calle_noche.posta1);
            ctx.objective('Acercate con calma a Hannah bajo las luces');
          },
        },
        talkHannah(ctx, 'Acercarte a Hannah', async () => {
          if (!flag('m8.posta')) {
            await ctx.talk([['mp', 'Primero paso por el destello tranquilo bajo la farola izquierda para bajar las revoluciones.']]);
            return;
          }
          await ctx.walk('m', ctx.hannah.x - 75);
          ctx.player.pose = 'side'; ctx.player.dir = 1;
          ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

          const pick = await ctx.choose('Caminan casi rozándose los dedos bajo las luces nocturnas:', [
            'Acercar tu mano despacio leyendo su ritmo',
            'Manotearle la mano de golpe sin aviso',
          ]);
          if (pick === 1) {
            if (!(await ctx.breakHeart(DIALOGUES.m8.rushedChoice))) return;
            return;
          }
          const ok = await ctx.mg.timing({
            title: 'Entrelazar las manos con timing suave',
            text: 'Tocá cuando el pulso llegue al anillo exterior.',
            style: 'pulso',
            rounds: 3,
            strict: true,
          });
          if (!ok) {
            if (!(await ctx.breakHeart(DIALOGUES.m8.rushedChoice))) return;
            return;
          }
          await ctx.cutscene('mano', 'Sus dedos se entrelazan bajo las farolas de la noche.');
          ctx.scene.coupleSprite = 'pareja_mano';
          await ctx.talk(DIALOGUES.m8.afterHand);
          ctx.hearts();
          ctx.album({ id: 'm8', title: 'De la mano', caption: 'El instante exacto en la Calle de Noche.', kind: 'scene', snap: 'mano' });
          await ctx.complete({ bond: 'Caminando de la mano' });
        }),
      ],
    }),
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m8.intro);
      ctx.objective('Pasá por el punto de calma bajo la farola y acercate a Hannah');
    },
  },

  {
    id: 'm9', type: 'mission', num: 9, act: 1,
    title: 'El primer "te quiero"',
    sub: 'Superá el tramo nocturno saltando obstáculos para juntar las notas de coraje y la rosa blanca, y hablá desde el corazón.',
    loc: 'calle_noche', time: 'noche',
    x: 845, y: 610, requires: ['m8'], music: 'noche',
    requiredItems: REQUIRED_M9_ITEMS,
    scene: (ctx) => {
      const allM9Ready = () => REQUIRED_M9_ITEMS.every(wasCollected);
      const launchM9RunAndConfess = async () => {
        if (!allM9Ready()) {
          const ok = await ctx.runDexterity({
            loc: 'calle_noche',
            groundY: 636,
            scrollSpeed: 275,
            spacing: [460, 540],
            showHannah: false,
            counterLabel: 'Coraje y rosa',
            requiredIds: REQUIRED_M9_ITEMS,
            collectibleVisuals: {
              m9_coraje_1: { sheet: 'noche', sprite: 'nota_coraje', altY: 54, size: 58 },
              m9_coraje_2: { sheet: 'noche', sprite: 'chispa_corazon', altY: 132, size: 56 },
              m9_coraje_3: { sheet: 'noche', sprite: 'nota_coraje', altY: 124, size: 58 },
              rosa_blanca: { altY: 58, size: 64 },
            },
            obstaclePool: [
              { sheet: 'noche', sprite: 'charco', w: 108, h: 46 },
              { sheet: 'noche', sprite: 'macetero', w: 98, h: 66 },
              { sheet: 'noche', sprite: 'macetas', w: 72, h: 74 },
              { sheet: 'noche', sprite: 'rama', w: 104, h: 56 },
              { sheet: 'noche', sprite: 'banco_noche', w: 104, h: 68 },
            ],
            cheers: DIALOGUES.m9.dexterityCheers,
            stumbleBanner: DIALOGUES.m9.dexterityHit,
          });
          if (!ok) return;
          await ctx.talk(DIALOGUES.m9.dexterityDone);
        }
        await ctx.walk('m', ctx.hannah.x - 74);
        ctx.player.pose = 'side'; ctx.player.dir = 1;
        ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

        if (!(await ctx.askStrict(DIALOGUES.m9.prompt, DIALOGUES.m9.choices))) return;
        ctx.take('rosa_blanca');
        ctx.scene.coupleSprite = 'pareja_mano';
        ctx.hearts(10);
        ctx.album({ id: 'm9', title: 'El primer "te quiero"', caption: 'Sinceridad pura bajo las farolas.', kind: 'scene', snap: 'te_quiero' });
        await ctx.complete({ bond: 'Te quiero' });
      };

      return {
        playerX: 220,
        hannah: { x: SPOTS.calle_noche.farolDer - 45, pose: 'front', dir: -1 },
        runConfession: launchM9RunAndConfess,
        objects: [
          talkHannah(ctx, 'Hablar a corazón abierto con Hannah', launchM9RunAndConfess),
        ],
      };
    },
    async intro(ctx) {
      if (!REQUIRED_M9_ITEMS.every(wasCollected)) {
        await ctx.talk(DIALOGUES.m9.intro);
        await ctx.scene.runConfession();
      } else {
        ctx.objective('Acercate a Hannah bajo el farol derecho para decirle lo que sentís');
      }
    },
  },

  {
    id: 'm10', type: 'mission', num: 10, act: 1,
    title: 'El primer beso',
    sub: 'En el departamento, cubrí los 5 puntos de la escena, pasá la coartada sin delatar a Hannah y viví el primer beso.',
    loc: 'primer_beso', time: 'interior',
    x: 1150, y: 150, requires: ['m9'], music: 'noche',
    requiredItems: [],
    scene: (ctx) => {
      const spotOrder = ['cortinas', 'mesa', 'puerta', 'luz_celu', 'nota_coartada'];
      const spotCoords = {
        cortinas: { x: SPOTS.primer_beso.ventana - 175, y: 270, promptY: 295, icon: 'mapa_doblado' },
        mesa: { x: SPOTS.primer_beso.mesa, y: 150, promptY: 215, emoji: '☕', emojiSize: 44 },
        puerta: { x: SPOTS.primer_beso.puerta - 15, y: 185, promptY: 255, icon: 'agenda_contacto' },
        luz_celu: { x: SPOTS.primer_beso.lampara + 20, y: 195, promptY: 255, icon: 'celular' },
        nota_coartada: { x: SPOTS.primer_beso.biblioteca + 15, y: 190, promptY: 245, icon: 'papel_blanco' },
      };
      const spotsDone = () => spotOrder.filter((k) => flag('m10.' + k)).length;
      const roomOpts = () => ({
        cortinasCerradas: !!flag('m10.cortinas'),
        luzTenue: !!flag('m10.luz_celu'),
      });
      let suspicion = flag('m10.alibiOk') ? 8 : 18;
      let alertTimer = 0;
      let alertActive = false;

      const syncWidget = () => {
        ctx.updateKissWidget({
          spots: spotOrder.map((k) => ({ key: k, label: MISSION10_CUSTOM.roomSpots[k].short, done: !!flag('m10.' + k) })),
          doneCount: spotsDone(),
          total: spotOrder.length,
          alibiOk: !!flag('m10.alibiOk'),
          suspicion: Math.round(suspicion),
          alert: alertActive ? MISSION10_CUSTOM.alertText : '',
          callerLabel: MISSION10_CUSTOM.callerLabel,
        });
      };

      const triggerAlibiEvent = async () => {
        if (flag('m10.alibiOk')) return true;
        alertActive = false;
        syncWidget();
        ctx.sfx('soft');
        await ctx.talk([['n', MISSION10_CUSTOM.alibiCall.incomingMsg]]);
        const ok = await ctx.askStrict(MISSION10_CUSTOM.alibiCall.prompt, MISSION10_CUSTOM.alibiCall.choices);
        if (!ok) {
          suspicion = 25;
          syncWidget();
          return false;
        }
        ctx.set('m10.alibiOk', true);
        suspicion = 5;
        syncWidget();
        return true;
      };

      const makeSpot = (key) => {
        const cfg = MISSION10_CUSTOM.roomSpots[key];
        const pos = spotCoords[key];
        return {
          id: 'm10_' + key,
          icon: pos.icon || null,
          emoji: pos.emoji || null,
          emojiSize: pos.emojiSize || 42,
          x: pos.x,
          y: pos.y,
          promptY: pos.promptY,
          r: 82,
          size: 54,
          label: cfg.label,
          when: () => !flag('m10.' + key) && !isDone('m10'),
          act: async () => {
            ctx.set('m10.' + key, true);
            alertActive = false;
            suspicion = Math.max(8, suspicion - 10);
            ctx.sparkles(pos.x);
            if (key === 'cortinas' || key === 'luz_celu') {
              ctx.rebuild(roomOpts());
            }
            await ctx.talk(cfg.lines);
            const c = spotsDone();
            syncWidget();

            if (c === 3 && !flag('m10.alibiOk')) {
              const passed = await triggerAlibiEvent();
              if (!passed) return;
            }

            if (c < spotOrder.length) {
              ctx.objective(`Cubrir el departamento: ${c}/${spotOrder.length} puntos`);
            } else if (!flag('m10.alibiOk')) {
              ctx.objective(`¡Atención! Cubrí la llamada/mensaje de ${MISSION10_CUSTOM.callerLabel}`);
              await triggerAlibiEvent();
              if (flag('m10.alibiOk')) {
                ctx.objective('¡Escena cubierta y coartada salvada! Acercate a Hannah');
              }
            } else {
              ctx.objective('¡Escena cubierta y coartada salvada! Acercate a Hannah');
            }
          },
        };
      };

      return {
        playerX: SPOTS.primer_beso.inicio,
        playerYOff: -48,
        coupleYOffset: 54,
        coupleCenterX: 645,
        locOpts: roomOpts(),
        hannah: { x: 845, pose: 'front', dir: -1, yOff: -48, emote: null },
        onTick: (dt) => {
          if (isDone('m10') || (spotsDone() === spotOrder.length && flag('m10.alibiOk'))) return;
          suspicion = Math.min(100, suspicion + dt * (alertActive ? 3.8 : 1.15));
          alertTimer += dt;
          if (!alertActive && alertTimer > 14) {
            alertActive = true;
            alertTimer = 0;
            ctx.sfx('soft');
            ctx.toast(MISSION10_CUSTOM.alertText, 'phone');
          }
          if (suspicion >= 100) {
            suspicion = 28;
            alertActive = false;
            syncWidget();
            ctx.scene.busy = true;
            ctx.breakHeart(MISSION10_CUSTOM.suspectMaxBanner).finally(() => {
              if (ctx.scene) ctx.scene.busy = false;
            });
            return;
          }
          syncWidget();
        },
        objects: [
          ...spotOrder.map(makeSpot),
          talkHannah(ctx, 'Acercarte a Hannah', async () => {
            if (spotsDone() < spotOrder.length) {
              await ctx.talk(MISSION10_CUSTOM.needAllSpots);
              return;
            }
            if (!flag('m10.alibiOk')) {
              const ok = await triggerAlibiEvent();
              if (!ok) return;
            }
            await ctx.walk('h', 690);
            await ctx.walk('m', 595);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m10.beforeKissPrompt, DIALOGUES.m10.beforeKissChoices))) return;
            await ctx.mg.breath({
              title: 'Calma y respiración en el departamento',
              text: 'Mantené apretado al inhalar y soltá al exhalar siguiendo el círculo.',
              cycles: 2,
            });
            await ctx.cutscene('beso', 'Cortinas cerradas, coartada intacta y el primer beso de Matías y Hannah.');
            ctx.scene.coupleSprite = 'pareja_beso';
            await ctx.talk(DIALOGUES.m10.afterKiss);
            ctx.album({ id: 'm10', title: 'El primer beso', caption: 'En el departamento, cómplices y a salvo de todo.', kind: 'scene', snap: 'beso' });
            await ctx.complete({ bond: 'Primer beso inolvidable' });
          }),
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m10.intro);
      ctx.objective('Cubrí los 5 puntos del departamento (cortinas, mesa, puerta, lámpara/celular y nota)');
    },
  },

  {
    id: 'm11', type: 'mission', num: 11, act: 1,
    title: 'El primer "te amo"',
    sub: 'Sorteá el paseo nocturno con agilidad juntando las 4 chispas de emoción y confesale tu amor a Hannah.',
    loc: 'calle_noche', time: 'noche',
    x: 1060, y: 215, requires: ['m10'], music: 'tierno',
    requiredItems: REQUIRED_M11_ITEMS,
    scene: (ctx) => {
      const allM11Ready = () => REQUIRED_M11_ITEMS.every(wasCollected);
      const launchM11RunAndConfess = async () => {
        if (!allM11Ready()) {
          const ok = await ctx.runDexterity({
            loc: 'calle_noche',
            groundY: 636,
            scrollSpeed: 330,
            spacing: [395, 485],
            showHannah: false,
            counterLabel: 'Chispas de emoción',
            requiredIds: REQUIRED_M11_ITEMS,
            collectibleVisuals: {
              m11_chispa_1: { sheet: 'noche', sprite: 'chispa_corazon', altY: 138, size: 58 },
              m11_chispa_2: { sheet: 'noche', sprite: 'chispa_nota', altY: 56, size: 56 },
              m11_chispa_3: { sheet: 'noche', sprite: 'farolito', altY: 144, size: 60 },
              m11_chispa_4: { sheet: 'noche', sprite: 'chispa_corazon', altY: 128, size: 60 },
            },
            obstaclePool: [
              { sheet: 'noche', sprite: 'valla_farol', w: 96, h: 74 },
              { sheet: 'noche', sprite: 'muro_bajo', w: 108, h: 60 },
              { sheet: 'noche', sprite: 'bicicleta', w: 106, h: 76 },
              { sheet: 'noche', sprite: 'cajones_barril', w: 102, h: 72 },
              { sheet: 'noche', sprite: 'charco', w: 110, h: 48 },
              { sheet: 'noche', sprite: 'rama', w: 104, h: 58 },
            ],
            cheers: DIALOGUES.m11.dexterityCheers,
            stumbleBanner: DIALOGUES.m11.dexterityHit,
          });
          if (!ok) return;
          await ctx.talk(DIALOGUES.m11.dexterityDone);
        }
        await ctx.walk('m', ctx.hannah.x - 72);
        ctx.player.pose = 'side'; ctx.player.dir = 1;
        ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

        if (!(await ctx.askStrict(DIALOGUES.m11.prompt, DIALOGUES.m11.choices))) return;
        ctx.scene.coupleSprite = 'pareja_mano';
        ctx.hearts(14);
        ctx.album({ id: 'm11', title: 'El primer "te amo"', caption: 'Confesión mutua bajo las luces nocturnas.', kind: 'scene', snap: 'te_amo' });
        await ctx.complete({ bond: 'Te amo' });
      };

      return {
        playerX: 210,
        hannah: { x: 1045, pose: 'front', dir: -1 },
        runConfession: launchM11RunAndConfess,
        objects: [
          talkHannah(ctx, 'Confesar "te amo" a Hannah', launchM11RunAndConfess),
        ],
      };
    },
    async intro(ctx) {
      if (!REQUIRED_M11_ITEMS.every(wasCollected)) {
        await ctx.talk(DIALOGUES.m11.intro);
        await ctx.scene.runConfession();
      } else {
        ctx.objective('Acercate a Hannah bajo el farol derecho para confesarle tu amor');
      }
    },
  },

  // ===================== CLÍMAX: MISIÓN 12 =====================
  {
    id: 'm12', type: 'mission', num: 12, act: 1, big: true,
    title: 'Los 7 sobres negros y el anillo',
    sub: 'Buscá los 7 sobres_negros por el mapa, armá el poema exacto, encontrá el anillo y proponé noviazgo.',
    loc: 'el_atardecer', time: 'noche',
    x: 195, y: 635, requires: ['m11'], music: 'noche',
    requiredItems: ['sobre1', 'sobre2', 'sobre3', 'sobre4', 'sobre5', 'sobre6', 'sobre7', 'anillo'],
    scene: (ctx) => ({
      playerX: 150,
      isGala: true,
      hannah: {
        x: SPOTS.el_atardecer.bancoPlaza + 55,
        pose: 'front',
        dir: -1,
        emote: state.puzzleSolved && has('anillo') ? 'heart' : null,
      },
      objects: [
        talkHannah(ctx, 'Declararte a Hannah', async () => {
          if (sobresCount() < 7 || !state.puzzleSolved || !has('anillo')) {
            await ctx.talk(DIALOGUES.m12.incompleteProposal);
            return;
          }
          await ctx.runProposalScene();
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('m12.hunt')) {
        ctx.set('m12.hunt', true);
        DIALOGUES.m12.cluesList.forEach((txt, i) => ctx.clue('sobre' + (i + 1), txt));
        ctx.refreshEnvelopesWidget?.();
        await ctx.talk(DIALOGUES.m12.intro);
        ctx.toast('Pistas de los 7 sobres negros activadas en el panel Sobres y el Teléfono', 'sobre');
      }
      console.log('[Misión 12] Verificación de los 7 sobres negros:', ENVELOPE_SPOTS.map(([sc, sx, zNode, zNum], idx) => ({
        id: `sobre_${idx + 1}`,
        scene: sc,
        zone: zNum,
        x: sx,
        y: 52,
        collected: wasCollected('sobre' + (idx + 1)),
        spriteLoaded: ctx.isEnvelopeSpriteLoaded(),
      })));
      ctx.refreshEnvelopesWidget?.();
      if (sobresCount() < 7) ctx.objective(`Sobres negros: ${sobresCount()}/7 (explorá las zonas con ✦ en el mapa)`);
      else if (!state.puzzleSolved) ctx.objective('Abrí el Visor de Puzzle del HUD y armá la frase exacta');
      else if (!has('anillo')) ctx.objective('Buscá el destello del anillo en el centro del Mirador');
      else ctx.objective('¡Tenés poema y anillo! Acercate a Hannah para la propuesta');
    },
  },

  // ===================== ACTO II: CONVIVENCIA =====================
  {
    id: 'a1', type: 'mission', act: 2, icon: 'mate', replay: true,
    title: 'Hannah enojada: Reparar',
    sub: 'Prepará mate en la pava de la cocina, traé chipitas del kiosco a la mesa ratona y esperá el momento calmo para el abrazo.',
    loc: 'hannah_enojada', time: 'interior',
    x: 610, y: 240, requires: ['m12'], music: 'lluvia',
    requiredItems: ['mate', 'chipitas'],
    scene: (ctx) => ({
      playerX: SPOTS.hannah_enojada.inicio,
      playerYOff: -34,
      coupleYOffset: 44,
      coupleCenterX: 742,
      locOpts: { mesaServida: !!flag('a1.fin') },
      hannah: { x: SPOTS.hannah_enojada.sillon - 35, pose: 'front', dir: -1, yOff: -34, emote: 'angry' },
      objects: [
        {
          id: 'pava_cocina_mate',
          itemId: 'mate',
          x: SPOTS.hannah_enojada.pava,
          y: 165,
          r: 95,
          promptY: 220,
          size: 62,
          label: 'Preparar mate con la pava de la cocina',
          when: () => flag('a1.start') && flag('a1.acceptedPlan') && !flag('a1.fin') && !has('mate'),
          act: async () => {
            ctx.give('mate');
            ctx.sparkles(SPOTS.hannah_enojada.pava);
            await ctx.talk(DIALOGUES.a1.kettleReady);
            ctx.objective(has('chipitas')
              ? '¡Tenés mate y chipitas! Acercate a Hannah junto al sillón y la mesa ratona'
              : 'Ahora comprá las Chipitas en el Kiosco del mapa y volvé');
          },
        },
        talkHannah(ctx, 'Acercarte a Hannah', async () => {
          if (!flag('a1.acceptedPlan')) {
            const act0 = await ctx.choose('Hannah está enojada junto al sillón. ¿Qué hacés?', [
              'Intentar abrazarla de golpe sin hablar',
              'Escucharla con calma y ofrecer mate con chipitas',
            ]);
            if (act0 === 0) {
              await ctx.talk(DIALOGUES.a1.hugTooSoon);
              if (!(await ctx.breakHeart('Apurarse al abrazo sin reparar rompió 1 corazón.'))) return;
              return;
            }
            if (!(await ctx.askStrict(DIALOGUES.a1.step1Prompt, DIALOGUES.a1.step1))) return;
            ctx.set('a1.acceptedPlan', true);
            ctx.objective('Prepará Mate en la pava (izquierda) y comprá Chipitas en el Kiosco del mapa');
            return;
          }
          if (!has('mate') || !has('chipitas')) {
            const falta = [!has('mate') && 'Mate (pava de la cocina)', !has('chipitas') && 'Chipitas (Kiosco)'].filter(Boolean).join(' y ');
            await ctx.talk([['mp', `Todavía me falta preparar/traer: ${falta}.`]]);
            return;
          }
          await ctx.walk('m', SPOTS.hannah_enojada.mesaRatona - 55);
          ctx.player.pose = 'side'; ctx.player.dir = 1;
          ctx.rebuild({ mesaServida: true });
          const ok = await ctx.mg.timing({
            title: 'Cebar mate en la mesa ratona y dar tiempo para el abrazo',
            text: 'Acompañá el pulso tranquilo sin apurarla.',
            style: 'pulso',
            rounds: 2,
            strict: true,
          });
          if (!ok) {
            if (!(await ctx.breakHeart('La apuraste antes de tiempo. Esperá el pulso suave.'))) return;
            return;
          }
          ctx.take('chipitas');
          await ctx.talk(DIALOGUES.a1.closing);
          await ctx.cutscene('abrazo', 'Mate en la mesa ratona, chipitas y un abrazo sincero mientras llovizna afuera.');
          ctx.mood('tranquila');
          ctx.set('a1.fin', true);
          const rep = state.replays.a1 || 0;
          ctx.album({ id: 'a1' + (rep ? '_' + rep : ''), title: 'Mate y chipitas de las paces', caption: 'Escuchar, cuidar y reparar juntos frente a la ventana.', kind: 'scene', snap: 'reconciliacion', repeat: rep > 0 });
          await ctx.complete({ bond: 'Cuidado cotidiano' });
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('a1.start')) {
        ctx.set('a1.start', true);
        // Asegura que Matías prepare un mate fresco en la cocina si quedó uno viejo
        ctx.take('mate');
        ctx.mood('enojada');
        await ctx.talk(DIALOGUES.a1.intro);
      }
      ctx.objective(!flag('a1.acceptedPlan') ? 'Hablá con Hannah junto al sillón sin forzar el abrazo' : 'Reuní Mate (pava de la cocina) + Chipitas (Kiosco)');
    },
  },

  {
    id: 'a2', type: 'mission', act: 2, icon: 'chocolates', replay: true,
    title: 'Hannah triste: Acompañar',
    sub: 'Andá al kiosco, elegí los chocolates con almendras (evitá las trampas) y acompañala bajo la lluvia.',
    loc: 'plaza_costanera', time: 'lluvia',
    x: 745, y: 320, requires: ['a1'], music: 'lluvia',
    requiredItems: ['chocolates'],
    scene: (ctx) => ({
      playerX: 980,
      rain: !flag('a2.fin'),
      hannah: { x: SPOTS.plaza_costanera.bancoDer, pose: 'front', dir: -1, seatedSad: true, emote: 'tear' },
      objects: [
        talkHannah(ctx, 'Acompañar a Hannah junto al banco', async () => {
          if (!flag('a2.listened')) {
            if (!(await ctx.askStrict(DIALOGUES.a2.listenPrompt, DIALOGUES.a2.listenChoices))) return;
            ctx.set('a2.listened', true);
            ctx.objective('Andá al Kiosco El Faro en el mapa y elegí Chocolate con leche y almendras');
            return;
          }
          if (!has('chocolates')) {
            await ctx.talk([['mp', 'Tengo que ir al Kiosco en el mapa y traerle el Chocolate con leche y almendras.']]);
            return;
          }
          ctx.take('chocolates');
          await ctx.walk('m', ctx.hannah.x - 76);
          ctx.player.pose = 'side'; ctx.player.dir = 1;
          ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;
          await ctx.mg.breath({
            title: 'Acompañar en silencio',
            text: 'Respirá a su lado sin apurar su tristeza.',
            cycles: 2,
          });
          ctx.scene.rain = false;
          ctx.hannah.emote = 'heart';
          await ctx.talk(DIALOGUES.a2.closing);
          ctx.mood('tranquila');
          ctx.set('a2.fin', true);
          const rep = state.replays.a2 || 0;
          ctx.album({ id: 'a2' + (rep ? '_' + rep : ''), title: 'Día difícil superado', caption: 'Chocolates con almendras y compañía en el banco.', kind: 'photo', photo: 'polaroid_triste', repeat: rep > 0 });
          await ctx.complete({ bond: 'Compañeros en las buenas y en las grises' });
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('a2.start')) {
        ctx.set('a2.start', true);
        ctx.mood('triste');
        await ctx.talk(DIALOGUES.a2.intro);
      }
      ctx.objective(!flag('a2.listened') ? 'Acercate al banco para escuchar a Hannah' : 'Traé el Chocolate con leche y almendras del Kiosco');
    },
  },

  {
    id: 'a3', type: 'mission', act: 2, icon: 'camion_fletes',
    title: 'La mudanza de Matías',
    sub: 'Superá las 3 fases progresivas por la vereda del edificio con ayuda de Hannah, juntá todas las cosas de Matías y recibí a Ramón con el camión.',
    loc: 'mudanza_calle', time: 'tarde',
    x: 960, y: 420, requires: ['a2'], music: 'fiesta',
    requiredItems: [...REQUIRED_MOVE_ITEMS, 'camion_fletes'],
    scene: (ctx) => {
      const allMoveItemsGathered = () => REQUIRED_MOVE_ITEMS.every(wasCollected);
      const phasePools = {
        1: [
          { sheet: 'mudanza', sprite: 'caja_simple', w: 72, h: 68 },
          { sheet: 'mudanza', sprite: 'caja_fragil', w: 72, h: 68 },
          { sheet: 'mudanza', sprite: 'cajon_libros', w: 76, h: 68 },
        ],
        2: [
          { sheet: 'mudanza', sprite: 'pila_dos', w: 82, h: 84 },
          { sheet: 'mudanza', sprite: 'carrito', w: 84, h: 94 },
          { sheet: 'mudanza', sprite: 'cajon_madera', w: 80, h: 78 },
        ],
        3: [
          { sheet: 'mudanza', sprite: 'colchon_obst', w: 78, h: 94 },
          { sheet: 'mudanza', sprite: 'torre_cajas', w: 88, h: 96 },
          { sheet: 'mudanza', sprite: 'cajas_cinta', w: 86, h: 86 },
          { sheet: 'mudanza', sprite: 'silla_caja', w: 74, h: 88 },
        ],
      };

      const executeMoveFlow = async () => {
        if (!allMoveItemsGathered()) {
          const ok = await ctx.runDexterity({
            loc: 'mudanza_calle',
            groundY: 642,
            scrollSpeed: MOVE_PHASES[0].speed,
            spacing: MOVE_PHASES[0].spacing,
            showHannah: true,
            arriveWithTruck: true,
            counterLabel: 'Mudanza de Matías',
            requiredIds: REQUIRED_MOVE_ITEMS,
            phases: MOVE_PHASES.map((p) => ({
              ...p,
              obstaclePool: phasePools[p.phase],
            })),
            collectibleVisuals: {
              cajas_chicas: { sheet: 'mudanza', sprite: 'caja_abierta', altY: 56, size: 70 },
              cuadro: { altY: 136, size: 72 },
              mesa: { altY: 58, size: 78 },
              lampara: { altY: 136, size: 76 },
              cama: { altY: 60, size: 84 },
              cajas_mudanza: { sheet: 'mudanza', sprite: 'caja_dorada', altY: 134, size: 74 },
            },
            obstaclePool: phasePools[1],
            cheers: DIALOGUES.a3.cheers,
            stumbleBanner: DIALOGUES.a3.stumbleBanner,
            stumbleToasts: DIALOGUES.a3.stumbleToasts,
          });
          if (!ok) return;
        }

        // Posicionar a Matías, Hannah, Don Ramón y el camión estacionado en la puerta del edificio
        ctx.player.x = 640; ctx.player.pose = 'side'; ctx.player.dir = 1;
        ctx.hannah.x = 560; ctx.hannah.pose = 'side'; ctx.hannah.dir = 1;
        ctx.scene.npcs = [{ kind: 'ramon', x: 855, dir: -1 }];
        ctx.set('a3.ramonHere', true);
        if (!wasCollected('camion_fletes')) ctx.give('camion_fletes');
        ctx.sfx('truck');

        await ctx.talk(DIALOGUES.a3.ramonArrives);
        const pick = await ctx.choose(DIALOGUES.a3.loadPrompt, DIALOGUES.a3.loadChoices);
        if (pick === 1) {
          await ctx.mg.truck();
        }
        REQUIRED_MOVE_ITEMS.forEach((id) => ctx.take(id));
        ctx.set('a3.cargado', true);
        ctx.set('a3.fin', true);
        await ctx.talk(DIALOGUES.a3.closing);
        ctx.hearts(12);
        ctx.album({
          id: 'a3',
          title: 'La mudanza de Matías',
          caption: 'Hannah ayudando a Matías en las 3 fases de su mudanza hasta que llegó Don Ramón con el camión.',
          kind: 'scene',
          snap: 'mudanza_matias',
        });
        await ctx.complete({ bond: 'Mudanza de Matías en equipo' });
      };

      return {
        playerX: 520,
        hannah: { x: 430, pose: 'front', dir: 1 },
        npcs: flag('a3.ramonHere') ? [{ kind: 'ramon', x: 855, dir: -1 }] : [],
        runMoveFlow: executeMoveFlow,
        objects: [
          {
            id: 'camion_estacionado',
            x: SPOTS.mudanza_calle.camionCalle,
            glow: false,
            when: () => !!flag('a3.ramonHere'),
            draw: (x, X, G) => ctx.drawTruck(x, X, G + 32),
          },
          talkHannah(ctx, 'Continuar la mudanza de Matías con Hannah', executeMoveFlow),
        ],
      };
    },
    async intro(ctx) {
      if (!flag('a3.start')) {
        ctx.set('a3.start', true);
        await ctx.talk(DIALOGUES.a3.intro);
      }
      if (!isDone('a3')) {
        await ctx.scene.runMoveFlow();
      }
    },
  },

  {
    id: 'a4', type: 'mission', act: 2, big: true, icon: 'kit_suki',
    title: 'Refugio "Patitas"',
    sub: `Acariciá a los gatitos con [F], hablá con Sofi y adoptá a ${SUKI} + 1 compañero más para desbloquear Hogar.`,
    loc: 'refugio', time: 'tarde',
    x: 1040, y: 505, requires: ['a3'], music: 'tierno',
    requiredItems: [],
    scene: (ctx) => {
      const catPositions = {
        naranja: SPOTS.refugio.naranja,
        siames: SPOTS.refugio.siames,
        suki: SPOTS.refugio.suki,
        calico: SPOTS.refugio.calico,
        gris: SPOTS.refugio.gris,
      };
      const secondCatMeta = () => SHELTER_CAT_COLORS.find((c) => c.id === state.secondCatId) || null;
      const syncShelterHUD = () => {
        const sec = secondCatMeta();
        ctx.updateShelterWidget({
          sukiAdopted: !!state.sukiAdopted,
          secondCatName: sec ? sec.nombre : null,
        });
      };

      const checkBothAdoptedAndUnlock = async () => {
        syncShelterHUD();
        if (!state.sukiAdopted || !state.secondCatId) {
          const sec = secondCatMeta();
          ctx.objective(!state.sukiAdopted
            ? `Falta adoptar a ${SUKI} (acercate, acariciá con F y adoptá con E)`
            : 'Ahora elegí 1 gatito compañero más (naranja, siamés, calicó o gris): F para acariciar, E para adoptar');
          if (sec && !state.sukiAdopted) {
            ctx.objective(`Adoptaste a ${sec.nombre}. Ahora acariciá con F y adoptá con E a ${SUKI}`);
          }
          return;
        }
        const firstUnlock = !state.shelterCompleted;
        state.shelterCompleted = true;
        state.homeUnlocked = true;
        save();
        syncShelterHUD();
        const sec = secondCatMeta();
        await ctx.talk(DIALOGUES.a4.npcAllAdopted(sec?.nombre || 'su hermanito'));
        ctx.hearts(14);
        ctx.album({
          id: 'a4',
          title: `Adopción en Patitas: ${SUKI} y ${sec?.nombre || 'compañero'}`,
          caption: `Nuestra familia creció en el Refugio Patitas.`,
          kind: 'photo',
          photo: 'polaroid_adopcion',
        });
        if (firstUnlock || !isDone('a4')) {
          ctx.markShelterCompletedOnly();
        }
        ctx.objective(`¡Familia adoptada! Tocá "Ir a Hogar" para armarle el rincón a ${SUKI}`);
        const go = await ctx.choose(`¡Hogar desbloqueado! Ahora llevá a ${SUKI} y ${sec?.nombre || 'su compañero'} a casa:`, [
          '🏠 Ir a Hogar',
          'Quedarme un ratito más acariciando gatitos con F',
        ]);
        if (go === 0) {
          ctx.goToNode('casa');
        }
      };

      const catObjects = SHELTER_CAT_COLORS.map((cat) => {
        const cx = catPositions[cat.id] || 650;
        const isAdoptedThis = () => (cat.id === 'suki' ? !!state.sukiAdopted : state.secondCatId === cat.id);
        return {
          id: 'shelter_cat_' + cat.id,
          catColor: cat.id,
          x: cx,
          r: 72,
          promptY: 118,
          glow: !isAdoptedThis(),
          petLabel: `Acariciar a ${cat.nombre}`,
          get label() {
            if (cat.id === 'suki') return state.sukiAdopted ? `${SUKI} (✓ Adoptada)` : `Adoptar a ${SUKI}`;
            if (state.secondCatId === cat.id) return `${cat.nombre} (✓ Adoptado)`;
            if (state.secondCatId) return `Cambiar segundo gatito a ${cat.nombre}`;
            return `Adoptar a ${cat.nombre}`;
          },
          draw: (x, X, G, t) => {
            if (ctx.scene?.pettingAnim?.colorId === cat.id) return;
            drawColoredCat(x, cat.id, X, G, {
              dir: -1,
              t: t + cx * 0.01,
              play: !!state.pettedCats[cat.id],
            });
          },
          petAct: async () => {
            await ctx.playPetting(cat.id, cx);
            state.pettedCats[cat.id] = true;
            save();
            ctx.toast(DIALOGUES.a4.petReactions[cat.id] || `¡${cat.nombre} ronronea feliz!`, 'heart');
          },
          act: async () => {
            if (!state.pettedCats[cat.id]) {
              await ctx.talk(DIALOGUES.a4.petFirstHint(cat.nombre));
              return;
            }
            if (cat.id === 'suki') {
              if (state.sukiAdopted) {
                await ctx.playPetting('suki', cx);
                return;
              }
              ctx.sfx('meow');
              state.sukiAdopted = true;
              ctx.give('gato_suki');
              save();
              ctx.sparkles(cx);
              await ctx.talk(DIALOGUES.a4.adoptedSukiLines);
              await checkBothAdoptedAndUnlock();
            } else {
              if (state.secondCatId === cat.id) {
                await ctx.playPetting(cat.id, cx);
                return;
              }
              ctx.sfx('meow');
              state.secondCatId = cat.id;
              ctx.give(cat.itemId);
              save();
              ctx.sparkles(cx);
              await ctx.talk(DIALOGUES.a4.adoptedSecondLines(cat.nombre));
              await checkBothAdoptedAndUnlock();
            }
          },
        };
      });

      return {
        playerX: SPOTS.refugio.inicio,
        cat: false,
        secondCatColor: null,
        hannah: { x: 245, follow: true },
        npcs: [{ kind: 'sofi', x: SPOTS.refugio.recepcion, dir: -1 }],
        syncShelterHUD,
        objects: [
          ...catObjects,
          {
            id: 'sofi_guia_npc',
            x: SPOTS.refugio.recepcion,
            r: 92,
            promptY: 175,
            glow: false,
            label: 'Hablar con Sofi (Guía del Refugio)',
            act: async () => {
              const sec = secondCatMeta();
              if (state.sukiAdopted && sec) {
                await ctx.talk(DIALOGUES.a4.npcAllAdopted(sec.nombre));
                const go = await ctx.choose('¿Quieren ir a Hogar para preparar el rincón de Suki?', [
                  '🏠 Ir a Hogar',
                  'Seguir en el Refugio Patitas',
                ]);
                if (go === 0) ctx.goToNode('casa');
              } else if (!state.sukiAdopted && sec) {
                await ctx.talk(DIALOGUES.a4.npcMissingSuki(sec.nombre));
              } else if (state.sukiAdopted && !sec) {
                await ctx.talk(DIALOGUES.a4.npcMissingSecond);
              } else {
                await ctx.talk(DIALOGUES.a4.npcGuideInitial);
              }
            },
          },
        ],
      };
    },
    async intro(ctx) {
      ctx.scene.syncShelterHUD?.();
      if (!flag('a4.start')) {
        ctx.set('a4.start', true);
        await ctx.talk(DIALOGUES.a4.intro);
      } else if (!state.sukiAdopted || !state.secondCatId) {
        const sec = SHELTER_CAT_COLORS.find((c) => c.id === state.secondCatId);
        if (!state.sukiAdopted && sec) await ctx.talk(DIALOGUES.a4.npcMissingSuki(sec.nombre));
        else if (state.sukiAdopted && !sec) await ctx.talk(DIALOGUES.a4.npcMissingSecond);
      }
      if (state.sukiAdopted && state.secondCatId) {
        ctx.objective('¡Suki y su compañero ya fueron adoptados! Tocá "Ir a Hogar"');
      } else {
        ctx.objective(`Acercate a los gatitos: [F] Acariciar · [E] Adoptar (${SUKI} + 1 compañero a elección)`);
      }
    },
  },

  {
    id: 'casa', type: 'mission', act: 2, big: true, icon: 'cama',
    title: 'Hogar',
    sub: `Buscá en el Kiosco El Faro la cama y la comida para ${SUKI}, armale su rincón en Hogar y desbloqueá el Nivel de Navidad.`,
    loc: 'hogar', time: 'interior',
    x: 1120, y: 420, requires: ['a4'], music: 'tierno',
    requiredItems: REQUIRED_HOME_ITEMS,
    scene: (ctx) => {
      const secondCatMeta = () => SHELTER_CAT_COLORS.find((c) => c.id === state.secondCatId) || null;
      const syncHomeObjective = () => {
        if (state.homeCompleted && flag('casa.camita') && flag('casa.comedero')) {
          ctx.objective(`¡Hogar listo con ${SUKI}! Ya podés ir al Nivel de Navidad`);
          return;
        }
        const needBuy = [];
        if (!wasCollected('suki_camita') && !flag('casa.camita')) needBuy.push('la cama');
        if (!wasCollected('suki_comedero') && !flag('casa.comedero')) needBuy.push('la comida');
        if (needBuy.length > 0) {
          ctx.objective(`Andá al Kiosco "El Faro" (puerta derecha o Mapa) a buscar ${needBuy.join(' y ')} de ${SUKI}`);
          return;
        }
        const needPlace = [];
        if (!flag('casa.camita')) needPlace.push('la cama');
        if (!flag('casa.comedero')) needPlace.push('la comida');
        ctx.objective(`Acercate al rincón izquierdo y colocá ${needPlace.join(' y ')} de ${SUKI}`);
      };

      const checkHomeComplete = async () => {
        syncHomeObjective();
        if (!flag('casa.camita') || !flag('casa.comedero') || !REQUIRED_HOME_ITEMS.every(wasCollected)) {
          return;
        }
        if (state.homeCompleted && isDone('casa')) return;
        ctx.cat.visible = true;
        ctx.cat.follow = false;
        await ctx.walk('cat', SPOTS.hogar.rinconSuki - 52);
        ctx.cat.sleep = true;
        ctx.cat.emote = 'heart';
        const sec = secondCatMeta();
        await ctx.cutscene('gato', `${SUKI} estrena feliz su cama y su comida en Hogar.`);
        await ctx.talk(DIALOGUES.casa.closing(sec?.nombre || null));
        state.homeCompleted = true;
        state.christmasUnlocked = true;
        save();
        ctx.hearts(14);
        ctx.album({
          id: 'casa',
          title: `El rincón de ${SUKI} en Hogar`,
          caption: `Cama calentita, comida rica y familia completa en nuestro hogar.`,
          kind: 'scene',
          snap: 'hogar_suki',
        });
        ctx.markHomeCompletedOnly();
        await ctx.showHomeWinModal();
      };

      return {
        playerX: 960,
        locOpts: hogarOpts(),
        cat: true,
        secondCatColor: state.secondCatId || null,
        hannah: { x: 740, follow: true },
        syncHomeObjective,
        objects: [
          {
            id: 'rincon_camita_suki',
            icon: 'camita_gato',
            x: SPOTS.hogar.rinconSuki - 46,
            r: 86,
            size: 62,
            get label() {
              return has('suki_camita')
                ? `Colocar la cama de ${SUKI}`
                : `Rincón de ${SUKI} (falta traer su cama del Kiosco)`;
            },
            when: () => !flag('casa.camita'),
            act: async () => {
              if (!has('suki_camita')) {
                await ctx.talk(DIALOGUES.casa.needItemFromKiosco('la cama acolchada'));
                syncHomeObjective();
                return;
              }
              ctx.take('suki_camita');
              ctx.set('casa.camita', true);
              ctx.rebuild(hogarOpts());
              ctx.sparkles(SPOTS.hogar.rinconSuki - 46);
              await ctx.talk(DIALOGUES.casa.placedBed);
              await checkHomeComplete();
            },
          },
          {
            id: 'rincon_comida_suki',
            icon: 'kit_suki',
            x: SPOTS.hogar.rinconSuki + 42,
            r: 86,
            size: 58,
            get label() {
              return has('suki_comedero')
                ? `Servir la comida de ${SUKI}`
                : `Comedero de ${SUKI} (falta traer su comida del Kiosco)`;
            },
            when: () => !flag('casa.comedero'),
            act: async () => {
              if (!has('suki_comedero')) {
                await ctx.talk(DIALOGUES.casa.needItemFromKiosco('la comida'));
                syncHomeObjective();
                return;
              }
              ctx.take('suki_comedero');
              ctx.set('casa.comedero', true);
              ctx.rebuild(hogarOpts());
              ctx.sparkles(SPOTS.hogar.rinconSuki + 42);
              await ctx.talk(DIALOGUES.casa.placedFood);
              await checkHomeComplete();
            },
          },
          {
            id: 'puerta_ir_kiosco',
            icon: 'chocolates',
            x: SPOTS.hogar.puerta,
            r: 92,
            label: `Ir al Kiosco "El Faro" (buscar cama y comida de ${SUKI})`,
            when: () => !state.homeCompleted && (!wasCollected('suki_camita') || !wasCollected('suki_comedero')),
            act: () => ctx.goToNode('kiosco'),
          },
          talkHannah(ctx, 'Charlar con Hannah', async () => {
            if (!state.homeCompleted) {
              const falta = [
                !flag('casa.camita') && (has('suki_camita') ? 'colocar la cama en el rincón' : 'comprar la cama en el Kiosco'),
                !flag('casa.comedero') && (has('suki_comedero') ? 'servir la comida en el rincón' : 'comprar la comida en el Kiosco'),
              ].filter(Boolean).join(' y ');
              await ctx.talk([['h', `Todavía nos falta ${falta} para que ${SUKI} quede instalada cómoda en Hogar.`, 'feliz']]);
              return;
            }
            await ctx.talk([
              ['h', 'Qué paz me da nuestro hogar con los gatitos… ¿vamos a vivir nuestra Nochebuena?', 'feliz'],
              ['m', '¡Vamos cuando quieras, amor!', 'guino'],
            ]);
            ctx.hearts();
            const go = await ctx.choose('Hogar completado al 100%:', [
              '🎄 Ir al Nivel de Navidad',
              'Quedarme paseando en Hogar',
            ]);
            if (go === 0) ctx.goToNode('navidad');
          }),
          {
            id: 'mimar_suki',
            get x() { return ctx.cat.x; },
            r: 75,
            glow: false,
            petLabel: `Acariciar a ${SUKI}`,
            label: `Mimar a ${SUKI}`,
            when: () => !!state.sukiAdopted,
            petAct: async () => { await ctx.playPetting('suki', ctx.cat.x); },
            act: async () => { await ctx.playPetting('suki', ctx.cat.x); },
          },
          {
            id: 'mimar_segundo_gato_hogar',
            get x() { return ctx.scene?.secondCat?.x || 520; },
            r: 75,
            glow: false,
            get petLabel() {
              const sec = secondCatMeta();
              return `Acariciar a ${sec?.nombre || 'gatito'}`;
            },
            get label() {
              const sec = secondCatMeta();
              return `Mimar a ${sec?.nombre || 'gatito'}`;
            },
            when: () => !!state.secondCatId && !!ctx.scene?.secondCat?.visible,
            petAct: async () => {
              if (state.secondCatId && ctx.scene?.secondCat) {
                await ctx.playPetting(state.secondCatId, ctx.scene.secondCat.x);
              }
            },
            act: async () => {
              if (state.secondCatId && ctx.scene?.secondCat) {
                await ctx.playPetting(state.secondCatId, ctx.scene.secondCat.x);
              }
            },
          },
        ],
      };
    },
    async intro(ctx) {
      if (!flag('casa.start')) {
        ctx.set('casa.start', true);
        const sec = SHELTER_CAT_COLORS.find((c) => c.id === state.secondCatId);
        await ctx.talk(DIALOGUES.casa.intro(sec?.nombre || null));
      }
      ctx.scene.syncHomeObjective?.();
    },
  },

  {
    id: 'navidad', type: 'mission', act: 2, big: true, icon: 'heart', replay: true,
    title: 'Nivel de Navidad',
    sub: 'Un minuto mágico de Nochebuena (0:00 → 1:00): recolectá al menos 18 regalos y adornos, agarrá la Estrella Final, recibí tu Postal Navideña y desbloqueá el Epílogo.',
    loc: 'navidad_depto', time: 'interior',
    x: 1175, y: 325, requires: ['casa'], music: 'fiesta',
    requiredItems: [],
    scene: (ctx) => {
      const launchChristmasRun = async () => {
        const res = await ctx.runChristmas({
          loc: 'navidad_depto',
          groundY: 636,
          duration: 60,
          goal: 18,
          secondCatColor: state.secondCatId || 'naranja',
          cheers: DIALOGUES.navidad.cheers,
          stumbleBanner: DIALOGUES.navidad.stumbleBanner,
          starSpawnToast: DIALOGUES.navidad.starSpawnToast,
        });
        if (!res || !res.ok) return;

        ctx.scene.snow = true;
        await ctx.talk(DIALOGUES.navidad.closing);
        state.christmasCompleted = true;
        state.epilogueUnlocked = true;
        save();
        ctx.hearts(15);
        ctx.album({
          id: 'navidad',
          title: 'Nuestra Nochebuena',
          caption: `Junto al arbolito con ${SUKI} y toda la familia.`,
          kind: 'photo',
          photo: 'postal_navidena',
          fit: 'contain',
        });
        ctx.markChristmasCompletedOnly();
        await ctx.openPostcardAfterChristmas();
      };

      return {
        playerX: 520,
        snow: true,
        cat: true,
        secondCatColor: state.secondCatId || null,
        hannah: { x: 640, pose: 'front', dir: -1 },
        launchChristmasRun,
        objects: [
          talkHannah(ctx, 'Jugar Nivel de Navidad (01:00)', launchChristmasRun),
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.navidad.intro);
      await ctx.scene.launchChristmasRun();
    },
  },

  {
    id: 'ep', type: 'mission', act: 2, big: true, icon: 'carta', heart: false,
    title: 'Epílogo',
    sub: `El cierre final de nuestra historia junto a Hannah, ${SUKI} y su compañero: dejá tu mensajito de dedicatoria y reviví su Postal Navideña.`,
    loc: 'navidad_depto', time: 'interior',
    x: 1210, y: 465, requires: ['casa', 'navidad'], music: 'titulo',
    requiredItems: [],
    scene: (ctx) => ({
      playerX: 555,
      snow: true,
      cat: true,
      secondCatColor: state.secondCatId || null,
      hannah: { x: 675, pose: 'front', dir: -1 },
      objects: [
        talkHannah(ctx, 'Leer carta, escribir dedicatoria o ver Postal Navideña', async () => {
          await ctx.talk(DIALOGUES.ep.intro);
          await ctx.epilogue();
        }),
        {
          id: 'carta_epilogo_mesa',
          icon: 'carta',
          x: SPOTS.navidad_depto.mesa,
          r: 86,
          size: 56,
          label: 'Leer carta',
          act: () => ctx.epilogue({ skipLetter: false }),
        },
      ],
    }),
    async intro(ctx) {
      ctx.cat.visible = true;
      ctx.cat.follow = false;
      ctx.cat.x = 465;
      if (ctx.scene.secondCat && state.secondCatId) {
        ctx.scene.secondCat.visible = true;
        ctx.scene.secondCat.follow = false;
        ctx.scene.secondCat.x = 770;
      }
      await ctx.talk(DIALOGUES.ep.intro);
      ctx.album({
        id: 'ep_final',
        title: 'Epílogo en familia',
        caption: 'El cierre cálido de nuestra historia junto al arbolito.',
        kind: 'photo',
        photo: 'foto_final_2',
        fit: 'contain',
      });
      ctx.hearts(14);
      await ctx.epilogue();
    },
  },

  // ===================== LUGARES EXPLORABLES DEL MAPA =====================
  {
    id: 'kiosco', type: 'place', icon: 'chocolates',
    title: 'Kiosco "El Faro"',
    sub: `Chipitas, chocolates, cama y comida para ${SUKI}.`,
    loc: 'kiosco', time: 'tarde',
    x: 560, y: 415, spurFrom: 'a1',
    visible: () => isDone('m12'), music: 'mapa',
    scene: (ctx) => ({
      playerX: 190,
      npcs: [{ kind: 'kiosquero', x: 835, dir: -1 }],
      objects: [
        {
          id: 'mostrador_kiosco', icon: 'chocolates', x: SPOTS.kiosco.mostrador,
          label: 'Comprar en Kiosco El Faro',
          act: () => ctx.mg.shop({ products: kioscoProducts(), onBuy: (p) => handleKioscoBuy(ctx, p) }),
        },
        {
          id: 'volver_hogar_desde_kiosco',
          icon: 'cama',
          x: 150,
          r: 88,
          label: `Volver a Hogar con las cosas de ${SUKI}`,
          when: () => (!!state.homeUnlocked || isDone('a4')) && !state.homeCompleted && (wasCollected('suki_camita') || wasCollected('suki_comedero')),
          act: () => ctx.goToNode('casa'),
        },
      ],
    }),
    async intro(ctx) {
      if ((state.homeUnlocked || isDone('a4')) && !state.homeCompleted && (!wasCollected('suki_camita') || !wasCollected('suki_comedero'))) {
        ctx.objective(`Comprá en el mostrador la cama y la comida para ${SUKI}`);
      } else {
        ctx.objective('Acercate al mostrador de Kiosco El Faro');
      }
    },
  },
];

export const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const PATH_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'a1', 'a2', 'a3', 'a4', 'casa', 'navidad', 'ep'];

export function freeScene(node, ctx) {
  return {
    loc: node.loc,
    time: node.freeTime || node.time,
    playerX: SPOTS[node.loc]?.inicio || 150,
    locOpts: node.loc === 'hogar' ? hogarOpts() : {},
    cat: state.sukiAdopted,
    secondCatColor: state.secondCatId || null,
    hannah: { x: (SPOTS[node.loc]?.inicio || 150) + 85, follow: true },
    objects: [
      talkHannah(ctx, 'Conversar con Hannah', async () => {
        await ctx.talk([['h', 'Me encanta volver a recorrer nuestros lugares juntos.', 'feliz']]);
        ctx.hearts();
      }),
    ],
  };
}

export function currentObjective() {
  if (!isDone('m1') && !wasCollected('celular')) {
    return 'Misión 1 — Entrá a "El atardecer" y recogé obligatoriamente el Celular del banco de plaza';
  }
  if (flag('m7.hunt') && !isDone('m7')) {
    const gc = greekCounts();
    if (!gc.allCollected) return `Misión 7 — Ropa de Matías (${gc.mDone}/4) · Ropa de Hannah (${gc.hDone}/4) (nodos con ✦)`;
    if (!gc.bothDressed) return 'Misión 7 — ¡8/8 prendas! Entrá a Misión 7 para "Vestirse" y "Dar ropa a Hannah"';
  }
  if (flag('m12.hunt') && !isDone('m12')) {
    if (sobresCount() < 7) return `Misión 12 — Sobres negros: ${sobresCount()}/7 (buscá en nodos con ✦)`;
    if (!state.puzzleSolved) return 'Misión 12 — Ordená la frase en el Visor de Puzzle del HUD';
    if (!has('anillo')) return 'Misión 12 — Recogé el anillo oculto en El Atardecer';
  }
  const next = PATH_ORDER.map((id) => NODE_BY_ID[id]).find((x) => x && !isDone(x.id) && (x.requires || []).every(isDone));
  if (next) return `Objetivo activo: ${next.num ? `Misión ${next.num} — ` : ''}${next.title}`;
  return `Modo libre: paseá con Hannah y ${SUKI} o repetí ciclos del Acto II`;
}
