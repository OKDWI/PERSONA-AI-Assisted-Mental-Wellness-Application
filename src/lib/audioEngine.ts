/**
 * Procedural ambient audio engine using Web Audio API.
 * Generates all sounds in-browser — no files, no CDN, no 403s.
 */

export type SoundType =
  | "rain"
  | "ocean"
  | "forest"
  | "piano"
  | "bowls"
  | "lofi"
  | "fire"
  | "wind";

interface SoundEngine {
  stop: () => void;
}

function ctx(): AudioContext {
  return new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
}

// ── White / Brown noise buffer ─────────────────────────────────────────────
function makeNoiseBuffer(ac: AudioContext, seconds = 4, brown = false): AudioBuffer {
  const sr = ac.sampleRate;
  const buf = ac.createBuffer(1, sr * seconds, sr);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else {
      data[i] = white;
    }
  }
  return buf;
}

function noiseSource(ac: AudioContext, buf: AudioBuffer): AudioBufferSourceNode {
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  return src;
}

// ── Rain ──────────────────────────────────────────────────────────────────
function startRain(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 4);
  const gain = ac.createGain();
  gain.gain.value = 0;

  // High-pass to make it airy
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 1200;

  // Low-pass to soften
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 8000;

  const src = noiseSource(ac, buf);
  src.connect(hp);
  hp.connect(lp);
  lp.connect(gain);
  gain.connect(ac.destination);
  src.start();

  // Fade in
  gain.gain.setTargetAtTime(0.35, ac.currentTime, 1.2);

  // Occasional heavier drops — secondary noise burst
  let dropTimer: ReturnType<typeof setTimeout>;
  function scheduleDrop() {
    const delay = 400 + Math.random() * 1200;
    dropTimer = setTimeout(() => {
      const dropGain = ac.createGain();
      dropGain.gain.setValueAtTime(0.15 + Math.random() * 0.1, ac.currentTime);
      dropGain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
      const dropSrc = noiseSource(ac, buf);
      const dropHp = ac.createBiquadFilter();
      dropHp.type = "highpass";
      dropHp.frequency.value = 2000 + Math.random() * 4000;
      dropSrc.connect(dropHp);
      dropHp.connect(dropGain);
      dropGain.connect(ac.destination);
      dropSrc.start();
      setTimeout(() => { try { dropSrc.stop(); } catch { /* already stopped */ } }, 220);
      scheduleDrop();
    }, delay);
  }
  scheduleDrop();

  return {
    stop() {
      clearTimeout(dropTimer);
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.5);
      setTimeout(() => ac.close(), 1000);
    },
  };
}

// ── Ocean ──────────────────────────────────────────────────────────────────
function startOcean(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 8, true);
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Two layers — low rumble + mid wash
  const layers = [
    { freq: 180, q: 0.8, gain: 0.5 },
    { freq: 400, q: 1.2, gain: 0.35 },
  ];

  const srcs: AudioBufferSourceNode[] = [];
  layers.forEach(({ freq, q, gain: gVal }) => {
    const src = noiseSource(ac, buf);
    const filt = ac.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = freq;
    filt.Q.value = q;
    const g = ac.createGain();
    g.gain.value = gVal;
    src.connect(filt);
    filt.connect(g);
    g.connect(masterGain);
    src.start();
    srcs.push(src);
  });

  // Slow wave LFO — swell rhythm ~7s
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.14;
  lfo.type = "sine";
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.18;
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);
  lfo.start();

  masterGain.gain.setTargetAtTime(0.4, ac.currentTime, 1.5);

  return {
    stop() {
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.7);
      lfo.stop(ac.currentTime + 1);
      setTimeout(() => ac.close(), 1500);
    },
  };
}

