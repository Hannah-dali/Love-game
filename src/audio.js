// Audio sintetizado con Web Audio API: efectos chiptune y una música lo-fi muy suave.
// No necesita archivos; el contexto se crea con el primer gesto del usuario.

let ac = null;
let master = null;
let sfxGain = null;
let musicGain = null;
let muted = false;
let musicEnabled = true;
let theme = null;
let timer = null;
let nextTime = 0;
let step = 0;

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(ac.destination);
  sfxGain = ac.createGain();
  sfxGain.gain.value = 0.45;
  sfxGain.connect(master);
  musicGain = ac.createGain();
  musicGain.gain.value = musicEnabled ? 0.14 : 0;
  musicGain.connect(master);
  if (theme) startScheduler();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.05);
}
export function isMuted() { return muted; }
export function setMusicEnabled(b) {
  musicEnabled = b;
  if (musicGain) musicGain.gain.setTargetAtTime(b ? 0.14 : 0, ac.currentTime, 0.2);
}

function tone(freq, dur, o = {}) {
  if (!ac) return;
  const { type = 'square', vol = 0.25, when = 0, attack = 0.005, slide = 0, dest = sfxGain, filter = 0 } = o;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (filter) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    osc.connect(f);
    node = f;
  }
  node.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, vol = 0.1, when = 0, freq = 3000, dest = sfxGain) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t);
}

export function sfx(name) {
  if (!ac || muted) return;
  switch (name) {
    case 'blip': tone(660 + Math.random() * 60, 0.03, { vol: 0.05, type: 'square' }); break;
    case 'select': tone(880, 0.05, { vol: 0.12 }); break;
    case 'confirm': tone(660, 0.07, { vol: 0.14 }); tone(990, 0.1, { vol: 0.14, when: 0.06 }); break;
    case 'cancel': tone(440, 0.08, { vol: 0.1, slide: -120 }); break;
    case 'soft': tone(520, 0.12, { vol: 0.1, type: 'triangle', slide: -80 }); tone(415, 0.16, { vol: 0.08, type: 'triangle', when: 0.1 }); break;
    case 'heartbreak':
      tone(494, 0.15, { vol: 0.18, type: 'triangle', slide: -70 });
      tone(370, 0.22, { vol: 0.16, type: 'triangle', when: 0.12, slide: -95 });
      noise(0.08, 0.12, 0.06, 1800);
      break;
    case 'pickup': [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.08, { vol: 0.12, when: i * 0.05 })); break;
    case 'heart': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, { vol: 0.13, type: 'triangle', when: i * 0.07 })); break;
    case 'success': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { vol: 0.12, type: 'square', when: i * 0.09, filter: 2500 })); break;
    case 'shutter': noise(0.05, 0.35, 0, 4000); noise(0.08, 0.25, 0.07, 2500); break;
    case 'step': noise(0.03, 0.04, 0, 900); break;
    case 'page': noise(0.12, 0.08, 0, 1800); break;
    case 'sparkle': [1568, 2093, 2637].forEach((f, i) => tone(f, 0.12, { vol: 0.06, type: 'sine', when: i * 0.06 })); break;
    case 'kiss': tone(1200, 0.06, { vol: 0.08, type: 'sine', slide: 600 }); break;
    case 'meow': tone(700, 0.35, { vol: 0.12, type: 'sawtooth', slide: -300, filter: 1600 }); tone(900, 0.15, { vol: 0.06, type: 'triangle', slide: 200 }); break;
    case 'truck': tone(70, 0.5, { vol: 0.2, type: 'sawtooth', filter: 300 }); noise(0.4, 0.06, 0, 300); break;
    case 'door': tone(220, 0.08, { vol: 0.12, type: 'triangle' }); tone(160, 0.1, { vol: 0.1, type: 'triangle', when: 0.07 }); break;
    case 'whoosh': noise(0.3, 0.12, 0, 1200); break;
    case 'firework': noise(0.5, 0.2, 0, 600); [1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, { vol: 0.05, type: 'sine', when: 0.15 + i * 0.05 })); break;
    default: break;
  }
}

// ---------- Música lo-fi procedural ----------
const THEMES = {
  titulo: { bpm: 70, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]] },
  mapa: { bpm: 76, chords: [[65, 69, 72, 76], [64, 67, 71, 74], [62, 65, 69, 72], [67, 71, 74, 77]] },
  tierno: { bpm: 68, chords: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]] },
  noche: { bpm: 62, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 66]] },
  lluvia: { bpm: 56, chords: [[57, 60, 64, 67], [52, 55, 59, 62], [53, 57, 60, 64], [52, 56, 59, 62]] },
  fiesta: { bpm: 100, chords: [[62, 66, 69, 73], [59, 62, 66, 69], [55, 59, 62, 66], [57, 61, 64, 67]] },
};

export function playMusic(name) {
  if (theme === name) return;
  theme = name;
  step = 0;
  if (ac) { nextTime = ac.currentTime + 0.1; startScheduler(); }
}
export function stopMusic() { theme = null; if (timer) { clearInterval(timer); timer = null; } }

function startScheduler() {
  if (timer) clearInterval(timer);
  nextTime = ac.currentTime + 0.1;
  timer = setInterval(schedule, 40);
}

function schedule() {
  if (!ac || !theme) return;
  const th = THEMES[theme];
  const eighth = 60 / th.bpm / 2;
  while (nextTime < ac.currentTime + 0.25) {
    const when = nextTime - ac.currentTime;
    const bar = Math.floor(step / 8) % th.chords.length;
    const chord = th.chords[bar];
    const s = step % 8;
    if (s === 0) {
      chord.forEach((n) => tone(midi(n), eighth * 8, { type: 'triangle', vol: 0.05, when, attack: 0.4, dest: musicGain, filter: 1200 }));
      tone(midi(chord[0] - 24), eighth * 3, { type: 'sine', vol: 0.18, when, dest: musicGain });
    }
    if (s === 4) tone(midi(chord[0] - 24), eighth * 3, { type: 'sine', vol: 0.12, when, dest: musicGain });
    const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
    if (s % 2 === 0 || Math.random() < 0.35) {
      tone(midi(chord[pattern[s]] + 12), eighth * 1.6, { type: 'sine', vol: 0.07, when, dest: musicGain, filter: 2200 });
    }
    if (s % 2 === 1) noise(0.03, 0.025, when, 7000, musicGain);
    nextTime += eighth;
    step++;
  }
}
