// ============================================================================
// Orquestador principal HD 1280×720:
// - Mapa selector interactivo sobre fondo_mapa.jpeg (NO runner continuo).
// - REGLA CRÍTICA DE BLOQUEO DE PROGRESIÓN: los destellos del nodo en el mapa
//   NO desaparecen y la misión NO se marca como completada ni habilita la
//   siguiente hasta recoger el 100% de los ítems obligatorios del nivel.
// - Sistema de 3 corazones de paciencia por misión (Corazón Roto + reinicio).
// - Transformación dual de Dioses Griegos ("Vestirse" + "Dar ropa a Hannah").
// ============================================================================

import { loadAssets } from './assets.js';
import {
  state, load, save, resetGame, hasSave, on,
  give, take, has, clearCollected, flag, setFlag, isDone, markStarted, markCompleted,
  resetPatience, damagePatience, boostLove, addHeart, setBond, setMood,
  greekCounts, hasGreekPiece, dressMatiasGreek, giveHannahGreekClothes,
  ALL_GREEK_ITEMS, GREEK_MATIAS_IDS, GREEK_HANNAH_IDS, ITEMS,
  addAlbum, addContact, addChat, addAgenda, addClue, solveClue,
} from './state.js';
import { input, setKeyRouter, bindTouchButton } from './input.js';
import { initAudio, sfx, playMusic, setMuted, isMuted, setMusicEnabled } from './audio.js';
import { W, H, GROUND, SPOTS, Renderer, buildLocation, drawCat, drawTruck } from './renderer.js';
import { Scene } from './scene.js';
import * as UI from './ui.js';
import * as MG from './minigames.js';
import {
  NODES, NODE_BY_ID, PATH_ORDER, CUTS, SNAPS,
  extras, freeScene, currentObjective, missingNodeItems, hasAllNodeItems,
} from './data/missions.js';
import { DIALOGUES, FRAGMENTOS } from './data/dialogues.js';
import { CONFIG } from './data/config.js';

const canvas = document.getElementById('stage');
const stageWrap = document.getElementById('stage-wrap');
const renderer = new Renderer(canvas);

let mode = 'title'; // 'title' | 'map' | 'scene' | 'cutscene'
let activeNode = null;
let activeEntryMode = 'mission';
let scene = null;
let activeCtx = null;
let pointerWalkX = null;
let restartInProgress = false;

const isTouchDevice = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function shouldShowTouch() {
  if (mode !== 'scene') return false;
  if (state.settings.touch === 'on') return true;
  if (state.settings.touch === 'off') return false;
  return isTouchDevice() || window.innerWidth < 860;
}

function updateChrome() {
  if (mode === 'title') {
    UI.showChrome({ hud: false, mapBtn: false, touch: false });
    UI.setSceneContext({ inScene: false });
    UI.setPrompt(null);
    document.getElementById('map-layer').hidden = true;
  } else if (mode === 'map') {
    UI.showChrome({ hud: true, mapBtn: false, touch: false });
    UI.setSceneContext({ inScene: false });
    UI.setPrompt(null);
    document.getElementById('map-layer').hidden = false;
  } else if (mode === 'scene') {
    UI.showChrome({ hud: true, mapBtn: true, touch: shouldShowTouch() });
    UI.setSceneContext({
      inScene: activeEntryMode === 'mission',
      tempBadge: activeNode?.tempBadge || null,
      showGreekPanel: activeNode?.id === 'm7' || (flag('m7.hunt') && !isNodeTrulyDone(NODE_BY_ID.m7)),
      isGala: !!scene?.isGala,
    });
    document.getElementById('map-layer').hidden = true;
  } else if (mode === 'cutscene') {
    UI.showChrome({ hud: false, mapBtn: false, touch: false });
    UI.setPrompt(null);
    document.getElementById('map-layer').hidden = true;
  }
}

// ---------- Regla estricta de progresión: completado + 100% de ítems del nivel ----------
function isNodeTrulyDone(node) {
  if (!node) return false;
  return isDone(node.id) && hasAllNodeItems(node);
}

function getNodeStatus(n) {
  if (n.visible && !n.visible()) return 'oculto';
  if (n.type === 'place') return 'disponible';
  if (isNodeTrulyDone(n)) return 'completado';
  const reqOk = (n.requires || []).every((reqId) => isNodeTrulyDone(NODE_BY_ID[reqId]));
  if (!reqOk) return 'bloqueado';
  if (state.started[n.id]) return 'en_curso';
  return 'disponible';
}

