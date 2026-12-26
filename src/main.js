// ============================================================================
// Orquestador principal HD 1280×720:
// - Mapa selector interactivo sobre fondo_mapa.jpeg (NO runner continuo).
// - REGLA CRÍTICA DE BLOQUEO DE PROGRESIÓN: los destellos del nodo en el mapa
//   NO desaparecen y la misión NO se marca como completada ni habilita la
//   siguiente hasta recoger el 100% de los ítems obligatorios del nivel.
// - Sistema de 3 corazones de paciencia por misión (Corazón Roto + reinicio).
// - Transformación dual de Dioses Griegos ("Vestirse" + "Dar ropa a Hannah").
// ============================================================================

import { loadAssets, isRealItemLoaded } from './assets.js?v=9';
import {
  state, load, save, resetGame, hasSave, on,
  give, take, has, wasCollected, clearCollected, flag, setFlag, isDone, markStarted, markCompleted,
  resetPatience, damagePatience, boostLove, addHeart, setBond, setMood,
  greekCounts, hasGreekPiece, dressMatiasGreek, giveHannahGreekClothes,
  clearGreekOutfitsOutsideM7, isMissionSevenId,
  ALL_GREEK_ITEMS, GREEK_MATIAS_IDS, GREEK_HANNAH_IDS, ITEMS, sobresCount,
  REQUIRED_MOVE_ITEMS, REQUIRED_HOME_ITEMS, REQUIRED_M9_ITEMS, REQUIRED_M11_ITEMS,
  addAlbum, addContact, addChat, addAgenda, addClue, solveClue,
} from './state.js?v=9';
import { input, setKeyRouter, bindTouchButton } from './input.js?v=9';
import { initAudio, sfx, playMusic, setMuted, isMuted, setMusicEnabled } from './audio.js?v=9';
import { W, H, GROUND, SPOTS, Renderer, buildLocation, drawCat, drawTruck } from './renderer.js?v=9';
import { Scene } from './scene.js?v=9';
import * as UI from './ui.js?v=9';
import * as MG from './minigames.js?v=9';
import {
  NODES, NODE_BY_ID, PATH_ORDER, CUTS, SNAPS, ENVELOPE_SPOTS,
  extras, freeScene, currentObjective, missingNodeItems, hasAllNodeItems,
} from './data/missions.js?v=9';
import { DIALOGUES, FRAGMENTOS } from './data/dialogues.js?v=9';
import { CONFIG } from './data/config.js?v=9';

const canvas = document.getElementById('stage');
const stageWrap = document.getElementById('stage-wrap');
const renderer = new Renderer(canvas);

let mode = 'title'; // 'title' | 'map' | 'scene' | 'cutscene'
let activeNode = null;
let activeEntryMode = 'mission';
let scene = null;
let activeCtx = null;
let pointerWalkX = null;
let hoveredObj = null;
let pendingAutoObj = null;
let activeDex = null;
let restartInProgress = false;

function isM12EnvelopeHuntActive() {
  return !!(flag('m12.hunt') && !isNodeTrulyDone(NODE_BY_ID.m12));
}

function refreshEnvelopesPanel() {
  if (!isM12EnvelopeHuntActive()) {
    UI.updateEnvelopesWidget({ doneCount: 0, items: [] });
    return;
  }
  const items = ENVELOPE_SPOTS.map(([sc, sx, zoneNode, zoneNum, zoneLabel], i) => ({
    num: i + 1,
    id: 'sobre' + (i + 1),
    scene: sc,
    x: sx,
    zoneNode,
    zoneNum,
    zoneLabel,
    collected: wasCollected('sobre' + (i + 1)),
  }));
  UI.updateEnvelopesWidget({ doneCount: sobresCount(), items }, (zoneNodeId) => {
    const target = NODE_BY_ID[zoneNodeId];
    if (!target) return;
    const st = getNodeStatus(target);
    if (st === 'bloqueado' || st === 'oculto') return;
    startNode(target, st === 'completado' ? 'free' : 'mission');
  });
}