// ── Forest Birds ───────────────────────────────────────────────────────────
function startForest(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 4);
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Ambient background — low filtered noise
  const src = noiseSource(ac, buf);
  const filt = ac.createBiquadFilter();
  filt.type = "bandpass";
  filt.frequency.value = 600;
  filt.Q.value = 0.3;
  const bgGain = ac.createGain();
  bgGain.gain.value = 0.12;
  src.connect(filt);
  filt.connect(bgGain);
  bgGain.connect(masterGain);
  src.start();

  // Random bird chirps
  let chirpTimer: ReturnType<typeof setTimeout>;
  function scheduleChirp() {
    chirpTimer = setTimeout(() => {
      const freq = 1800 + Math.random() * 2400;
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.4, ac.currentTime + 0.06);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.9, ac.currentTime + 0.14);

      const g = ac.createGain();
      g.gain.setValueAtTime(0, ac.currentTime);
      g.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.04, ac.currentTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + 0.25);

      // Sometimes a quick double chirp
      if (Math.random() > 0.55) {
        const osc2 = ac.createOscillator();
        osc2.type = "sine";
        osc2.frequency.value = freq * 1.2;
        const g2 = ac.createGain();
        g2.gain.setValueAtTime(0, ac.currentTime + 0.18);
        g2.gain.linearRampToValueAtTime(0.05, ac.currentTime + 0.22);
        g2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.38);
        osc2.connect(g2);
        g2.connect(masterGain);
        osc2.start(ac.currentTime + 0.18);
        osc2.stop(ac.currentTime + 0.4);
      }

      scheduleChirp();
    }, 800 + Math.random() * 3000);
  }
  scheduleChirp();
  masterGain.gain.setTargetAtTime(0.5, ac.currentTime, 1.0);

  return {
    stop() {
      clearTimeout(chirpTimer);
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.5);
      setTimeout(() => ac.close(), 1200);
    },
  };
}

// ── Soft Piano (tone + reverb simulation) ────────────────────────────────
function startPiano(): SoundEngine {
  const ac = ctx();
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Simple pentatonic scale in C — always sounds pleasant
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

  let noteTimer: ReturnType<typeof setTimeout>;
  function scheduleNote() {
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    // Add harmonics for piano-like tone
    const osc2 = ac.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq * 2;
    const osc2g = ac.createGain();
    osc2g.gain.value = 0.15;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.12 + Math.random() * 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 2.0 + Math.random() * 1.5);

    osc.connect(g);
    osc2.connect(osc2g);
    osc2g.connect(g);
    g.connect(masterGain);

    osc.start(ac.currentTime);
    osc2.start(ac.currentTime);
    osc.stop(ac.currentTime + 3.5);
    osc2.stop(ac.currentTime + 3.5);

    noteTimer = setTimeout(scheduleNote, 1200 + Math.random() * 2200);
  }
  scheduleNote();
  masterGain.gain.setTargetAtTime(0.7, ac.currentTime, 0.8);

  return {
    stop() {
      clearTimeout(noteTimer);
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.8);
      setTimeout(() => ac.close(), 1500);
    },
  };
}

// ── Tibetan Bowls ────────────────────────────────────────────────────────
function startBowls(): SoundEngine {
  const ac = ctx();
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Bowl frequencies — actual singing bowl fundamentals
  const bowlFreqs = [110, 174, 210, 285, 396, 432];

  let strikeTimer: ReturnType<typeof setTimeout>;
  function strike() {
    const freq = bowlFreqs[Math.floor(Math.random() * bowlFreqs.length)];

    // Fundamental + overtones
    [1, 2.76, 5.4].forEach((mult, i) => {
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * mult;

      const g = ac.createGain();
      const vol = [0.18, 0.07, 0.03][i];
      const decay = [5.0, 3.5, 2.0][i];
      g.gain.setValueAtTime(vol, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + decay);

      osc.connect(g);
      g.connect(masterGain);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + decay + 0.1);
    });

    strikeTimer = setTimeout(strike, 4000 + Math.random() * 5000);
  }
  strike();
  masterGain.gain.setTargetAtTime(0.8, ac.currentTime, 0.5);

  return {
    stop() {
      clearTimeout(strikeTimer);
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 1.0);
      setTimeout(() => ac.close(), 2000);
    },
  };
}