// Nodo principal representante por locación para no duplicar destellos ✦ en nodos que comparten fondo
function isPrimaryNodeForLoc(loc, nodeId) {
  if (loc === 'el_atardecer') return nodeId === (flag('m12.hunt') && !isDone('m12') ? 'm12' : 'm1');
  if (loc === 'facultad') return nodeId === 'm2';
  if (loc === 'barrio') return nodeId === (state.act >= 2 ? 'a3' : 'm3');
  if (loc === 'plaza_costanera') return nodeId === (flag('m7.hunt') && !isDone('m7') ? 'm7' : 'm5');
  if (loc === 'calle_noche') return nodeId === 'm8';
  if (loc === 'kiosco') return nodeId === 'kiosco';
  if (loc === 'refugio') return nodeId === 'refugio';
  if (loc === 'hogar') return nodeId === 'a4';
  return true;
}

// Los brillos/destellos (✦) del nodo NO desaparecen mientras falte recoger ítems del nivel o búsquedas activas
function locHasCollectibleBadge(loc, node) {
  // 1. Si el propio nodo está disponible/en curso y todavía tiene ítems obligatorios sin recoger (ej. celular en M1)
  if (node.type === 'mission' && !isNodeTrulyDone(node) && missingNodeItems(node).length > 0) {
    return true;
  }
  const primary = isPrimaryNodeForLoc(loc, node.id);
  // 2. Búsqueda de prendas griegas (Misión 7)
  if (flag('m7.hunt') && !isNodeTrulyDone(NODE_BY_ID.m7)) {
    if (primary) {
      for (const g of ALL_GREEK_ITEMS) {
        if (g.loc === loc && !hasGreekPiece(g.id)) return true;
      }
    }
    if (node.id === 'm7' && greekCounts().allCollected) return true;
  }
  // 3. Búsqueda de los 7 sobres negros y el anillo (Misión 12)
  if (flag('m12.hunt') && !isNodeTrulyDone(NODE_BY_ID.m12)) {
    if (primary) {
      const envLocs = ['el_atardecer', 'facultad', 'barrio', 'plaza_costanera', 'plaza_costanera', 'calle_noche', 'calle_noche'];
      for (let i = 0; i < 7; i++) {
        if (envLocs[i] === loc && !has('sobre' + (i + 1))) return true;
      }
      if (state.puzzleSolved && !has('anillo') && loc === 'el_atardecer') return true;
    }
    if (has('anillo') && node.id === 'm12') return true;
  }
  // 4. Encargos del Acto II
  if (flag('a1.start') && flag('a1.acceptedPlan') && !flag('a1.fin')) {
    if (node.id === 'a1' && !has('mate')) return true;
    if (loc === 'kiosco' && !has('chipitas')) return true;
  }
  if (flag('a2.start') && flag('a2.listened') && !flag('a2.fin')) {
    if (loc === 'kiosco' && !has('chocolates')) return true;
  }
  if (flag('a3.hunt') && !flag('a3.cargado') && primary) {
    const map3 = { barrio: 'cama', facultad: 'mesa', plaza_costanera: 'lampara', el_atardecer: 'cuadro' };
    if (map3[loc] && !has(map3[loc])) return true;
  }
  if (flag('a4.start') && !isNodeTrulyDone(NODE_BY_ID.a4)) {
    if (loc === 'kiosco' && !flag('a4.rincon') && !has('suki_camita')) return true;
    if (loc === 'refugio' && flag('a4.rincon') && !state.sukiAdopted) return true;
    if (node.id === 'a4' && (has('suki_camita') || state.sukiAdopted)) return true;
  }
  return false;
}

function nodeBadge(n) {
  const st = getNodeStatus(n);
  if (st === 'oculto' || st === 'bloqueado') return false;
  return locHasCollectibleBadge(n.loc, n);
}

function refreshMap() {
  UI.renderMapNodes(NODES, getNodeStatus, nodeBadge, onNodeClick);
  UI.setMapOffset(0);
  UI.setObjective(currentObjective());
}

function enterMap(focusId = null) {
  UI.closeAllOverlays();
  UI.hideNodeCard();
  pointerWalkX = null;
  scene = null;
  activeNode = null;
  activeCtx = null;
  if (focusId) state.lastNode = focusId;
  save();
  mode = 'map';
  updateChrome();
  refreshMap();
  playMusic('mapa');
  UI.updateHUD();
}

