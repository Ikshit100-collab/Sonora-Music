// Procedural Web Audio → PCM WAV Blob Generator for Sonora
// Creates rich, original, legally-free stereo instrumental audio loops played directly
// through the real HTML5 Audio API (`HTMLAudioElement`) so playback, seek, volume, mute,
// shuffle, repeat, and queue always work offline with zero CORS or broken MP3 links.

const NOTE_FREQ: Record<string, number> = {
  C: 130.81, 'C#': 138.59, D: 146.83, 'D#': 155.56, E: 164.81, F: 174.61,
  'F#': 185.0, G: 196.0, 'G#': 207.65, A: 220.0, 'A#': 233.08, B: 246.94,
};

// Chord progressions in semitones relative to root note
const PROGRESSIONS: Record<string, number[][]> = {
  synthwave: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 5]],
  electronic: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
  indie: [[0, 4, 7, 11], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]],
  ambient: [[0, 7, 12, 14], [-3, 4, 7, 12], [-5, 2, 7, 11], [-7, 0, 5, 9]],
  house: [[0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14], [-2, 2, 5, 8]],
  jazz: [[0, 3, 7, 10, 14], [5, 9, 12, 15, 19], [-2, 2, 5, 9, 12], [7, 11, 14, 17, 21]],
  bass: [[0, 7], [0, 7], [-2, 5], [-4, 3]],
};

function midiToHz(baseHz: number, semis: number): number {
  return baseHz * Math.pow(2, semis / 12);
}

