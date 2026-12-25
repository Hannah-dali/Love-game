// ============================================================================
// Campaña completa: 12 niveles del Acto I + Clímax + Acto II (convivencia)
// - Regla crítica de bloqueo: cada nivel declara `requiredItems`; los destellos
//   del nodo en el mapa NO desaparecen y el nivel NO se completa hasta recoger
//   el 100% de sus ítems (en M1 es indispensable recoger `celular` del banco).
// - En Misión 4 (Picnic a 40°C) extienden la manta y toman `mate`.
// - En Misión 7 todas las prendas griegas están en nodos ya desbloqueados.
// ============================================================================

import { SPOTS } from '../renderer.js';
import {
  state, has, wasCollected, flag, isDone, sobresCount, ITEMS,
  greekCounts, hasGreekPiece, ALL_GREEK_ITEMS, GREEK_MATIAS_IDS, GREEK_HANNAH_IDS,
} from '../state.js';
import { CONFIG } from './config.js';
import { DIALOGUES, FRAGMENTOS, validateLetter } from './dialogues.js';

const SUKI = CONFIG.gato.nombre;
export { FRAGMENTOS };

// Verifica si Matías ya recogió el 100% de los ítems obligatorios del nodo
export function missingNodeItems(node) {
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
    loc: 'plaza_costanera', time: 'noche', cam: 320, dur: 4.8, isGreek: true,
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
    loc: 'calle_noche', time: 'noche', cam: 0, dur: 5.5,
    coupleSprite: 'pareja_beso',
    chars: [
      { who: 'matias', x0: 580, x1: 635, dir: 1 },
      { who: 'hannah', x0: 740, x1: 675, dir: -1 },
    ],
    fx: 'hearts', fxX: 650,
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
    loc: 'barrio', time: 'tarde', cam: 500, dur: 4.8,
    coupleSprite: 'pareja_sentados_abrazo',
    chars: [
      { who: 'matias', x0: 1040, x1: 1110, dir: 1 },
      { who: 'hannah', x0: 1210, x1: 1155, dir: -1 },
    ],
    fx: 'hearts', fxX: 640,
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
  picnic: { loc: 'plaza_costanera', time: 'verano40', cam: 180, opts: { picnicColocado: true, mateColocado: true }, coupleSprite: 'pareja_sentados_mano', coupleYOffset: 32 },
  coqueteos: { loc: 'plaza_costanera', time: 'tarde', cam: 100, chars: [{ who: 'matias', x: 695, pose: 'front' }, { who: 'hannah', x: 775, pose: 'front' }] },
  carta: { loc: 'el_atardecer', time: 'atardecer', cam: 0, opts: { escritorio: true }, chars: [{ who: 'matias', x: 745, pose: 'side', dir: 1 }, { who: 'hannah', x: 825, pose: 'front' }] },
  olimpo: { loc: 'plaza_costanera', time: 'noche', cam: 320, isGreek: true, chars: [{ who: 'matias', x: 920, pose: 'front' }, { who: 'hannah', x: 1015, pose: 'front' }] },
  mano: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_mano' },
  te_quiero: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_acercamiento' },
  beso: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_beso' },
  te_amo: { loc: 'calle_noche', time: 'noche', cam: 0, coupleSprite: 'pareja_mano' },
  reconciliacion: { loc: 'barrio', time: 'tarde', cam: 500, coupleSprite: 'pareja_sentados_abrazo' },
  dia_dificil: { loc: 'plaza_costanera', time: 'lluvia', cam: 680, chars: [{ who: 'matias', x: 1295, pose: 'side', dir: 1 }, { who: 'hannah', x: 1360, pose: 'side', dir: -1 }] },
  hogar: { loc: 'hogar', time: 'interior', cam: 0, opts: { amueblado: true }, coupleSprite: 'pareja_mano' },
};