function onNodeClick(n) {
  const st = getNodeStatus(n);
  state.lastNode = n.id;
  save();
  const actions = [];
  if (st === 'bloqueado') {
    const reqTitles = (n.requires || [])
      .filter((r) => !isNodeTrulyDone(NODE_BY_ID[r]))
      .map((r) => NODE_BY_ID[r]?.title || r);
    actions.push({ label: `Bloqueado — Completá al 100%: ${reqTitles.join(', ')}`, disabled: true });
  } else if (n.type === 'place') {
    actions.push({ label: 'Entrar al lugar', onClick: () => startNode(n, 'place') });
  } else if (st === 'disponible' || st === 'en_curso') {
    const missing = missingNodeItems(n);
    const lbl = st === 'en_curso'
      ? (missing.length ? `Continuar (faltan ${missing.length} ítem/s)` : 'Continuar misión')
      : 'Jugar misión';
    actions.push({ label: lbl, onClick: () => startNode(n, 'mission') });
  } else if (st === 'completado') {
    actions.push({ label: 'Explorar lugar (buscar objetos / pasear)', onClick: () => startNode(n, 'free') });
    if (n.replay) {
      actions.push({ label: 'Repetir ciclo del Acto II', ghost: true, onClick: () => replayAct2Cycle(n) });
    }
  }
  UI.showNodeCard(n, st, actions);
}

function replayAct2Cycle(n) {
  if (n.id === 'a1') {
    ['a1.start', 'a1.acceptedPlan', 'a1.fin'].forEach((k) => setFlag(k, false));
    clearCollected(['mate', 'chipitas']);
    delete state.completed.a1;
    state.replays.a1 = (state.replays.a1 || 0) + 1;
    setMood('enojada');
  } else if (n.id === 'a2') {
    ['a2.start', 'a2.listened', 'a2.fin'].forEach((k) => setFlag(k, false));
    clearCollected(['chocolates']);
    delete state.completed.a2;
    state.replays.a2 = (state.replays.a2 || 0) + 1;
    setMood('triste');
  }
  resetPatience();
  save();
  startNode(n, 'mission');
}

// ---------- Reinicio de misión al perder los 3 corazones de paciencia ----------
function resetNodeMiniTasks(nodeId) {
  const clearFlags = (arr) => arr.forEach((k) => setFlag(k, false));
  switch (nodeId) {
    case 'm1':
      clearCollected(['celular', 'foto_polaroid']);
      clearFlags(['m1.foto']);
      break;
    case 'm2':
      clearCollected(['hoja_tp', 'cuaderno_apuntes', 'lapicera_facu', 'contacto']);
      break;
    case 'm3':
      clearCollected(['clima_40c', 'agenda_plan', 'mapa_plaza']);
      break;
    case 'm4':
      clearCollected(['manta_picnic', 'mate']);
      clearFlags(['m4.disculpado', 'm4.armado']);
      setMood('molesta');
      break;
    case 'm5':
      clearCollected(['flor_azul', 'dije_brillo', 'frasco_luz']);
      break;
    case 'm6':
      clearCollected(['papel_carta', 'lapicera_carta', 'sobre_lacre', 'carta']);
      clearFlags(['m6.requested', 'm6.draftReady', 'm6.rejectedOnce']);
      state.letterText = '';
      break;
    case 'm8':
      clearFlags(['m8.posta']);
      break;
    case 'm9':
      clearCollected(['rosa_blanca']);
      break;
    case 'm10':
      clearFlags(['m10.f1', 'm10.f2']);
      break;
    case 'm11':
      clearFlags(['m11.seq']);
      break;
    case 'a1':
      clearCollected(['mate', 'chipitas']);
      clearFlags(['a1.start', 'a1.acceptedPlan', 'a1.fin']);
      setMood('enojada');
      break;
    case 'a2':
      clearCollected(['chocolates']);
      clearFlags(['a2.start', 'a2.listened', 'a2.fin']);
      setMood('triste');
      break;
    default:
      break;
  }
  resetPatience();
  save();
}