const isTouchDevice = () => ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
function shouldShowTouch() {
  if (mode === 'dexterity') return state.settings.touch !== 'off';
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
    UI.setSceneContext({ inScene: false, showEnvelopesPanel: isM12EnvelopeHuntActive() });
    refreshEnvelopesPanel();
    UI.setPrompt(null);
    document.getElementById('map-layer').hidden = false;
  } else if (mode === 'scene') {
    const hasPetNearby = !!(scene?.nearest?.petAct);
    UI.showChrome({ hud: true, mapBtn: true, touch: shouldShowTouch(), pet: hasPetNearby });
    UI.setSceneContext({
      inScene: activeEntryMode === 'mission',
      tempBadge: activeNode?.tempBadge || null,
      showGreekPanel: activeNode?.id === 'm7' || (flag('m7.hunt') && !isNodeTrulyDone(NODE_BY_ID.m7)),
      showKissPanel: activeNode?.id === 'm10' && activeEntryMode === 'mission' && !isDone('m10'),
      showShamePanel: activeNode?.id === 'm5' && activeEntryMode === 'mission' && !isDone('m5'),
      showEnvelopesPanel: isM12EnvelopeHuntActive(),
      showShelterPanel: activeNode?.id === 'a4',
      showReadLetterBtn: activeNode?.id === 'ep',
      picnicCompact: activeNode?.id === 'm4',
      isGala: false,
    });
    refreshEnvelopesPanel();
    document.getElementById('map-layer').hidden = true;
  } else if (mode === 'dexterity') {
    UI.showChrome({ hud: true, mapBtn: true, touch: shouldShowTouch(), jump: true });
    UI.setSceneContext({ inScene: true });
    UI.setPrompt(null);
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
  if (n.id === 'casa' && (!state.shelterCompleted || !isNodeTrulyDone(NODE_BY_ID.a4))) return 'bloqueado';
  if (n.id === 'navidad' && (!state.homeCompleted || !isNodeTrulyDone(NODE_BY_ID.casa))) return 'bloqueado';
  if (n.id === 'ep' && (!state.homeCompleted || !state.christmasCompleted || !isNodeTrulyDone(NODE_BY_ID.navidad))) return 'bloqueado';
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
  if (loc === 'primer_beso') return nodeId === 'm10';
  if (loc === 'hannah_enojada') return nodeId === 'a1';
  if (loc === 'mudanza_calle') return nodeId === 'a3';
  if (loc === 'navidad_depto') return nodeId === 'navidad';
  if (loc === 'kiosco') return nodeId === 'kiosco';
  if (loc === 'refugio') return nodeId === 'a4';
  if (loc === 'hogar') return nodeId === 'casa';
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
    for (let i = 0; i < ENVELOPE_SPOTS.length; i++) {
      const [eLoc, , zNode] = ENVELOPE_SPOTS[i];
      if (!wasCollected('sobre' + (i + 1)) && (zNode === node.id || (primary && eLoc === loc))) {
        return true;
      }
    }
    if (state.puzzleSolved && !has('anillo') && (node.id === 'm1' || node.id === 'm12')) return true;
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
  if (node.id === 'a4' && (!state.sukiAdopted || !state.secondCatId)) {
    return true;
  }
  if ((state.homeUnlocked || isDone('a4')) && !state.homeCompleted) {
    if (loc === 'kiosco' && (!wasCollected('suki_camita') || !wasCollected('suki_comedero'))) return true;
    if (node.id === 'casa') return true;
  }
  if (node.id === 'navidad' && !state.christmasCompleted) {
    return true;
  }
  if (node.id === 'ep' && !state.epilogueMessage) {
    return true;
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
  refreshEnvelopesPanel();
}

function cancelActiveDexterity() {
  if (activeDex) {
    const d = activeDex;
    activeDex = null;
    d.finish(false);
  }
}

function enterMap(focusId = null) {
  cancelActiveDexterity();
  UI.closeAllOverlays();
  UI.hideNodeCard();
  pointerWalkX = null;
  scene = null;
  activeNode = null;
  activeCtx = null;
  state.activeMissionId = null;
  clearGreekOutfitsOutsideM7(null);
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
    if (n.id === 'ep') {
      actions.push({ label: '💌 Ver Epílogo y Postal Navideña', onClick: () => startNode(n, 'mission') });
    } else if (n.id === 'navidad') {
      actions.push({ label: '⭐ Rejugar Nivel de Navidad', onClick: () => startNode(n, 'mission') });
    } else if (n.id === 'casa') {
      actions.push({ label: '🏠 Visitar Hogar', onClick: () => startNode(n, 'mission') });
    } else if (n.id === 'a4') {
      actions.push({ label: '🐾 Visitar Refugio "Patitas"', onClick: () => startNode(n, 'mission') });
    } else {
      actions.push({ label: 'Explorar lugar (buscar objetos / pasear)', onClick: () => startNode(n, 'free') });
    }
    if (n.replay && n.id !== 'navidad') {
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
      clearFlags(['m5.laugh', 'm5.joke', 'm5.icebroken']);
      setMood('molesta');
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
      clearCollected(REQUIRED_M9_ITEMS);
      break;
    case 'm10':
      clearFlags(['m10.cortinas', 'm10.mesa', 'm10.puerta', 'm10.luz_celu', 'm10.nota_coartada', 'm10.alibiOk']);
      break;
    case 'm11':
      clearCollected(REQUIRED_M11_ITEMS);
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
    case 'a3':
      clearCollected([...REQUIRED_MOVE_ITEMS, 'camion_fletes']);
      clearFlags(['a3.start', 'a3.ramonHere', 'a3.cargado', 'a3.fin']);
      break;
    case 'casa':
      clearCollected(REQUIRED_HOME_ITEMS);
      clearFlags(['casa.start', 'casa.camita', 'casa.comedero']);
      state.homeCompleted = false;
      break;
    case 'navidad':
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
    await startNode(NODE_BY_ID.m7, 'mission', { skipIntro: true });
  }
  if (!scene || !activeCtx) return;

  if (scene.busy) return;
  scene.busy = true;
  try {
    if (who === 'matias' && !state.matiasDressedGreek) {
      dressMatiasGreek();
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
    updateKissWidget: (data) => UI.updateKissWidget(data),
    updateShameWidget: (data) => UI.updateShameWidget(data),
    updateShelterWidget: (data) => UI.updateShelterWidget(data, () => {
      if (NODE_BY_ID.casa) startNode(NODE_BY_ID.casa, 'mission');
    }),
    refreshEnvelopesWidget: () => refreshEnvelopesPanel(),
    isEnvelopeSpriteLoaded: () => isRealItemLoaded('sobres_negros'),
    runDexterity: (cfg) => runDexterityStage(cfg, ctx),
    runChristmas: (cfg) => runChristmasStage(cfg, ctx),
    showChristmasWinModal: (cnt) => UI.showChristmasCompletedModal(cnt),
    showHomeWinModal: () => UI.showHomeCompletedModal({
      onGoChristmas: () => { if (NODE_BY_ID.navidad) startNode(NODE_BY_ID.navidad, 'mission'); },
      onBackToMap: () => enterMap('navidad'),
    }),
    openPostcardAfterChristmas: () => UI.openChristmasPostcard({
      showGoEpilogue: true,
      onGoEpilogue: () => { if (NODE_BY_ID.ep) startNode(NODE_BY_ID.ep, 'mission'); },
      onReplayChristmas: () => { if (NODE_BY_ID.navidad) startNode(NODE_BY_ID.navidad, 'mission'); },
      onBackToMap: () => enterMap('ep'),
    }),
    goToNode: (id) => {
      const target = NODE_BY_ID[id];
      if (target) startNode(target, target.type === 'place' ? 'place' : 'mission');
    },
    markShelterCompletedOnly() {
      addHeart('a4');
      setBond(`Familia con ${CONFIG.gato.nombre} y su hermanito`);
      markCompleted('a4');
      UI.updateHUD();
    },
    markHomeCompletedOnly() {
      addHeart('a4_suki');
      setBond(`Hogar listo con ${CONFIG.gato.nombre} y su hermanito`);
      markCompleted('casa');
      resetPatience();
      UI.updateHUD();
    },
    markChristmasCompletedOnly() {
      addHeart('navidad');
      setBond('Primera Navidad en familia');
      markCompleted('navidad');
      UI.updateHUD();
    },
    async playPetting(colorId, targetX) {
      if (!scene) return;
      await ctx.walk('m', Math.max(70, targetX - 42));
      sfx('meow');
      for (let f = 0; f < 6; f++) {
        if (!scene) break;
        scene.pettingAnim = { colorId, frame: f, x: targetX - 18 };
        if (f === 2 || f === 4) {
          renderer.spawn('heart', targetX, GROUND - 95, 4, { spread: 44, vy: 65 });
        }
        await UI.wait(215);
      }
      if (scene) {
        scene.pettingAnim = null;
        scene.player.pose = 'front';
      }
    },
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

    async askStrict(promptText, options, opts = {}) {
      const spk = typeof opts === 'string' ? opts : (opts.spk || 'm');
      const expr = typeof opts === 'string' ? 'neutral' : (opts.expr || 'neutral');
      const onFail = typeof opts === 'object' ? opts.onFail : null;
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
        if (onFail) onFail();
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
      const ok = await ctx.complete({ bond: 'Dúo del Monte Olimpo' });
      if (ok) {
        state.matiasDressedGreek = false;
        state.hannahDressedGreek = false;
        save();
      }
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

    async epilogue({ skipLetter = false } = {}) {
      const openLetter = async () => {
        await UI.openEpilogueLetter({
          onContinue: () => openMessageCard(),
        });
      };
      const openMessageCard = async () => {
        await UI.openEpilogueMessageCard({
          initialText: state.epilogueMessage || '',
          onOpenLetter: () => openLetter(),
          onOpenPostcard: () => openPostcardFromEpilogue(),
          onBackToMap: () => enterMap('ep'),
        });
      };
      const openPostcardFromEpilogue = async () => {
        await UI.openChristmasPostcard({
          showGoEpilogue: false,
          onEditMessage: () => openMessageCard(),
          onReplayChristmas: () => {
            if (NODE_BY_ID.navidad) startNode(NODE_BY_ID.navidad, 'mission');
          },
          onBackToMap: () => enterMap('ep'),
        });
      };
      if (skipLetter) await openMessageCard();
      else await openLetter();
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

async function startNode(node, entryMode = 'mission', opts = {}) {
  cancelActiveDexterity();
  initAudio();
  UI.closeAllOverlays();
  UI.hideNodeCard();
  input.clear();
  pointerWalkX = null;
  activeNode = node;
  activeEntryMode = entryMode;
  state.lastNode = node.id;
  const currentMissionId = (entryMode === 'mission' && node.id === 'm7') ? 7 : node.id;
  state.activeMissionId = currentMissionId;
  clearGreekOutfitsOutsideM7(currentMissionId);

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
    missionId: currentMissionId,
    cat: baseCfg.cat != null ? baseCfg.cat : state.sukiAdopted,
    secondCatColor: baseCfg.secondCatColor !== undefined ? baseCfg.secondCatColor : (state.secondCatId || null),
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
  } else if (node.intro && !opts.skipIntro) {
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
    if (mode === 'scene' || mode === 'dexterity') enterMap(activeNode?.id);
  } else if (action === 'leer-carta') {
    if (activeNode?.id === 'ep' && activeCtx) activeCtx.epilogue({ skipLetter: false });
  } else if (action === 'menu') {
    UI.openMenu({
      inScene: mode === 'scene' || mode === 'dexterity',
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

function findObjectAtPointer(e) {
  if (!scene) return null;
  const rect = canvas.getBoundingClientRect();
  const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
  const relY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * H;
  const worldX = scene.camX + relX;
  let hit = null;
  let best = 99999;
  for (const ob of scene.objects) {
    if (!ob.act || !scene.isVisible(ob)) continue;
    const ox = typeof ob.x === 'function' ? ob.x() : ob.x;
    const oy = GROUND - (ob.y || 48);
    const dx = Math.abs(ox - worldX);
    const dy = Math.abs(oy - relY);
    const hitR = ob.isEnvelope ? 75 : 62;
    if (dx <= hitR && dy <= 95 && dx < best) {
      best = dx;
      hit = ob;
    }
  }
  return hit;
}

function triggerOrWalkToObject(ob) {
  if (!scene || !ob || scene.busy || UI.isBlocking()) return;
  const ox = typeof ob.x === 'function' ? ob.x() : ob.x;
  const reach = ob.r || 82;
  if (Math.abs(ox - scene.player.x) <= reach) {
    pointerWalkX = null;
    pendingAutoObj = null;
    scene.busy = true;
    Promise.resolve(ob.act()).finally(() => { if (scene) scene.busy = false; });
  } else {
    pendingAutoObj = ob;
    pointerWalkX = Math.max(45, Math.min(scene.width - 45, ox));
  }
}

stageWrap.addEventListener('pointermove', (e) => {
  if (mode !== 'scene' || !scene || UI.isBlocking() || scene.busy) {
    hoveredObj = null;
    return;
  }
  hoveredObj = findObjectAtPointer(e);
});

stageWrap.addEventListener('pointerdown', (e) => {
  initAudio();
  if (e.target.closest('.node') || e.target.closest('#greek-widget') || e.target.closest('#kiss-widget') || e.target.closest('#shame-widget') || e.target.closest('#envelopes-widget') || e.target.closest('#shelter-widget') || e.target.closest('#prompt') || e.target.closest('#touch') || e.target.closest('#btn-mapa') || e.target.closest('#btn-leer-carta') || e.target.closest('#dialog')) {
    return;
  }
  if (mode === 'map') {
    UI.hideNodeCard();
  } else if (mode === 'dexterity' && activeDex && !UI.isBlocking()) {
    input.pressJump();
  } else if (mode === 'scene' && scene && !UI.isBlocking() && !scene.busy) {
    const clickedObj = findObjectAtPointer(e);
    if (clickedObj) {
      triggerOrWalkToObject(clickedObj);
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * W;
    const worldX = scene.camX + relX;
    if (scene.nearest && Math.abs((typeof scene.nearest.x === 'function' ? scene.nearest.x() : scene.nearest.x) - worldX) < 95) {
      input.pressAction();
    } else {
      pendingAutoObj = null;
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
bindTouchButton(document.getElementById('t-jump'), 'jump');
bindTouchButton(document.getElementById('t-pet'), 'pet');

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
    cat: state.sukiAdopted,
    secondCatColor: state.secondCatId || null,
  };
}

function positionPrompt() {
  const targetOb = scene ? (scene.nearest || hoveredObj) : null;
  const pb = document.getElementById('t-pet');
  if (pb) pb.hidden = !(mode === 'scene' && scene?.nearest?.petAct && !UI.isBlocking() && !scene.busy);
  if (mode !== 'scene' || !scene || !targetOb || UI.isBlocking() || scene.busy) {
    UI.setPrompt(null);
    return;
  }
  const ob = targetOb;
  const ox = (typeof ob.x === 'function' ? ob.x() : ob.x) - scene.camX;
  const oy = GROUND - (ob.promptY || 132);
  const rect = canvas.getBoundingClientRect();
  const wrapRect = stageWrap.getBoundingClientRect();
  const sx = (rect.left - wrapRect.left) + (ox / W) * rect.width;
  const sy = (rect.top - wrapRect.top) + (oy / H) * rect.height;
  const runPet = ob.petAct ? () => {
    if (!scene || scene.busy || UI.isBlocking()) return;
    scene.busy = true;
    Promise.resolve(ob.petAct()).finally(() => { if (scene) scene.busy = false; });
  } : null;
  UI.setPrompt(ob.label || 'Interactuar', sx, Math.max(54, sy), () => triggerOrWalkToObject(ob), ob.petLabel || null, runPet);
}

// ---------- Motor parametrizado de Destreza / Saltos (Mudanza, Misión 9 y Misión 11) ----------
function runDexterityStage(cfg, ctx) {
  return new Promise((resolve) => {
    const requiredIds = [...(cfg.requiredIds || [])];
    const [minGap, maxGap] = cfg.spacing || [420, 510];
    const baseSpeed = cfg.scrollSpeed || 300;
    const prevMode = mode;

    const D = {
      loc: cfg.loc,
      groundY: cfg.groundY || GROUND,
      scrollX: 0,
      speed: baseSpeed,
      scrolling: true,
      playerX: 280,
      jumpY: 0,
      vy: 0,
      coyote: 0,
      jumpBuf: 0,
      invuln: 0,
      showHannah: !!cfg.showHannah,
      hannahX: 135,
      hannahEmote: null,
      emoteTimer: 0,
      obstacles: [],
      collectibles: [],
      nextSpawnX: 760,
      waveIdx: 0,
      phase: 'run', // 'run' | 'stopping' | 'truck' | 'done'
      truckX: null,
      ramonVisible: false,
      pausedForHit: false,
      finish(ok) {
        if (D._done) return;
        D._done = true;
        if (activeDex === D) activeDex = null;
        if (mode === 'dexterity') {
          mode = prevMode === 'dexterity' ? 'scene' : prevMode;
          updateChrome();
        }
        resolve(ok);
      },
    };

    const phases = Array.isArray(cfg.phases) && cfg.phases.length ? cfg.phases : null;
    const currentPhaseObj = () => {
      if (!phases) return null;
      return phases.find((p) => p.items.some((id) => !wasCollected(id))) || phases[phases.length - 1];
    };
    const missingIds = () => {
      const ph = currentPhaseObj();
      if (ph) return ph.items.filter((id) => !wasCollected(id));
      return requiredIds.filter((id) => !wasCollected(id));
    };
    const allMissingIds = () => requiredIds.filter((id) => !wasCollected(id));

    const updateDexObjective = () => {
      const totalMiss = allMissingIds();
      const gotCount = requiredIds.length - totalMiss.length;
      if (totalMiss.length === 0) {
        UI.setObjective(`¡${cfg.counterLabel || 'Objetivos'}: ${requiredIds.length}/${requiredIds.length} completos!`);
      } else {
        const ph = currentPhaseObj();
        const phasePrefix = ph ? `Fase ${ph.phase}/${phases.length} · ` : '';
        const missNames = missingIds().map((id) => ITEMS[id]?.nombre || id).join(', ');
        UI.setObjective(`${phasePrefix}Objetos: ${gotCount}/${requiredIds.length} · Saltá con Espacio/W/↑ — Falta: ${missNames}`);
      }
    };

    // Spawnea una tanda con obstáculos de la fase activa y SOLO los ítems que todavía falten en esa fase
    const spawnWave = () => {
      const ph = currentPhaseObj();
      if (ph) {
        D.speed = ph.speed || baseSpeed;
      }
      const miss = missingIds();
      if (miss.length === 0) return;
      const pool = ph?.obstaclePool || cfg.obstaclePool || [];
      const [gMin, gMax] = ph?.spacing || [minGap, maxGap];
      let cursor = Math.max(D.nextSpawnX, D.scrollX + W + 140);

      for (let i = 0; i < miss.length; i++) {
        const id = miss[i];
        const obSpec = pool[(D.waveIdx + i) % Math.max(1, pool.length)];
        if (obSpec) {
          D.obstacles.push({ ...obSpec, worldX: cursor });
        }
        const vis = cfg.collectibleVisuals?.[id] || {};
        const offsetAfterOb = (vis.altY || 54) >= 110 ? 28 : 210;
        D.collectibles.push({
          itemId: id,
          worldX: cursor + offsetAfterOb,
          altY: vis.altY || 56,
          size: vis.size || 68,
          sheet: vis.sheet || null,
          sprite: vis.sprite || null,
          taken: false,
        });
        cursor += gMin + ((D.waveIdx * 73 + i * 59) % Math.max(40, gMax - gMin));
      }
      D.waveIdx++;
      D.nextSpawnX = cursor + 200;
    };

    D.step = (dt) => {
      if (D._done) return;
      if (UI.isBlocking() || D.pausedForHit) {
        input.takeJump();
        return;
      }

      if (D.invuln > 0) D.invuln = Math.max(0, D.invuln - dt);
      if (D.emoteTimer > 0) {
        D.emoteTimer -= dt;
        if (D.emoteTimer <= 0) D.hannahEmote = null;
      }

      // Fase de llegada del camión de Don Ramón al completar el 100% en Mudanza
      if (D.phase === 'stopping') {
        D.speed = Math.max(0, D.speed - 520 * dt);
        D.scrollX += D.speed * dt;
        // Aterrizar suavemente si estaba en el aire
        if (D.jumpY > 0) {
          D.vy -= 1950 * dt;
          D.jumpY = Math.max(0, D.jumpY + D.vy * dt);
        }
        if (D.speed <= 2 && D.jumpY <= 0) {
          D.scrolling = false;
          if (cfg.arriveWithTruck) {
            D.phase = 'truck';
            D.truckX = W + 240;
            sfx('truck');
            D.pausedForHit = true;
            UI.dialog(DIALOGUES.a3.allGathered).finally(() => { D.pausedForHit = false; });
          } else {
            D.finish(true);
          }
        }
        return;
      }

      if (D.phase === 'truck') {
        const targetTruckX = SPOTS.mudanza_calle.camionCalle;
        D.truckX = Math.max(targetTruckX, D.truckX - 360 * dt);
        if (D.truckX <= targetTruckX + 1) {
          D.ramonVisible = true;
          D.phase = 'done';
          setTimeout(() => D.finish(true), 420);
        }
        return;
      }

      if (D.phase !== 'run') return;

      // Avance continuo del fondo + ajuste lateral suave A/D o Flechas
      D.scrollX += D.speed * dt;
      const lat = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (lat) {
        D.playerX = Math.max(190, Math.min(560, D.playerX + lat * 230 * dt));
      }

      // Física de salto ágil con coyote time y jump buffer
      if (D.jumpY <= 0.5) D.coyote = 0.11;
      else D.coyote = Math.max(0, D.coyote - dt);

      if (input.takeJump()) D.jumpBuf = 0.12;
      else D.jumpBuf = Math.max(0, D.jumpBuf - dt);

      if (D.jumpBuf > 0 && D.coyote > 0) {
        D.vy = 820;
        D.jumpY = 2;
        D.coyote = 0;
        D.jumpBuf = 0;
        sfx('select');
      }

      if (D.jumpY > 0 || D.vy > 0) {
        const grav = (!input.jumpHeld && D.vy > 260) ? 2550 : 1950;
        D.vy -= grav * dt;
        D.jumpY += D.vy * dt;
        if (D.jumpY <= 0) {
          D.jumpY = 0;
          D.vy = 0;
        }
      }

      // Limpiar elementos que ya quedaron atrás y re-spawnear faltantes si se acerca el fin de tanda
      D.obstacles = D.obstacles.filter((o) => o.worldX - D.scrollX > -220);
      D.collectibles = D.collectibles.filter((c) => !c.taken && c.worldX - D.scrollX > -180);
      if (D.scrollX + W + 260 >= D.nextSpawnX && missingIds().length > 0) {
        const activeMissing = new Set(D.collectibles.map((c) => c.itemId));
        if (missingIds().some((id) => !activeMissing.has(id))) {
          spawnWave();
        } else {
          D.nextSpawnX = D.scrollX + W + 260;
        }
      }

      // Recolección de ítems (hitbox generosa)
      const pTop = D.jumpY + 150;
      const pBot = D.jumpY;
      for (const it of D.collectibles) {
        if (it.taken) continue;
        const sx = it.worldX - D.scrollX;
        const itY = it.altY || 56;
        if (Math.abs(sx - D.playerX) < 58 && pTop >= itY - 34 && pBot <= itY + 46) {
          it.taken = true;
          if (!wasCollected(it.itemId)) give(it.itemId);
          sfx('sparkle');
          renderer.spawn('sparkle', D.playerX, D.groundY - itY, 16, { world: false, spread: 55 });
          D.hannahEmote = 'heart';
          D.emoteTimer = 1.4;
          const cheers = cfg.cheers || [];
          if (cheers.length) {
            const gotIdx = requiredIds.length - missingIds().length - 1;
            UI.toast(cheers[Math.max(0, gotIdx) % cheers.length], 'heart');
          }
          updateDexObjective();
          if (requiredIds.every(wasCollected)) {
            D.obstacles = [];
            D.phase = 'stopping';
            return;
          }
          // Si acaba de completarse una fase intermedia, ajustar velocidad y spawnear la siguiente fase
          if (phases) {
            const ph = currentPhaseObj();
            if (ph && D.speed !== ph.speed) {
              D.speed = ph.speed;
              UI.toast(`¡${ph.title}!`, 'star');
              spawnWave();
            }
          }
        }
      }

      // Colisión perdonadora con obstáculos
      if (D.invuln <= 0) {
        for (const ob of D.obstacles) {
          const sx = ob.worldX - D.scrollX;
          const hitHalfW = (ob.w || 80) * 0.32;
          const hitH = (ob.h || 76) * 0.74;
          if (Math.abs(sx - D.playerX) < hitHalfW && D.jumpY < hitH) {
            D.invuln = 1.45;
            D.pausedForHit = true;
            D.hannahEmote = '!';
            D.emoteTimer = 1.5;
            const stToasts = cfg.stumbleToasts || [];
            if (stToasts.length) {
              UI.toast(stToasts[Math.floor(Math.random() * stToasts.length)], 'heart');
            }
            ctx.breakHeart(cfg.stumbleBanner).then((survived) => {
              D.pausedForHit = false;
              if (!survived) D.finish(false);
            });
            break;
          }
        }
      }
    };

    activeDex = D;
    input.clear();
    spawnWave();
    mode = 'dexterity';
    updateChrome();
    updateDexObjective();
  });
}

// ---------- Nivel de Navidad (~60 segundos: 3 tramos de 20s + Estrella Final anti-bloqueo) ----------
function runChristmasStage(cfg, ctx) {
  return new Promise((resolve) => {
    const duration = cfg.duration || 60;
    const goal = cfg.goal || 18;
    const prevMode = mode;

    const tranche1Items = ['baston', 'plato_galletas', 'galleta_jengibre', 'esferas', 'regalo_dorado'];
    const tranche2Items = ['campanas', 'botas', 'bola_nieve', 'gorro_nav', 'chocolate_caliente'];
    const tranche3Items = ['campanas', 'bola_nieve', 'regalo_dorado', 'esferas', 'chocolate_caliente', 'muerdago'];

    const tranche1Obs = [
      { sheet: 'navidad', sprite: 'regalo_rojo', w: 72, h: 68 },
      { sheet: 'navidad', sprite: 'vela_nav', w: 68, h: 72 },
      { sheet: 'navidad', sprite: 'farol_nav', w: 66, h: 76 },
    ];
    const tranche2Obs = [
      { sheet: 'navidad', sprite: 'pino_maceta', w: 74, h: 90 },
      { sheet: 'navidad', sprite: 'muneco_nieve', w: 72, h: 86 },
      { sheet: 'navidad', sprite: 'pila_regalos', w: 86, h: 78 },
    ];
    const tranche3Obs = [
      { sheet: 'navidad', sprite: 'pila_regalos', w: 88, h: 82 },
      { sheet: 'navidad', sprite: 'bolsa_regalos', w: 80, h: 84 },
      { sheet: 'navidad', sprite: 'muneco_nieve', w: 74, h: 88 },
      { sheet: 'navidad', sprite: 'pino_maceta', w: 74, h: 92 },
    ];

    const D = {
      loc: cfg.loc || 'navidad_depto',
      groundY: cfg.groundY || GROUND,
      scrollX: 0,
      speed: 275,
      scrolling: true,
      snow: false,
      playerX: 290,
      jumpY: 0,
      vy: 0,
      coyote: 0,
      jumpBuf: 0,
      invuln: 0,
      showHannah: true,
      showCats: true,
      secondCatColor: cfg.secondCatColor || null,
      hannahX: 145,
      hannahEmote: null,
      emoteTimer: 0,
      elapsed: 0,
      collected: 0,
      starSpawned: false,
      obstacles: [],
      collectibles: [],
      nextSpawnX: 700,
      waveIdx: 0,
      pausedForHit: false,
      finish(result) {
        if (D._done) return;
        D._done = true;
        if (activeDex === D) activeDex = null;
        if (mode === 'dexterity') {
          mode = prevMode === 'dexterity' ? 'scene' : prevMode;
          updateChrome();
        }
        resolve(result);
      },
    };

    const fmtTime = (sec) => {
      const s = Math.min(duration, Math.floor(sec));
      const mm = String(Math.floor(s / 60)).padStart(2, '0');
      const ss = String(s % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    };

    const syncHudText = () => {
      if (D.starSpawned) {
        UI.setObjective(`⭐ ¡Tiempo 01:00 cumplido y ${D.collected}/${goal} recuerdos! ¡Agarrá la Estrella de Navidad!`);
      } else if (D.elapsed >= duration && D.collected < goal) {
        UI.setObjective(`Tiempo: 01:00 / 01:00 · Recuerdos/Regalos: ${D.collected}/${goal} (juntá ${goal - D.collected} más para la Estrella)`);
      } else {
        UI.setObjective(`🎄 Tiempo: ${fmtTime(D.elapsed)} / 01:00 · Recuerdos/Regalos: ${D.collected}/${goal}`);
      }
    };

    const spawnFestiveChunk = () => {
      if (D.elapsed >= duration && D.collected >= goal) {
        D.obstacles = [];
        const hasActiveStar = D.collectibles.some((c) => c.isFinalStar && !c.taken && c.worldX - D.scrollX > -40);
        if (!hasActiveStar) {
          D.collectibles.push({
            isFinalStar: true,
            sheet: 'navidad',
            sprite: 'estrella_navidad',
            worldX: D.scrollX + W - 120,
            altY: 112,
            size: 98,
            taken: false,
          });
          if (!D.starSpawned) {
            D.starSpawned = true;
            sfx('sparkle');
            UI.toast(cfg.starSpawnToast || '⭐ ¡Apareció la Estrella de Navidad!', 'heart');
          }
        }
        D.nextSpawnX = D.scrollX + 680;
        return;
      }

      const stage = D.elapsed < 20 ? 1 : D.elapsed < 40 ? 2 : 3;
      const itemsPool = stage === 1 ? tranche1Items : stage === 2 ? tranche2Items : tranche3Items;
      const obsPool = stage === 1 ? tranche1Obs : stage === 2 ? tranche2Obs : tranche3Obs;
      const gap = stage === 1 ? 430 : stage === 2 ? 395 : 370;

      let cursor = Math.max(D.nextSpawnX, D.scrollX + W + 100);
      for (let i = 0; i < 3; i++) {
        const ob = obsPool[(D.waveIdx + i) % obsPool.length];
        D.obstacles.push({ ...ob, worldX: cursor });

        const sp1 = itemsPool[(D.waveIdx * 2 + i) % itemsPool.length];
        const high = stage >= 2 && (i % 2 === 0);
        D.collectibles.push({
          sheet: 'navidad',
          sprite: sp1,
          worldX: cursor + (high ? 18 : 175),
          altY: high ? 136 : 56,
          size: 64,
          taken: false,
        });
        if (stage >= 2 || i === 1) {
          const sp2 = itemsPool[(D.waveIdx * 2 + i + 2) % itemsPool.length];
          D.collectibles.push({
            sheet: 'navidad',
            sprite: sp2,
            worldX: cursor + 255,
            altY: stage === 3 && i === 2 ? 128 : 56,
            size: 60,
            taken: false,
          });
        }
        cursor += gap;
      }
      D.waveIdx++;
      D.nextSpawnX = cursor + 80;
    };

    D.step = (dt) => {
      if (D._done) return;
      if (UI.isBlocking() || D.pausedForHit) {
        input.takeJump();
        return;
      }

      D.elapsed += dt;
      if (D.invuln > 0) D.invuln = Math.max(0, D.invuln - dt);
      if (D.emoteTimer > 0) {
        D.emoteTimer -= dt;
        if (D.emoteTimer <= 0) D.hannahEmote = null;
      }

      // Velocidad y nieve según el tramo (0-20s, 20-40s, 40-60s+)
      if (D.elapsed < 20) {
        D.speed = 275;
        D.snow = false;
      } else if (D.elapsed < 40) {
        D.speed = 315;
        D.snow = false;
      } else {
        D.speed = D.starSpawned ? 265 : 345;
        D.snow = true;
      }

      D.scrollX += D.speed * dt;
      const lat = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (lat) D.playerX = Math.max(190, Math.min(560, D.playerX + lat * 235 * dt));

      if (D.jumpY <= 0.5) D.coyote = 0.11;
      else D.coyote = Math.max(0, D.coyote - dt);

      if (input.takeJump()) D.jumpBuf = 0.12;
      else D.jumpBuf = Math.max(0, D.jumpBuf - dt);

      if (D.jumpBuf > 0 && D.coyote > 0) {
        D.vy = 825;
        D.jumpY = 2;
        D.coyote = 0;
        D.jumpBuf = 0;
        sfx('select');
      }

      if (D.jumpY > 0 || D.vy > 0) {
        const grav = (!input.jumpHeld && D.vy > 260) ? 2550 : 1950;
        D.vy -= grav * dt;
        D.jumpY += D.vy * dt;
        if (D.jumpY <= 0) { D.jumpY = 0; D.vy = 0; }
      }

      D.obstacles = D.obstacles.filter((o) => o.worldX - D.scrollX > -200);
      D.collectibles = D.collectibles.filter((c) => !c.taken && c.worldX - D.scrollX > -160);
      if ((D.elapsed >= duration && D.collected >= goal && !D.starSpawned) || D.scrollX + W + 220 >= D.nextSpawnX) {
        spawnFestiveChunk();
      }

      const pTop = D.jumpY + 150;
      const pBot = D.jumpY;
      for (const it of D.collectibles) {
        if (it.taken) continue;
        const sx = it.worldX - D.scrollX;
        const itY = it.altY || 56;
        if (Math.abs(sx - D.playerX) < (it.isFinalStar ? 72 : 58) && pTop >= itY - 36 && pBot <= itY + 48) {
          it.taken = true;
          sfx('sparkle');
          renderer.spawn('sparkle', D.playerX, D.groundY - itY, it.isFinalStar ? 32 : 12, { world: false, spread: 70 });
          if (it.isFinalStar) {
            renderer.spawn('heart', D.playerX, D.groundY - 120, 14, { world: false, spread: 120 });
            D.scrolling = false;
            setTimeout(() => D.finish({ ok: true, collected: D.collected }), 520);
            return;
          }
          D.collected++;
          D.hannahEmote = 'heart';
          D.emoteTimer = 1.1;
          if (D.collected % 5 === 0 && cfg.cheers?.length) {
            UI.toast(cfg.cheers[(D.collected / 5 - 1) % cfg.cheers.length], 'heart');
          }
        }
      }

      if (D.invuln <= 0 && !D.starSpawned) {
        for (const ob of D.obstacles) {
          const sx = ob.worldX - D.scrollX;
          const hitHalfW = (ob.w || 76) * 0.31;
          const hitH = (ob.h || 74) * 0.72;
          if (Math.abs(sx - D.playerX) < hitHalfW && D.jumpY < hitH) {
            D.invuln = 1.5;
            D.pausedForHit = true;
            D.hannahEmote = '!';
            D.emoteTimer = 1.4;
            ctx.breakHeart(cfg.stumbleBanner).then((survived) => {
              D.pausedForHit = false;
              if (!survived) D.finish({ ok: false, collected: D.collected });
            });
            break;
          }
        }
      }

      syncHudText();
    };

    activeDex = D;
    input.clear();
    spawnFestiveChunk();
    mode = 'dexterity';
    updateChrome();
    syncHudText();
  });
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'map' || mode === 'scene' || mode === 'dexterity') {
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
  } else if (mode === 'dexterity' && activeDex) {
    activeDex.step(dt);
    if (activeDex) renderer.drawDexterity(activeDex, dt);
  } else if (mode === 'scene' && scene) {
    const locked = UI.isBlocking() || scene.busy;
    if (pointerWalkX != null && Math.abs(scene.player.x - pointerWalkX) <= 20) {
      pointerWalkX = null;
      if (pendingAutoObj && scene.isVisible(pendingAutoObj) && !locked) {
        const autoTarget = pendingAutoObj;
        pendingAutoObj = null;
        triggerOrWalkToObject(autoTarget);
      }
    }
    const triggered = scene.update(dt, input, locked, pointerWalkX);
    renderer.drawScene(scene, dt);
    positionPrompt();
    if (triggered && !scene.busy) {
      pointerWalkX = null;
      if (triggered.__petOnly && triggered.target?.petAct) {
        scene.busy = true;
        Promise.resolve(triggered.target.petAct()).finally(() => { if (scene) scene.busy = false; });
      } else if (triggered.act) {
        scene.busy = true;
        Promise.resolve(triggered.act()).finally(() => { if (scene) scene.busy = false; });
      }
    }
  } else if (mode === 'dexterity') {
    UI.showChrome({ hud: true, mapBtn: true, touch: shouldShowTouch(), jump: true });
    UI.setSceneContext({ inScene: true });
    UI.setPrompt(null);
    document.getElementById('map-layer').hidden = true;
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