// ── Lo-fi Ambient ────────────────────────────────────────────────────────
function startLofi(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 4);
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Vinyl crackle — very quiet high noise
  const crackSrc = noiseSource(ac, buf);
  const crackFilt = ac.createBiquadFilter();
  crackFilt.type = "highpass";
  crackFilt.frequency.value = 4000;
  const crackGain = ac.createGain();
  crackGain.gain.value = 0.04;
  crackSrc.connect(crackFilt);
  crackFilt.connect(crackGain);
  crackGain.connect(masterGain);
  crackSrc.start();

  // Warm chord pad — stacked detuned oscillators
  const chordFreqs = [130.81, 164.81, 196.0, 246.94]; // Cm7
  chordFreqs.forEach((freq) => {
    [-3, 0, 3].forEach((detuneCents) => {
      const osc = ac.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      osc.detune.value = detuneCents;
      const g = ac.createGain();
      g.gain.value = 0.03;
      const lp = ac.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 800;
      osc.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      osc.start();
    });
  });

  masterGain.gain.setTargetAtTime(0.5, ac.currentTime, 1.2);

  return {
    stop() {
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.8);
      setTimeout(() => ac.close(), 1500);
    },
  };
}

// ── Crackling Fire ────────────────────────────────────────────────────────
function startFire(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 4, true); // brown noise base
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  // Low rumble base
  const src = noiseSource(ac, buf);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 300;
  const baseGain = ac.createGain();
  baseGain.gain.value = 0.4;
  src.connect(lp);
  lp.connect(baseGain);
  baseGain.connect(masterGain);
  src.start();

  // Random crackle pops
  let crackTimer: ReturnType<typeof setTimeout>;
  function scheduleCrackle() {
    crackTimer = setTimeout(() => {
      const popGain = ac.createGain();
      const popSrc = noiseSource(ac, buf);
      const popFilt = ac.createBiquadFilter();
      popFilt.type = "bandpass";
      popFilt.frequency.value = 800 + Math.random() * 2000;
      popFilt.Q.value = 0.5;
      popGain.gain.setValueAtTime(0.15 + Math.random() * 0.12, ac.currentTime);
      popGain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.05 + Math.random() * 0.08);
      popSrc.connect(popFilt);
      popFilt.connect(popGain);
      popGain.connect(masterGain);
      popSrc.start();
      setTimeout(() => { try { popSrc.stop(); } catch { /**/ } }, 200);
      scheduleCrackle();
    }, 80 + Math.random() * 350);
  }
  scheduleCrackle();
  masterGain.gain.setTargetAtTime(0.6, ac.currentTime, 1.0);

  return {
    stop() {
      clearTimeout(crackTimer);
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 0.6);
      setTimeout(() => ac.close(), 1200);
    },
  };
}

// ── Wind ──────────────────────────────────────────────────────────────────
function startWind(): SoundEngine {
  const ac = ctx();
  const buf = makeNoiseBuffer(ac, 6);
  const masterGain = ac.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ac.destination);

  const src = noiseSource(ac, buf);
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 500;
  bp.Q.value = 0.4;
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1200;
  src.connect(bp);
  bp.connect(lp);
  lp.connect(masterGain);
  src.start();

  // Slow gust LFO
  const lfo = ac.createOscillator();
  lfo.type = "sine";
  lfo.frequency.value = 0.08 + Math.random() * 0.06;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.15;
  lfo.connect(lfoGain);
  lfoGain.connect(masterGain.gain);
  lfo.start();

  masterGain.gain.setTargetAtTime(0.35, ac.currentTime, 1.5);

  return {
    stop() {
      masterGain.gain.setTargetAtTime(0, ac.currentTime, 1.0);
      lfo.stop(ac.currentTime + 1.5);
      setTimeout(() => ac.close(), 2000);
    },
  };
}

// ── Public API ────────────────────────────────────────────────────────────
const generators: Record<SoundType, () => SoundEngine> = {
  rain:   startRain,
  ocean:  startOcean,
  forest: startForest,
  piano:  startPiano,
  bowls:  startBowls,
  lofi:   startLofi,
  fire:   startFire,
  wind:   startWind,
};

export function startSound(type: SoundType): SoundEngine {
  return generators[type]();
}