// ---------- Transformación de Dioses Griegos (Misión 7) ----------
async function handleGreekDressAction(who) {
  const gc = greekCounts();
  if (!gc.allCollected) {
    UI.toast('Todavía falta reunir el 100% de las prendas griegas.', 'star');
    return;
  }

  if (!activeNode || activeNode.id !== 'm7' || mode !== 'scene') {
    await startNode(NODE_BY_ID.m7, 'mission');
  }
  if (!scene || !activeCtx) return;

  scene.busy = true;
  try {
    if (who === 'matias' && !state.matiasDressedGreek) {
      dressMatiasGreek();
      GREEK_MATIAS_IDS.forEach((id) => take(id));
      scene.matiasGreek = true;
      sfx('sparkle');
      renderer.spawn('sparkle', scene.player.x, GROUND - 110, 26, { spread: 90, spreadY: 130 });
      UI.updateHUD();
      UI.updateGreekWidget();
      await UI.dialog(DIALOGUES.m7.matiasDressedReaction);
    } else if (who === 'hannah' && !state.hannahDressedGreek) {
      await activeCtx.walk('m', scene.hannah.x - 90);
      scene.player.pose = 'side'; scene.player.dir = 1;
      scene.hannah.pose = 'side'; scene.hannah.dir = -1;
      giveHannahGreekClothes();
      GREEK_HANNAH_IDS.forEach((id) => take(id));
      scene.hannahGreek = true;
      scene.hannah.emote = 'heart';
      sfx('sparkle');
      renderer.spawn('sparkle', scene.hannah.x, GROUND - 110, 26, { spread: 90, spreadY: 130 });
      UI.updateHUD();
      UI.updateGreekWidget();
      await UI.dialog(DIALOGUES.m7.hannahDressedReaction);
    }

    const after = greekCounts();
    if (after.bothDressed && !isDone('m7')) {
      await activeCtx.runGreekRoleplay();
    } else if (!after.bothDressed) {
      UI.setObjective(!state.matiasDressedGreek
        ? 'Ahora usá "Vestirse" para que Matías vista su traje griego'
        : 'Ahora usá "Dar ropa a Hannah" para completar la dupla del Olimpo');
    }
  } finally {
    if (scene) scene.busy = false;
  }
}

UI.setGreekActionHandler(handleGreekDressAction);