const hogarOpts = () => ({
  amueblado: isDone('a3') || !!flag('a3.fin'),
  rincon: {
    camita: !!flag('a4.camita'),
    comedero: !!flag('a4.comedero'),
    agua: !!flag('a4.agua'),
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
    matias_sandalias: SPOTS.plaza_costanera.fuente + 130,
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

  // 2. Los 7 sobres_negros (Misión 12) — todos en locaciones desbloqueadas M1..M11
  const envelopeSpots = [
    ['el_atardecer', SPOTS.el_atardecer.aparatoIzq - 35],
    ['facultad', SPOTS.facultad.bancoIzq + 35],
    ['barrio', SPOTS.barrio.arbolCentro],
    ['plaza_costanera', SPOTS.plaza_costanera.fuente - 60],
    ['plaza_costanera', SPOTS.plaza_costanera.bancoDer + 25],
    ['calle_noche', SPOTS.calle_noche.farolIzq + 45],
    ['calle_noche', SPOTS.calle_noche.farolDer - 45],
  ];
  envelopeSpots.forEach(([eLoc, ex], idx) => {
    if (eLoc !== loc) return;
    const id = 'sobre' + (idx + 1);
    list.push({
      id,
      itemId: id,
      x: ex,
      size: 60,
      label: `Recoger Sobre negro ${idx + 1}/7`,
      when: () => flag('m12.hunt') && !isDone('m12') && !has(id),
      act: async () => {
        ctx.give(id);
        ctx.solve(id);
        ctx.sparkles(ex);
        await ctx.talk([
          ['n', `Sobre negro ${idx + 1}/7: "${FRAGMENTOS[idx]}"`],
          ['m', idx === 6 ? '¡Ya tengo los 7 sobres negros!' : 'Un fragmento más del poema.', 'feliz'],
        ]);
        const c = sobresCount();
        ctx.objective(c === 7
          ? '¡7/7 sobres! Abrí el Visor de Puzzle en el HUD y armá la frase completa'
          : `Sobres negros recolectados: ${c}/7 (seguí los nodos con ✦ en el mapa)`);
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

  // 4. Acto II: mate y muebles_mudanza
  if (loc === 'barrio') {
    list.push({
      id: 'mate_reparar',
      itemId: 'mate',
      x: SPOTS.barrio.casa_matias,
      label: 'Preparar mate en tu casa',
      when: () => flag('a1.start') && flag('a1.acceptedPlan') && !flag('a1.fin') && !has('mate'),
      act: async () => {
        ctx.sfx('door');
        ctx.give('mate');
        ctx.sparkles(SPOTS.barrio.casa_matias);
        ctx.objective(has('chipitas') ? 'Volvé con Hannah con el mate y las chipitas' : 'Ahora comprá las Chipitas en el Kiosco del mapa');
      },
    });
    list.push({
      id: 'mueble_cama',
      itemId: 'cama',
      x: SPOTS.barrio.casa_matias + 75,
      size: 84,
      label: 'Recoger Cama de mudanza',
      when: () => flag('a3.hunt') && !flag('a3.cargado') && !has('cama'),
      act: async () => {
        ctx.give('cama');
        ctx.solve('a3.cama');
        ctx.sparkles(SPOTS.barrio.casa_matias + 75);
        ctx.objective(`Muebles recolectados: ${mueblesCount()}/4`);
      },
    });
  }
  if (loc === 'facultad') {
    list.push({
      id: 'mueble_mesa',
      itemId: 'mesa',
      x: SPOTS.facultad.bancoDer + 55,
      size: 80,
      label: 'Recoger Mesa de madera',
      when: () => flag('a3.hunt') && !flag('a3.cargado') && !has('mesa'),
      act: async () => {
        ctx.give('mesa');
        ctx.solve('a3.mesa');
        ctx.sparkles(SPOTS.facultad.bancoDer + 55);
        ctx.objective(`Muebles recolectados: ${mueblesCount()}/4`);
      },
    });
  }
  if (loc === 'plaza_costanera') {
    list.push({
      id: 'mueble_lampara',
      itemId: 'lampara',
      x: SPOTS.plaza_costanera.glorieta,
      size: 84,
      label: 'Recoger Lámpara de pie cálida',
      when: () => flag('a3.hunt') && !flag('a3.cargado') && !has('lampara'),
      act: async () => {
        ctx.give('lampara');
        ctx.solve('a3.lampara');
        ctx.sparkles(SPOTS.plaza_costanera.glorieta);
        ctx.objective(`Muebles recolectados: ${mueblesCount()}/4`);
      },
    });
  }
  if (loc === 'el_atardecer') {
    list.push({
      id: 'mueble_cuadro',
      itemId: 'cuadro',
      x: SPOTS.el_atardecer.bancoPlaza,
      y: 105,
      size: 76,
      label: 'Recoger Cuadro del atardecer',
      when: () => flag('a3.hunt') && !flag('a3.cargado') && !has('cuadro'),
      act: async () => {
        ctx.give('cuadro');
        ctx.solve('a3.cuadro');
        ctx.sparkles(SPOTS.el_atardecer.bancoPlaza);
        ctx.objective(`Muebles recolectados: ${mueblesCount()}/4`);
      },
    });
  }

  return list;
}

// ---------- Productos del Kiosco El Faro (con sprites reales de chipitas, chocolates y trampas) ----------
export function kioscoProducts() {
  return [
    { id: 'chipitas', nombre: 'Chipitas calentitas', icon: 'chipitas', desc: 'Bolsita recién horneada para acompañar el mate.', precio: 1800 },
    { id: 'choco_almendras', nombre: 'Chocolate con leche y almendras', icon: 'chocolates', desc: 'El chocolate favorito de Hannah.', precio: 2600 },
    { id: 'choco_amargo', nombre: 'Chocolate 70% Cacao amargo', icon: 'choco_amargo', desc: 'Tableta oscura muy amarga.', precio: 2700 },
    { id: 'bombones_licor', nombre: 'Caja de bombones con licor', icon: 'bombones_licor', desc: 'Rellenos fuertes de licor.', precio: 4100 },
    {
      id: 'kit_suki',
      nombre: `Kit rincón para ${SUKI}`,
      icon: 'kit_suki',
      desc: 'Incluye camita acolchada, comedero y plato de agua.',
      precio: 9500,
      when: () => flag('a4.start') && !flag('a4.rincon') && !has('suki_camita') && !has('suki_comedero') && !has('suki_agua'),
    },
  ];
}

async function handleKioscoBuy(ctx, prod) {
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
  if (prod.id === 'kit_suki') {
    ctx.give('suki_camita');
    ctx.give('suki_comedero');
    ctx.give('suki_agua');
    await ctx.talk([['kiosco', `¡Qué lindo que adopten a ${SUKI}! Llevás su camita violeta, comedero y plato de agua.`]]);
    ctx.objective(`Volvé al nodo "Adoptar a ${SUKI}" (Hogar) y colocá los 3 elementos`);
    return true;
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
            ctx.album({ id: 'm2', title: 'Ayuda en la facu', caption: 'El TP destrabado y el contacto de Hannah agendado.', kind: 'scene', snap: 'facu' });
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
        coupleYOffset: 32,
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
            ctx.album({
              id: 'm4',
              title: 'Picnic y mate a 40°C',
              caption: 'Manta a cuadros, 40 grados de verano y un termo de mate compartido.',
              kind: 'scene',
              snap: 'picnic',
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
    sub: 'Recogé los 3 detalles por el parque y superá los desafíos de timing y diálogo.',
    loc: 'plaza_costanera', time: 'tarde',
    x: 445, y: 485, requires: ['m4'], music: 'fiesta',
    requiredItems: ['flor_azul', 'dije_brillo', 'frasco_luz'],
    scene: (ctx) => {
      const gIds = ['flor_azul', 'dije_brillo', 'frasco_luz'];
      const gCount = () => gIds.filter(has).length;
      const makeDetail = (id, x) => ({
        id, itemId: id, x, size: 62,
        label: `Recoger ${ITEMS[id].nombre}`,
        when: () => !has(id) && !isDone('m5'),
        act: async () => {
          ctx.give(id);
          ctx.sparkles(x);
          const c = gCount();
          ctx.objective(c < 3 ? `Detalles recolectados: ${c}/3` : '¡Tenés los 3 detalles! Acercate a Hannah frente a la fuente');
        },
      });
      return {
        playerX: 160,
        hannah: { x: SPOTS.plaza_costanera.fuente + 95, pose: 'front', dir: -1 },
        objects: [
          makeDetail('flor_azul', 340),
          makeDetail('dije_brillo', 1180),
          makeDetail('frasco_luz', 1590),
          talkHannah(ctx, 'Coquetear y entregar detalles a Hannah', async () => {
            if (gCount() < 3) {
              await ctx.talk(DIALOGUES.m5.missingGestures);
              return;
            }
            await ctx.walk('m', ctx.hannah.x - 88);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m5.flirt1Prompt, DIALOGUES.m5.flirt1))) return;
            const ok = await ctx.mg.timing({
              title: 'Sostener la mirada en el momento justo',
              text: 'Apretá cuando el marcador pase por la zona cálida.',
              rounds: 2,
              strict: true,
            });
            if (!ok) {
              if (!(await ctx.breakHeart('Perdiste el timing de la réplica. Intentá con más calma.'))) return;
              return;
            }
            if (!(await ctx.askStrict(DIALOGUES.m5.flirt2Prompt, DIALOGUES.m5.flirt2))) return;

            ctx.hannah.emote = 'heart';
            ctx.hearts();
            ctx.album({ id: 'm5', title: 'Tarde de coqueteos', caption: 'Detalles brillantes, miradas y risas junto a la fuente.', kind: 'scene', snap: 'coqueteos' });
            await ctx.complete({ bond: 'Miradas que dicen todo' });
          }),
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m5.intro);
      ctx.objective('Recogé Rosa azul, Dije de corazón y Frasco de destellos (0/3)');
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
    sub: 'Buscá toda ropa_matias (4/4) y ropa_hannah (4/4) en los nodos con ✦, vístanse ambos y actúen el rol.',
    loc: 'plaza_costanera', time: 'noche',
    x: 900, y: 255, requires: ['m6'], music: 'fiesta',
    requiredItems: [...GREEK_MATIAS_IDS, ...GREEK_HANNAH_IDS],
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
        ctx.objective(`Ropa de Matías (${gc.mDone}/4) · Ropa de Hannah (${gc.hDone}/4) — buscá en nodos con ✦`);
      } else if (!gc.bothDressed) {
        ctx.objective('¡8/8 prendas listas! Tocá "Vestirse" y "Dar ropa a Hannah"');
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
    sub: 'Recogé la rosa blanca del paseo nocturno y hablá desde la sinceridad.',
    loc: 'calle_noche', time: 'noche',
    x: 845, y: 610, requires: ['m8'], music: 'noche',
    requiredItems: ['rosa_blanca'],
    scene: (ctx) => ({
      playerX: 150,
      hannah: { x: 90, follow: true },
      objects: [
        {
          id: 'item_rosa_blanca', itemId: 'rosa_blanca', x: SPOTS.calle_noche.posta1, size: 62,
          label: 'Recoger Rosa blanca nocturna',
          when: () => !has('rosa_blanca') && !isDone('m9'),
          act: async () => {
            ctx.give('rosa_blanca');
            ctx.sparkles(SPOTS.calle_noche.posta1);
            ctx.objective('Frenen juntos bajo el farol derecho para conversar');
          },
        },
        {
          id: 'punto_te_quiero', icon: 'heart', x: SPOTS.calle_noche.farolDer - 90,
          label: 'Hablar a corazón abierto con Hannah',
          when: () => has('rosa_blanca') && !isDone('m9'),
          act: async () => {
            ctx.hannah.follow = false;
            await ctx.walk('h', SPOTS.calle_noche.farolDer - 45);
            await ctx.walk('m', SPOTS.calle_noche.farolDer - 115);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m9.prompt, DIALOGUES.m9.choices))) return;
            ctx.scene.coupleSprite = 'pareja_mano';
            ctx.hearts(10);
            ctx.album({ id: 'm9', title: 'El primer "te quiero"', caption: 'Sinceridad pura bajo las farolas.', kind: 'scene', snap: 'te_quiero' });
            await ctx.complete({ bond: 'Te quiero' });
          },
        },
      ],
    }),
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m9.intro);
      ctx.objective('Recogé la Rosa blanca nocturna en la vereda');
    },
  },

  {
    id: 'm10', type: 'mission', num: 10, act: 1,
    title: 'El primer beso',
    sub: 'Encendé el clima cálido bajo las guirnaldas de luces y superá el minijuego de calma.',
    loc: 'calle_noche', time: 'noche',
    x: 1150, y: 150, requires: ['m9'], music: 'noche',
    requiredItems: [],
    scene: (ctx) => ({
      playerX: 150,
      locOpts: { faroles: { f1: !!flag('m10.f1'), f2: !!flag('m10.f2') } },
      hannah: { x: 95, follow: true },
      objects: [
        {
          id: 'farol_izq', icon: 'heart', x: SPOTS.calle_noche.farolIzq,
          label: 'Activar luz cálida del farol izquierdo (1/2)',
          when: () => !flag('m10.f1'),
          act: async () => {
            ctx.set('m10.f1', true);
            ctx.rebuild({ faroles: { f1: true, f2: !!flag('m10.f2') } });
            ctx.sparkles(SPOTS.calle_noche.farolIzq);
            ctx.objective(flag('m10.f2') ? 'Quédense juntos bajo las guirnaldas centrales' : 'Activá el farol cálido derecho (1/2)');
          },
        },
        {
          id: 'farol_der', icon: 'heart', x: SPOTS.calle_noche.farolDer,
          label: 'Activar luz cálida del farol derecho (2/2)',
          when: () => !flag('m10.f2'),
          act: async () => {
            ctx.set('m10.f2', true);
            ctx.rebuild({ faroles: { f1: !!flag('m10.f1'), f2: true } });
            ctx.sparkles(SPOTS.calle_noche.farolDer);
            ctx.objective(flag('m10.f1') ? 'Quédense juntos bajo las guirnaldas centrales' : 'Activá el farol cálido izquierdo (1/2)');
          },
        },
        {
          id: 'guirnaldas_beso', icon: 'heart', x: SPOTS.calle_noche.guirnaldas,
          label: 'Acercarse bajo las guirnaldas de luces',
          when: () => flag('m10.f1') && flag('m10.f2') && !isDone('m10'),
          act: async () => {
            ctx.hannah.follow = false;
            await ctx.walk('h', SPOTS.calle_noche.guirnaldas + 38);
            await ctx.walk('m', SPOTS.calle_noche.guirnaldas - 38);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m10.beforeKissPrompt, DIALOGUES.m10.beforeKissChoices))) return;
            await ctx.mg.breath({
              title: 'Calma y respiración bajo las luces',
              text: 'Mantené apretado al inhalar y soltá al exhalar siguiendo el círculo.',
              cycles: 2,
            });
            await ctx.cutscene('beso', 'Bajo las guirnaldas doradas, el primer beso de Matías y Hannah.');
            ctx.scene.coupleSprite = 'pareja_beso';
            await ctx.talk(DIALOGUES.m10.afterKiss);
            ctx.album({ id: 'm10', title: 'El primer beso', caption: 'Bajo las guirnaldas de luces en la noche.', kind: 'scene', snap: 'beso' });
            await ctx.complete({ bond: 'Primer beso inolvidable' });
          },
        },
      ],
    }),
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m10.intro);
      ctx.objective('Encendé las 2 farolas cálidas de la calle antes de parar bajo las guirnaldas');
    },
  },

  {
    id: 'm11', type: 'mission', num: 11, act: 1,
    title: 'El primer "te amo"',
    sub: 'Encendé las 3 memorias nocturnas en orden (1 → 2 → 3) y confesale tu amor a Hannah.',
    loc: 'calle_noche', time: 'noche',
    x: 1060, y: 215, requires: ['m10'], music: 'tierno',
    requiredItems: [],
    scene: (ctx) => {
      const mems = [
        { ord: 1, x: 340, title: 'Memoria 1: El atardecer y la facu' },
        { ord: 2, x: 640, title: 'Memoria 2: El mate a 40°C y la carta' },
        { ord: 3, x: 920, title: 'Memoria 3: El Olimpo y el primer beso' },
      ];
      return {
        playerX: 145,
        hannah: { x: 1095, pose: 'front', dir: -1 },
        objects: [
          ...mems.map((mem) => ({
            id: `mem11_${mem.ord}`,
            icon: 'heart',
            x: mem.x,
            label: `Encender ${mem.title}`,
            when: () => (flag('m11.seq') || 0) < mem.ord,
            act: async () => {
              const cur = flag('m11.seq') || 0;
              if (mem.ord !== cur + 1) {
                if (!(await ctx.breakHeart(DIALOGUES.m11.wrongOrder))) return;
                return;
              }
              ctx.set('m11.seq', mem.ord);
              ctx.sparkles(mem.x);
              ctx.objective(mem.ord < 3 ? `Memorias encendidas: ${mem.ord}/3` : 'Acercate a Hannah bajo el farol derecho');
            },
          })),
          talkHannah(ctx, 'Confesar "te amo" a Hannah', async () => {
            if ((flag('m11.seq') || 0) < 3) {
              await ctx.talk([['mp', 'Primero enciendo nuestras 3 memorias en orden (1 → 2 → 3).']]);
              return;
            }
            await ctx.walk('m', ctx.hannah.x - 72);
            ctx.player.pose = 'side'; ctx.player.dir = 1;
            ctx.hannah.pose = 'side'; ctx.hannah.dir = -1;

            if (!(await ctx.askStrict(DIALOGUES.m11.prompt, DIALOGUES.m11.choices))) return;
            ctx.scene.coupleSprite = 'pareja_mano';
            ctx.hearts(14);
            ctx.album({ id: 'm11', title: 'El primer "te amo"', caption: 'Confesión mutua bajo las luces nocturnas.', kind: 'scene', snap: 'te_amo' });
            await ctx.complete({ bond: 'Te amo' });
          }),
        ],
      };
    },
    async intro(ctx) {
      await ctx.talk(DIALOGUES.m11.intro);
      ctx.objective('Encendé las 3 memorias en orden: 1 → 2 → 3');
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
        await ctx.talk(DIALOGUES.m12.intro);
        ctx.set('m12.hunt', true);
        DIALOGUES.m12.cluesList.forEach((txt, i) => ctx.clue('sobre' + (i + 1), txt));
        ctx.toast('Pistas de los 7 sobres negros anotadas en el Teléfono', 'sobre');
      }
      if (sobresCount() < 7) ctx.objective(`Sobres negros: ${sobresCount()}/7 (explorá los nodos con ✦ en el mapa)`);
      else if (!state.puzzleSolved) ctx.objective('Abrí el Visor de Puzzle del HUD y armá la frase exacta');
      else if (!has('anillo')) ctx.objective('Buscá el destello del anillo en el centro del Mirador');
      else ctx.objective('¡Tenés poema y anillo! Acercate a Hannah para la propuesta');
    },
  },

  // ===================== ACTO II: CONVIVENCIA =====================
  {
    id: 'a1', type: 'mission', act: 2, icon: 'mate', replay: true,
    title: 'Hannah enojada: Reparar',
    sub: 'Prepará mate y llevá chipitas del kiosco; esperá el momento calmo para el abrazo.',
    loc: 'barrio', time: 'tarde',
    x: 610, y: 240, requires: ['m12'], music: 'lluvia',
    requiredItems: ['mate', 'chipitas'],
    scene: (ctx) => ({
      playerX: 780,
      hannah: { x: SPOTS.barrio.casa_hannah, pose: 'front', dir: -1, emote: 'angry' },
      objects: [
        talkHannah(ctx, 'Acercarte a Hannah', async () => {
          if (!flag('a1.acceptedPlan')) {
            const act0 = await ctx.choose('Hannah está enojada. ¿Qué hacés?', [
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
            ctx.objective('Prepará Mate en tu casa (izquierda) y comprá Chipitas en el Kiosco del mapa');
            return;
          }
          if (!has('mate') || !has('chipitas')) {
            const falta = [!has('mate') && 'Mate (tu casa)', !has('chipitas') && 'Chipitas (Kiosco)'].filter(Boolean).join(' y ');
            await ctx.talk([['mp', `Todavía me falta recoger: ${falta}.`]]);
            return;
          }
          await ctx.walk('m', ctx.hannah.x - 80);
          const ok = await ctx.mg.timing({
            title: 'Cebar mate y dar tiempo para el abrazo',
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
          await ctx.cutscene('abrazo', 'Mate, chipitas y un abrazo sincero que repara de verdad.');
          ctx.mood('tranquila');
          ctx.set('a1.fin', true);
          const rep = state.replays.a1 || 0;
          ctx.album({ id: 'a1' + (rep ? '_' + rep : ''), title: 'Mate y chipitas de las paces', caption: 'Escuchar, cuidar y reparar juntos.', kind: 'scene', snap: 'reconciliacion', repeat: rep > 0 });
          await ctx.complete({ bond: 'Cuidado cotidiano' });
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('a1.start')) {
        ctx.set('a1.start', true);
        ctx.mood('enojada');
        await ctx.talk(DIALOGUES.a1.intro);
      }
      ctx.objective(!flag('a1.acceptedPlan') ? 'Hablá con Hannah sin forzar el abrazo' : 'Reuní Mate (tu casa) + Chipitas (Kiosco)');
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
      hannah: { x: SPOTS.plaza_costanera.bancoDer, pose: 'side', dir: -1, sit: true, emote: 'tear' },
      objects: [
        talkHannah(ctx, 'Sentarte con Hannah', async () => {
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
          await ctx.walk('m', ctx.hannah.x - 68);
          ctx.player.sit = true; ctx.player.pose = 'side'; ctx.player.dir = 1;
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
          ctx.album({ id: 'a2' + (rep ? '_' + rep : ''), title: 'Día difícil superado', caption: 'Chocolates con almendras y compañía en el banco.', kind: 'scene', snap: 'dia_dificil', repeat: rep > 0 });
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
    title: 'La mudanza',
    sub: 'Confirmá camion_fletes con Don Ramón, recolectá los 4 muebles_mudanza y cargalos en el Tetris.',
    loc: 'barrio', time: 'tarde',
    x: 1095, y: 425, requires: ['a2'], music: 'fiesta',
    requiredItems: ['camion_fletes', 'cama', 'mesa', 'lampara', 'cuadro'],
    scene: (ctx) => ({
      playerX: 1120,
      hannah: { x: SPOTS.barrio.camion - 260, pose: 'front', dir: 1 },
      npcs: [{ kind: 'ramon', x: SPOTS.barrio.camion - 175, dir: -1 }],
      objects: [
        { id: 'camion_prop', x: SPOTS.barrio.camion + 20, glow: false, draw: (x, X, G) => ctx.drawTruck(x, X, G) },
        {
          id: 'confirmar_ramon', icon: 'camion_fletes', x: SPOTS.barrio.camion - 175,
          label: 'Confirmar camión con Don Ramón',
          when: () => !flag('a3.camion'),
          act: async () => {
            if (!(await ctx.askStrict(DIALOGUES.a3.truckPrompt, DIALOGUES.a3.truckChoices))) return;
            ctx.give('camion_fletes');
            ctx.set('a3.camion', true);
            ctx.set('a3.hunt', true);
            ctx.clue('a3.cama', 'Cama: en la puerta de tu casa (Barrio).');
            ctx.clue('a3.mesa', 'Mesa: en la Facultad.');
            ctx.clue('a3.lampara', 'Lámpara: en la Plaza Costanera.');
            ctx.clue('a3.cuadro', 'Cuadro del atardecer: sobre el banco de El Atardecer.');
            ctx.objective(`Recolectá los 4 muebles_mudanza en los nodos con ✦ (${mueblesCount()}/4)`);
          },
        },
        talkHannah(ctx, 'Cargar camión con Hannah', async () => {
          if (!flag('a3.camion')) {
            await ctx.talk([['h', 'Confirmá primero con Don Ramón acá al lado del camión.', 'feliz']]);
            return;
          }
          if (mueblesCount() < 4) {
            await ctx.talk([['h', `Faltan muebles por recoger (${mueblesCount()}/4). Mirá los nodos con ✦ en el mapa.`, 'complice']]);
            return;
          }
          ctx.sfx('truck');
          await ctx.mg.truck();
          MUEBLES.forEach((id) => ctx.take(id));
          ctx.set('a3.cargado', true);
          ctx.set('a3.fin', true);
          await ctx.relocate('hogar', 'interior', {
            playerX: 560,
            hannah: { x: 700, pose: 'front', dir: -1 },
            locOpts: hogarOpts(),
          });
          await ctx.cutscene('hogar', '¡Muebles instalados! El departamento ya es oficialmente Nuestro Hogar.');
          await ctx.talk(DIALOGUES.a3.closing);
          ctx.album({ id: 'a3', title: 'Nuestro hogar', caption: 'Cama, mesa, lámpara cálida y nuestro cuadro del atardecer.', kind: 'scene', snap: 'hogar' });
          await ctx.complete({ bond: 'Viviendo juntos' });
        }),
      ],
    }),
    async intro(ctx) {
      if (!flag('a3.start')) {
        ctx.set('a3.start', true);
        await ctx.talk(DIALOGUES.a3.intro);
      }
      ctx.objective(!flag('a3.camion') ? 'Confirmá el camión con Don Ramón' : `Muebles de mudanza: ${mueblesCount()}/4`);
    },
  },

  {
    id: 'a4', type: 'mission', act: 2, big: true, icon: 'kit_suki',
    title: `Adoptar a ${SUKI}`,
    sub: `Colocá el kit_suki en el hogar, viajá al refugio, adoptá a ${SUKI} y sumala de compañera.`,
    loc: 'hogar', time: 'interior',
    x: 1165, y: 350, requires: ['a3'], music: 'tierno',
    requiredItems: ['suki_camita', 'suki_comedero', 'suki_agua', 'gato_suki'],
    scene: (ctx) => {
      const spotsKit = [
        { flagKey: 'camita', itemId: 'suki_camita', dx: -55, label: 'Colocar Camita de Suki' },
        { flagKey: 'comedero', itemId: 'suki_comedero', dx: 35, label: 'Colocar Comedero de Suki' },
        { flagKey: 'agua', itemId: 'suki_agua', dx: 105, label: 'Colocar Plato de agua de Suki' },
      ];
      return {
        playerX: 980,
        locOpts: hogarOpts(),
        hannah: { x: 740, pose: 'front', dir: -1 },
        objects: [
          ...spotsKit.map((sp) => ({
            id: 'put_' + sp.flagKey,
            itemId: sp.itemId,
            x: SPOTS.hogar.rinconSuki + sp.dx,
            r: 65,
            label: sp.label,
            when: () => has(sp.itemId) && !flag('a4.' + sp.flagKey),
            act: async () => {
              ctx.take(sp.itemId);
              ctx.set('a4.' + sp.flagKey, true);
              ctx.rebuild(hogarOpts());
              ctx.sparkles(SPOTS.hogar.rinconSuki + sp.dx);
              if (['camita', 'comedero', 'agua'].every((k) => flag('a4.' + k))) {
                ctx.set('a4.rincon', true);
                await ctx.talk([['h', `¡Listo el rincón de ${SUKI}! Ahora abrí el Mapa y vamos al Refugio Patitas.`, 'risa']]);
                ctx.objective(`Viajá al Refugio Patitas en el mapa para adoptar a ${SUKI}`);
              }
            },
          })),
          talkHannah(ctx, 'Hablar con Hannah', async () => {
            if (state.sukiAdopted) {
              await ctx.finishAdoptionHome();
              return;
            }
            if (!flag('a4.rincon')) {
              const tieneKit = has('suki_camita') || has('suki_comedero') || has('suki_agua');
              await ctx.talk([['h', tieneKit
                ? 'Colocá la camita, el comedero y el agua a la izquierda de la alfombra.'
                : `Comprá primero el Kit rincón para ${SUKI} en el Kiosco El Faro del mapa.`, 'feliz']]);
              return;
            }
            await ctx.talk([['h', `¡Vamos al Refugio Patitas en el mapa a buscar a ${SUKI}!`, 'risa']]);
          }),
        ],
      };
    },
    async intro(ctx) {
      if (!flag('a4.start')) {
        ctx.set('a4.start', true);
        await ctx.talk(DIALOGUES.a4.intro);
      }
      if (state.sukiAdopted) {
        await ctx.finishAdoptionHome();
        return;
      }
      ctx.objective(!flag('a4.rincon')
        ? (has('suki_camita') ? `Colocá el kit_suki en el rincón izquierdo` : `Comprá el kit_suki en el Kiosco del mapa`)
        : `Andá al Refugio Patitas en el mapa para adoptar a ${SUKI}`);
    },
  },

  {
    id: 'ep', type: 'mission', act: 2, icon: 'heart', heart: false,
    title: 'Epílogo',
    sub: `Álbum completo, corazones y modo libre en el hogar con Hannah y ${SUKI}.`,
    loc: 'hogar', time: 'interior',
    x: 1190, y: 470, requires: ['a4'], music: 'titulo',
    requiredItems: [],
    scene: () => ({
      playerX: 590,
      locOpts: hogarOpts(),
      hannah: { x: 700, pose: 'front', dir: -1 },
      objects: [],
    }),
    async intro(ctx) {
      ctx.cat.visible = true;
      ctx.cat.follow = false;
      ctx.cat.x = SPOTS.hogar.rinconSuki - 55;
      ctx.cat.sleep = true;
      await ctx.talk(DIALOGUES.ep.intro);
      ctx.hearts(14);
      await ctx.epilogue();
    },
  },

  // ===================== LUGARES EXPLORABLES DEL MAPA =====================
  {
    id: 'kiosco', type: 'place', icon: 'chocolates',
    title: 'Kiosco "El Faro"',
    sub: `Chipitas, chocolates y el kit_suki.`,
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
      ],
    }),
    async intro(ctx) {
      ctx.objective('Acercate al mostrador de Kiosco El Faro');
    },
  },

  {
    id: 'refugio', type: 'place', icon: 'kit_suki',
    title: 'Refugio Patitas',
    sub: `Hogar de tránsito donde espera ${SUKI}.`,
    loc: 'refugio', time: 'tarde',
    x: 1015, y: 495, spurFrom: 'a4',
    visible: () => !!flag('a4.start'), music: 'tierno',
    scene: (ctx) => ({
      playerX: 180,
      hannah: { x: 110, follow: true },
      npcs: [{ kind: 'sofi', x: SPOTS.refugio.recepcion, dir: -1 }],
      objects: [
        {
          id: 'adoptar_suki',
          x: SPOTS.refugio.patioGatos,
          r: 100,
          label: `Conocer y adoptar a ${SUKI}`,
          when: () => !state.sukiAdopted,
          draw: (x, X, G, t) => ctx.drawCat(x, X, G, { dir: -1, t }),
          act: async () => {
            if (!flag('a4.rincon')) {
              await ctx.talk([['sofi', `¡Hola! Antes de adoptar a ${SUKI}, dejen colocados su camita, comedero y agua en su Hogar.`]]);
              return;
            }
            if (!(await ctx.askStrict(DIALOGUES.a4.atShelterPrompt, DIALOGUES.a4.atShelterChoices))) return;
            ctx.sfx('meow');
            await ctx.choose(`Formulario de adopción de ${SUKI}:`, [
              `Firmar felices y sumar a ${SUKI} a la familia`,
              'Firmar agregando un corazoncito al lado',
            ]);
            state.sukiAdopted = true;
            ctx.give('gato_suki');
            ctx.catJoins();
            ctx.objective(`¡${SUKI} adoptada! Volvé al nodo "Adoptar a ${SUKI}" en el mapa para entrar a casa`);
          },
        },
      ],
    }),
    async intro(ctx) {
      ctx.objective(state.sukiAdopted ? `${SUKI} ya va con ustedes` : `Acercate a ${SUKI} en el Refugio Patitas`);
    },
  },

  {
    id: 'casa', type: 'place', icon: 'cama',
    title: 'Nuestro Hogar',
    sub: `Su departamento con muebles y ${SUKI}.`,
    loc: 'hogar', time: 'interior',
    x: 1225, y: 395, spurFrom: 'ep',
    visible: () => isDone('a3'), music: 'tierno',
    scene: (ctx) => ({
      playerX: 980,
      locOpts: hogarOpts(),
      hannah: { x: 740, follow: true },
      objects: [
        talkHannah(ctx, 'Charlar con Hannah', async () => {
          await ctx.talk([
            ['h', 'Qué paz me da nuestro hogar… ¿cebás unos mates?', 'feliz'],
            ['m', 'Yendo, haga frío o 40 grados.', 'guino'],
          ]);
          ctx.hearts();
        }),
        {
          id: 'mimar_suki',
          get x() { return ctx.cat.x; },
          r: 75,
          glow: false,
          label: `Mimar a ${SUKI}`,
          when: () => state.sukiAdopted,
          act: async () => {
            ctx.sfx('meow');
            ctx.cat.emote = 'heart';
            ctx.cat.play = true;
            await ctx.wait(1200);
            ctx.cat.emote = null;
            ctx.cat.play = false;
          },
        },
      ],
    }),
    async intro() {},
  },
];

export const NODE_BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
export const PATH_ORDER = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11', 'm12', 'a1', 'a2', 'a3', 'a4', 'ep'];

export function freeScene(node, ctx) {
  return {
    loc: node.loc,
    time: node.freeTime || node.time,
    playerX: SPOTS[node.loc]?.inicio || 150,
    locOpts: node.loc === 'hogar' ? hogarOpts() : {},
    matiasGreek: state.matiasDressedGreek,
    hannahGreek: state.hannahDressedGreek,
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