function seededRandom(seed: number): () => number {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

const blobUrlCache = new Map<string, string>();

export function parseSynthUri(uri: string): { preset: string; bpm: number; key: string; seed: number } {
  // Expected format: synth://<preset>/<bpm>/<key>/<seed>
  const clean = uri.replace(/^synth:\/\//, '');
  const [preset = 'synthwave', bpmStr = '112', key = 'Am', seedStr = '1'] = clean.split('/');
  const bpm = Math.max(60, Math.min(160, Number(bpmStr) || 112));
  const seed = Number(seedStr) || 1;
  return { preset, bpm, key, seed };
}

/**
 * Generates a musical stereo 16-bit PCM WAV Blob URL for a given `synth://` descriptor.
 * Caches generated URLs by descriptor so replaying tracks is instantaneous.
 */
export function getAudioSrcForTrack(audioUrl: string, loopSeconds = 28): string {
  if (!audioUrl || !audioUrl.startsWith('synth://')) {
    return audioUrl;
  }
  const cacheKey = `${audioUrl}:${loopSeconds}`;
  const cached = blobUrlCache.get(cacheKey);
  if (cached) return cached;

  const { preset, bpm, key, seed } = parseSynthUri(audioUrl);
  const rand = seededRandom(seed * 137);
  const rootName = key.replace(/m$/, '');
  const rootHz = NOTE_FREQ[rootName] || 220;
  const chords = PROGRESSIONS[preset] || PROGRESSIONS.synthwave;

  const sampleRate = 22050; // Crisp, fast, small memory footprint (~2.4 MB stereo per track)
  const numSamples = Math.floor(sampleRate * loopSeconds);
  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const chordLenSec = barSec;

  // Render stereo musical synthesis
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / chordLenSec) % chords.length;
    const barT = t % chordLenSec;
    const beatT = t % beatSec;
    const eighthT = t % (beatSec / 2);
    const sixteenthT = t % (beatSec / 4);
    const chord = chords[barIdx];

    // Global gentle envelope for smooth start/end
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, (loopSeconds - t) / 2.2);
    const envGlobal = fadeIn * fadeOut;

    let sampleL = 0;
    let sampleR = 0;

    // 1. Warm Stereo Pad Chords (every preset gets harmonic depth)
    const padAttack = Math.min(1, barT / 0.35);
    const padRelease = Math.min(1, (chordLenSec - barT) / 0.5);
    const padEnv = padAttack * padRelease;
    const padLevel = preset === 'ambient' ? 0.22 : preset === 'bass' ? 0.1 : 0.13;

    for (let c = 0; c < chord.length; c++) {
      const freq = midiToHz(rootHz * (preset === 'ambient' ? 1 : 1), chord[c]);
      const detune = (c % 2 === 0 ? -0.004 : 0.004) * freq;
      const wL = Math.sin(2 * Math.PI * (freq + detune) * t);
      const wR = Math.sin(2 * Math.PI * (freq - detune) * t + 0.6);
      const shimmer = 0.25 * Math.sin(2 * Math.PI * freq * 2 * t);
      sampleL += (wL + shimmer) * padEnv * (padLevel / chord.length);
      sampleR += (wR + shimmer) * padEnv * (padLevel / chord.length);
    }

    // 2. Deep Sub Bassline
    const bassFreq = midiToHz(rootHz * 0.5, chord[0]);
    const bassPump =
      preset === 'house' || preset === 'electronic'
        ? Math.min(1, beatT / 0.12) * 0.8 + 0.2
        : preset === 'bass'
          ? Math.exp(-eighthT * 6.5) * 0.9 + 0.25
          : 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.25 * t);
    const bassRaw =
      preset === 'bass' || preset === 'synthwave'
        ? Math.sin(2 * Math.PI * bassFreq * t) * 0.78 +
          Math.sin(2 * Math.PI * bassFreq * 2 * t) * 0.22
        : Math.sin(2 * Math.PI * bassFreq * t);
    const bassLevel = preset === 'ambient' ? 0.16 : preset === 'bass' ? 0.36 : 0.24;
    sampleL += bassRaw * bassPump * bassLevel;
    sampleR += bassRaw * bassPump * bassLevel;

    // 3. Arpeggiated / Melodic Lead Layer
    if (preset === 'synthwave' || preset === 'electronic' || preset === 'house') {
      const stepIdx = Math.floor(t / (beatSec / 2)) % chord.length;
      const arpOctave = (Math.floor(t / (beatSec * 2)) % 2) === 0 ? 2 : 4;
      const arpFreq = midiToHz(rootHz * arpOctave * 0.5, chord[stepIdx]);
      const arpEnv = Math.exp(-eighthT * (preset === 'synthwave' ? 9 : 11));
      const pan = Math.sin(t * 1.1) * 0.35;
      const wave =
        Math.sin(2 * Math.PI * arpFreq * t) * 0.65 +
        Math.sin(2 * Math.PI * arpFreq * 2 * t) * 0.2 +
        Math.sin(2 * Math.PI * arpFreq * 3 * t) * 0.08;
      sampleL += wave * arpEnv * (0.14 * (1 - pan));
      sampleR += wave * arpEnv * (0.14 * (1 + pan));
    } else if (preset === 'jazz' || preset === 'indie') {
      // Soft Rhodes-style bell melody on quarter/half beats
      const noteIdx = (Math.floor(t / (beatSec * 1.5)) + seed) % chord.length;
      const melT = t % (beatSec * 1.5);
      const melFreq = midiToHz(rootHz * 2, chord[noteIdx]);
      const melEnv = Math.exp(-melT * 3.8) * Math.min(1, melT / 0.015);
      const bell = Math.sin(2 * Math.PI * melFreq * t) + 0.25 * Math.sin(2 * Math.PI * melFreq * 2 * t) * Math.exp(-melT * 6);
      const pan = (noteIdx % 2 === 0 ? -0.25 : 0.25);
      sampleL += bell * melEnv * (0.14 * (1 - pan));
      sampleR += bell * melEnv * (0.14 * (1 + pan));
    } else if (preset === 'ambient') {
      // Slow crystalline piano shimmer notes
      const phaseT = t % (barSec * 0.5);
      const idx = (Math.floor(t / (barSec * 0.5)) + seed) % chord.length;
      const pFreq = midiToHz(rootHz * 2, chord[idx]);
      const pEnv = Math.exp(-phaseT * 1.4) * Math.min(1, phaseT / 0.08);
      const tone = Math.sin(2 * Math.PI * pFreq * t) * pEnv * 0.11;
      sampleL += tone * 0.9;
      sampleR += tone * 1.1;
    }

    // 4. Kick Drum & Crisp Hats (for rhythmic genres)
    if (preset === 'synthwave' || preset === 'electronic' || preset === 'house' || preset === 'bass') {
      const kickPeriod = preset === 'bass' ? beatSec * 1.5 : beatSec;
      const kT = t % kickPeriod;
      if (kT < 0.24) {
        const kickFreq = 52 + 125 * Math.exp(-kT * 26);
        const kickEnv = Math.exp(-kT * 14);
        const kick = Math.sin(2 * Math.PI * kickFreq * kT) * kickEnv * (preset === 'bass' ? 0.34 : 0.26);
        sampleL += kick;
        sampleR += kick;
      }
      // Subtle off-beat hi-hat noise burst
      const hatT = preset === 'bass' ? sixteenthT : ((t + beatSec * 0.5) % beatSec);
      if (hatT < 0.065) {
        const hatEnv = Math.exp(-hatT * (preset === 'bass' ? 60 : 48));
        const noise = (rand() * 2 - 1) * hatEnv * 0.045;
        sampleL += noise * 0.85;
        sampleR += noise * 1.15;
      }
    }

    // Gentle warm soft-clipping limiter
    left[i] = Math.tanh(sampleL * envGlobal * 1.15) * 0.85;
    right[i] = Math.tanh(sampleR * envGlobal * 1.15) * 0.85;
  }

  // Encode stereo 16-bit PCM WAV
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    offset += 2;
    view.setInt16(offset, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(cacheKey, url);
  return url;
}