// ---------- Contexto de ejecución de misión ----------
function makeCtx(node, entryMode) {
  const ctx = {
    node,
    entryMode,
    mg: MG,
    get scene() { return scene; },
    get player() { return scene.player; },
    get hannah() { return scene.hannah; },
    get cat() { return scene.cat; },

    give: (id, n = 1) => give(id, n),
    take: (id, n = 1) => take(id, n),
    set: (k, v = true) => setFlag(k, v),
    sfx: (name) => sfx(name),
    toast: (t, ic) => UI.toast(t, ic),
    objective: (t) => UI.setObjective(t),
    wait: (ms) => UI.wait(ms),
    talk: (lines) => UI.dialog(lines),
    choose: (prompt, opts, spk = 'm', expr = 'neutral') => UI.choice(prompt, opts, spk, expr),

    async breakHeart(bannerText) {
      sfx('heartbreak');
      renderer.shake(0.4, 11);
      if (scene) {
        const hx = scene.hannah.visible ? scene.hannah.x : scene.player.x;
        if (scene.hannah.visible) scene.hannah.emote = 'angry';
        renderer.spawn('broken', hx, GROUND - 150, 5, { spread: 60, vy: 80 });
      }
      const left = damagePatience(bannerText);
      UI.showBrokenHeartBanner(bannerText);
      await UI.wait(550);

      if (left <= 0 && !restartInProgress) {
        restartInProgress = true;
        const targetNode = activeNode || node;
        await UI.showMissionFailedModal(targetNode.title);
        resetNodeMiniTasks(targetNode.id);
        restartInProgress = false;
        await startNode(targetNode, 'mission');
        return false;
      }
      return true;
    },

    async askStrict(promptText, options, spk = 'm', expr = 'neutral') {
      const blocked = options.map(() => false);
      while (true) {
        const labels = options.map((o, idx) => (blocked[idx] ? `✕ ${o.t}` : o.t));
        const idx = await UI.choice(promptText, labels, spk, expr, blocked);
        const picked = options[idx];
        if (!picked) continue;
        if (picked.r && picked.r.length) await UI.dialog(picked.r);
        if (picked.ok) {
          boostLove(4);
          if (scene?.hannah.visible && scene.hannah.emote === 'angry') scene.hannah.emote = null;
          return true;
        }
        blocked[idx] = true;
        const survived = await ctx.breakHeart(picked.banner);
        if (!survived) return false;
      }
    },

    chatDecision(contact, firstIncoming, steps) {
      addContact(contact);
      return UI.runChatWithPenalties(contact, firstIncoming, steps, (banner) => ctx.breakHeart(banner));
    },

    walk(who, x) {
      pointerWalkX = null;
      const ent = who === 'h' ? scene.hannah : who === 'cat' ? scene.cat : scene.player;
      return scene.walkTo(ent, x);
    },

    sparkles(worldX) {
      sfx('sparkle');
      renderer.spawn('sparkle', worldX, GROUND - 70, 14, { spread: 64, spreadY: 54 });
    },

    hearts(n = 9) {
      const cx = scene.hannah.visible ? (scene.player.x + scene.hannah.x) / 2 : scene.player.x;
      renderer.spawn('heart', cx, GROUND - 145, n, { spread: 70, vy: 75 });
    },

    album: (entry) => addAlbum(entry),
    polaroid: (entry) => UI.showPolaroid(entry),
    contact: (id) => addContact(id),
    chat: (c, from, txt) => { addChat(c, from, txt); if (from !== 'yo') UI.setPhoneDot(true); },
    agenda: (txt) => addAgenda(txt),
    clue: (id, txt) => addClue(id, txt),
    solve: (id) => solveClue(id),
    mood: (m) => setMood(m),
    drawTruck: (x, X, G) => drawTruck(x, X, G),
    drawCat: (x, X, G, o) => drawCat(x, X, G, o),

    catJoins() {
      scene.cat.visible = true;
      scene.cat.follow = true;
      scene.cat.x = scene.player.x - 110;
    },

    rebuild(locOpts = {}) {
      scene.locOpts = locOpts;
      scene.L = buildLocation(scene.loc, scene.time, locOpts);
    },

    async relocate(loc, time, cfg = {}) {
      for (let f = 0; f <= 1; f += 0.25) { scene.fade = f; await UI.wait(30); }
      const next = new Scene({
        loc,
        time,
        locOpts: cfg.locOpts || {},
        playerX: cfg.playerX ?? 160,
        hannah: cfg.hannah || null,
        cat: state.sukiAdopted,
        matiasGreek: state.matiasDressedGreek,
        hannahGreek: state.hannahDressedGreek,
        objects: [...(cfg.objects || []), ...extras(loc, ctx)],
      });
      next.fade = 1;
      scene = next;
      for (let f = 1; f >= 0; f -= 0.25) { scene.fade = Math.max(0, f); await UI.wait(30); }
      scene.fade = 0;
    },

    cutscene: (cutId, captionText) => runCutscene(cutId, captionText),

    async promptGreekDressing() {
      await UI.dialog(DIALOGUES.m7.readyToDress);
      const opts = [];
      const acts = [];
      if (!state.matiasDressedGreek) { opts.push('✨ Vestirse'); acts.push('matias'); }
      if (!state.hannahDressedGreek) { opts.push('🎁 Dar ropa a Hannah'); acts.push('hannah'); }
      opts.push('Esperar'); acts.push(null);
      const pick = await UI.choice('Tenés toda la ropa reunida. ¿Qué hacés?', opts);
      if (acts[pick]) await handleGreekDressAction(acts[pick]);
    },

    async runGreekRoleplay() {
      await ctx.walk('m', scene.hannah.x - 95);
      scene.player.pose = 'side'; scene.player.dir = 1;
      scene.hannah.pose = 'side'; scene.hannah.dir = -1;

      await runCutscene('griego', 'Matías y Hannah lucen sus trajes reales de Dioses del Olimpo.');
      await UI.dialog(DIALOGUES.m7.roleplayStart);
      if (!(await ctx.askStrict(DIALOGUES.m7.rp1Prompt, DIALOGUES.m7.rp1))) return;
      if (!(await ctx.askStrict(DIALOGUES.m7.rp2Prompt, DIALOGUES.m7.rp2))) return;

      ctx.hearts(12);
      ctx.album({ id: 'm7', title: 'Dioses del Olimpo', caption: 'Las 8 prendas sagradas y una noche épica de teatro.', kind: 'scene', snap: 'olimpo' });
      state.matiasDressedGreek = false;
      state.hannahDressedGreek = false;
      save();
      await ctx.complete({ bond: 'Dúo del Monte Olimpo' });
    },

    async runProposalScene() {
      await ctx.walk('m', scene.hannah.x - 82);
      scene.player.pose = 'side'; scene.player.dir = 1;
      scene.hannah.pose = 'side'; scene.hannah.dir = -1;
      await UI.dialog([
        ['n', 'Le entregás los 7 sobres negros en orden y Hannah lee el poema completo:'],
        ...FRAGMENTOS.map((f) => ['h', `"${f}"`, 'feliz']),
      ]);
      await UI.showRingCloseup();
      if (!(await ctx.askStrict(DIALOGUES.m12.proposalPrompt, DIALOGUES.m12.proposalChoices))) return;

      take('anillo');
      await runCutscene('propuesta', 'Siete sobres negros, un anillo dorado y un "¡Sí, quiero!" inolvidable.');
      state.act = 2;
      setMood('tranquila');
      ctx.album({
        id: 'm12',
        title: 'La propuesta de noviazgo',
        caption: '"…permitiéndome ser el poeta que escribe nuestra historia como tu devoto amante."',
        kind: 'photo',
        photo: 'anillo',
      });
      await ctx.complete({ bond: 'Novios oficiales' });
    },

    async finishAdoptionHome() {
      scene.cat.visible = true;
      scene.cat.follow = false;
      scene.cat.x = SPOTS.hogar.puerta - 80;
      await ctx.walk('cat', SPOTS.hogar.rinconSuki - 55);
      scene.cat.sleep = true;
      scene.cat.emote = 'zz';
      await runCutscene('gato', `${CONFIG.gato.nombre} estrena su camita en el hogar y enciende el último corazón.`);
      await UI.dialog(DIALOGUES.a4.closing);
      ctx.album({
        id: 'a4',
        title: `Bienvenida a casa, ${CONFIG.gato.nombre}`,
        caption: `${CONFIG.gato.nombre} ya es nuestra compañera inseparable.`,
        kind: 'photo',
        photo: 'suki',
      });
      await ctx.complete({ bond: `Familia junto a Hannah y ${CONFIG.gato.nombre}` });
    },

    // BLOQUEO ESTRICTO: no marca completado ni desbloquea el siguiente nivel si falta algún ítem
    async complete({ bond } = {}) {
      const missing = missingNodeItems(node);
      if (missing.length > 0) {
        const names = missing.map((id) => ITEMS[id]?.nombre || id).join(', ');
        UI.toast(`Aún falta recoger en escena: ${names}`, 'star');
        UI.setObjective(`Recogé el 100% de los ítems para completar el nivel (falta: ${names})`);
        return false;
      }

      const first = !isDone(node.id);
      if (bond) setBond(bond);
      if (node.heart !== false) {
        addHeart(node.id);
        if (node.id === 'm12') addHeart('m12_climax');
        if (node.id === 'a4') addHeart('a4_suki');
      }
      markCompleted(node.id);
      resetPatience();
      UI.updateHUD();
      await UI.missionComplete(node, first);
      enterMap(nextSuggestedNode(node.id));
      return true;
    },

    async epilogue() {
      markCompleted('ep');
      const mins = Math.max(1, Math.round((state.playMs || 60000) / 60000));
      await UI.showEpilogue({
        hearts: state.hearts.length,
        album: state.album.length,
        time: mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60} min`,
      });
      enterMap('casa');
    },
  };
  return ctx;
}

function nextSuggestedNode(doneId) {
  const idx = PATH_ORDER.indexOf(doneId);
  if (idx >= 0 && idx + 1 < PATH_ORDER.length) {
    const nxt = NODE_BY_ID[PATH_ORDER[idx + 1]];
    if (nxt && getNodeStatus(nxt) !== 'bloqueado') return nxt.id;
  }
  return doneId;
}

async function startNode(node, entryMode = 'mission') {
  initAudio();
  UI.closeAllOverlays();
  UI.hideNodeCard();
  input.clear();
  pointerWalkX = null;
  activeNode = node;
  activeEntryMode = entryMode;
  state.lastNode = node.id;

  if (entryMode === 'mission') {
    markStarted(node.id);
    resetPatience();
  }
  save();

  const ctx = makeCtx(node, entryMode);
  activeCtx = ctx;
  const baseCfg = entryMode === 'free' ? freeScene(node, ctx) : node.scene(ctx);
  const loc = baseCfg.loc || node.loc;
  const time = baseCfg.time || node.time;

  scene = new Scene({
    ...baseCfg,
    loc,
    time,
    matiasGreek: baseCfg.matiasGreek ?? state.matiasDressedGreek,
    hannahGreek: baseCfg.hannahGreek ?? state.hannahDressedGreek,
    cat: baseCfg.cat != null ? baseCfg.cat : state.sukiAdopted,
    objects: [...(baseCfg.objects || []), ...extras(loc, ctx)],
  });

  mode = 'scene';
  updateChrome();
  playMusic(node.music || 'tierno');
  UI.setObjective('');

  if (entryMode === 'free') {
    const pendingExtras = extras(loc, ctx).filter((o) => !o.when || o.when()).length;
    UI.setObjective(pendingExtras > 0
      ? `${node.title} — ¡Hay ${pendingExtras} objeto(s) brillante(s) para recoger en esta escena!`
      : `${node.title} — Paseo libre`);
  } else if (node.intro) {
    scene.busy = true;
    try { await node.intro(ctx); } finally { if (scene) scene.busy = false; }
  }
}

// ---------- Cinemáticas ----------
function runCutscene(cutId, captionText) {
  return new Promise((resolve) => {
    const def = CUTS[cutId];
    if (!def) return resolve();
    const prevMode = mode;
    mode = 'cutscene';
    UI.setCutsceneActive(true);
    updateChrome();
    renderer.startCutscene(def);
    if (cutId === 'beso') sfx('kiss');
    else if (cutId === 'propuesta') sfx('firework');
    else if (cutId === 'gato') sfx('meow');
    else sfx('sparkle');

    let finished = false;
    let removeCap = () => {};
    const finish = () => {
      if (finished) return;
      finished = true;
      removeCap();
      renderer.cut = null;
      UI.setCutsceneActive(false);
      mode = prevMode;
      updateChrome();
      resolve();
    };
    removeCap = UI.cutsceneCaption(captionText, () => {
      if (renderer.cut && renderer.cut.t > 0.7) finish();
    });
    const check = setInterval(() => {
      if (finished) { clearInterval(check); return; }
      if (!renderer.cut || renderer.cut.t >= def.dur) {
        clearInterval(check);
        finish();
      }
    }, 80);
    const onSkipKey = (e) => {
      if (['KeyE', 'Space', 'Enter'].includes(e.code) && renderer.cut && renderer.cut.t > 0.8) {
        window.removeEventListener('keydown', onSkipKey);
        finish();
      }
    };
    window.addEventListener('keydown', onSkipKey);
  });
}

// ---------- HUD Handlers ----------
UI.setSnapshotRenderer((cv, snapId) => {
  renderer.renderSnapshot(cv, SNAPS[snapId] || SNAPS.picnic);
});

UI.setHudHandler(async (action) => {
  initAudio();
  if (action === 'inventario') {
    const defaultTab = (activeNode?.id === 'm7' || (flag('m7.hunt') && !isNodeTrulyDone(NODE_BY_ID.m7))) ? 'griego' : 'items';
    UI.openInventory(defaultTab);
  } else if (action === 'album') UI.openAlbum();
  else if (action === 'telefono') UI.openPhone();
  else if (action === 'puzzle') {
    const wasSolved = state.puzzleSolved;
    const solved = await MG.puzzle();
    UI.updateHUD();
    if (!wasSolved && solved) {
      UI.toast('¡Poema armado! Buscá el anillo oculto en El Atardecer.', 'anillo');
      if (mode === 'map') refreshMap();
      else UI.setObjective('Buscá el destello del anillo en el centro de El Atardecer');
    }
  } else if (action === 'mute') {
    const next = !isMuted();
    setMuted(next);
    state.settings.muted = next;
    save();
    UI.updateHUD();
  } else if (action === 'mapa') {
    if (mode === 'scene') enterMap(activeNode?.id);
  } else if (action === 'menu') {
    UI.openMenu({
      inScene: mode === 'scene',
      onMap: () => enterMap(activeNode?.id),
      onReset: () => { resetGame(); enterMap('m1'); },
      onTitle: () => openTitleScreen(),
    });
  } else if (action === 'touch-changed') {
    save();
    updateChrome();
  } else if (action === 'imported') {
    setMuted(!!state.settings.muted);
    setMusicEnabled(state.settings.music !== false);
    UI.updateHUD();
    enterMap(state.lastNode || 'm1');
  }
});

setKeyRouter((e, type) => {
  initAudio();
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) pointerWalkX = null;
  if (mode === 'title') return false;
  if (UI.handleKey(e, type)) return true;
  if (mode === 'map' && type === 'down' && e.code === 'Escape' && UI.nodeCardOpen()) {
    UI.hideNodeCard();
    return true;
  }
  return false;
});

stageWrap.addEventListener('pointerdown', (e) => {
  initAudio();
  if (e.target.closest('.node') || e.target.closest('#greek-widget') || e.target.closest('#touch') || e.target.closest('#btn-mapa') || e.target.closest('#dialog')) {
    return;
  }
  if (mode === 'map') {
    UI.hideNodeCard();
  } else if (mode === 'scene' && scene && !UI.isBlocking() && !scene.busy) {
    const rect = canvas.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const worldX = scene.camX + relX;
    if (scene.nearest && Math.abs((typeof scene.nearest.x === 'function' ? scene.nearest.x() : scene.nearest.x) - worldX) < 95) {
      input.pressAction();
    } else {
      pointerWalkX = Math.max(45, Math.min(scene.width - 45, worldX));
    }
  }
});

window.addEventListener('resize', () => {
  renderer.syncDPR();
  if (mode === 'scene') updateChrome();
});

bindTouchButton(document.getElementById('t-left'), 'left');
bindTouchButton(document.getElementById('t-right'), 'right');
bindTouchButton(document.getElementById('t-act'), 'action');

on('inventory', () => { if (mode === 'map') refreshMap(); });
on('puzzle', () => { if (mode === 'map') refreshMap(); });

// ---------- Título ----------
function openTitleScreen() {
  UI.closeAllOverlays();
  UI.hideNodeCard();
  scene = null;
  mode = 'title';
  updateChrome();
  playMusic('titulo');
  UI.showTitle({
    canContinue: hasSave(),
    onContinue: () => {
      initAudio();
      load();
      setMuted(!!state.settings.muted);
      setMusicEnabled(state.settings.music !== false);
      UI.updateHUD();
      enterMap(state.lastNode || 'm1');
    },
    onNew: () => {
      initAudio();
      resetGame();
      UI.updateHUD();
      enterMap('m1');
    },
  });
}

// ---------- Loop principal ----------
let lastTime = performance.now();
let saveAcc = 0;

function buildMapDrawState() {
  const path = PATH_ORDER.map((id) => NODE_BY_ID[id]).filter(Boolean);
  const spurs = NODES.filter((n) => n.spurFrom && getNodeStatus(n) !== 'oculto')
    .map((n) => ({ a: NODE_BY_ID[n.spurFrom], b: n }))
    .filter((s) => s.a && s.b);
  const markerNode = NODE_BY_ID[state.lastNode] || path[0];
  return {
    camX: 0,
    path,
    spurs,
    isLit: (id) => isNodeTrulyDone(NODE_BY_ID[id]),
    marker: markerNode ? { x: markerNode.x, y: markerNode.y } : null,
    hannahToo: state.act >= 2,
    matiasGreek: state.matiasDressedGreek,
    hannahGreek: state.hannahDressedGreek,
    cat: state.sukiAdopted,
  };
}

function positionPrompt() {
  if (mode !== 'scene' || !scene || !scene.nearest || UI.isBlocking() || scene.busy) {
    UI.setPrompt(null);
    return;
  }
  const ob = scene.nearest;
  const ox = (typeof ob.x === 'function' ? ob.x() : ob.x) - scene.camX;
  const oy = GROUND - (ob.promptY || 132);
  const rect = canvas.getBoundingClientRect();
  const wrapRect = stageWrap.getBoundingClientRect();
  const sx = (rect.left - wrapRect.left) + (ox / W) * rect.width;
  const sy = (rect.top - wrapRect.top) + (oy / H) * rect.height;
  UI.setPrompt(ob.label || 'Interactuar', sx, Math.max(54, sy));
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'map' || mode === 'scene') {
    state.playMs = (state.playMs || 0) + dt * 1000;
    saveAcc += dt;
    if (saveAcc > 15) { saveAcc = 0; save(); }
  }

  if (mode === 'title') {
    if (!frame.titleLoc) frame.titleLoc = buildLocation('el_atardecer', 'atardecer');
    renderer.beginFrame(dt);
    renderer.x.drawImage(frame.titleLoc.canvas, 0, 0);
    renderer.drawVignette(0.42);
  } else if (mode === 'map') {
    renderer.drawMap(buildMapDrawState(), dt);
  } else if (mode === 'scene' && scene) {
    const locked = UI.isBlocking() || scene.busy;
    if (pointerWalkX != null && Math.abs(scene.player.x - pointerWalkX) <= 20) {
      pointerWalkX = null;
    }
    const triggered = scene.update(dt, input, locked, pointerWalkX);
    renderer.drawScene(scene, dt);
    positionPrompt();
    if (triggered && triggered.act && !scene.busy) {
      pointerWalkX = null;
      scene.busy = true;
      Promise.resolve(triggered.act()).finally(() => { if (scene) scene.busy = false; });
    }
  } else if (mode === 'cutscene') {
    renderer.drawCutscene(dt);
  }

  requestAnimationFrame(frame);
}

// ---------- Boot ----------
(async function boot() {
  UI.initUI();
  if (hasSave()) load();
  setMuted(!!state.settings.muted);
  setMusicEnabled(state.settings.music !== false);
  await loadAssets((p) => UI.loadingProgress(p));
  renderer.buildMap();
  UI.buildHUD();
  UI.hideLoading();
  openTitleScreen();
  requestAnimationFrame((t) => { lastTime = t; frame(t); });
})();
