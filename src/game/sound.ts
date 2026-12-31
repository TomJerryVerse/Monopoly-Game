export type SoundEffect =
  | 'roll'
  | 'hop'
  | 'buy'
  | 'build'
  | 'cash'
  | 'jail'
  | 'bid'
  | 'tick'
  | 'gavel'
  | 'card'
  | 'turn'
  | 'trade'
  | 'click'
  | 'win'
  | 'error';

export interface SoundVariantOption {
  id: string;
  name: string;
}

export interface SoundEffectMeta {
  effect: SoundEffect;
  label: string;
  hint: string;
  options: SoundVariantOption[];
}

export type SoundSelectionMap = Record<SoundEffect, string>;

export interface SoundPack {
  id: string;
  name: string;
  description: string;
  selections: SoundSelectionMap;
}

export const SOUND_EFFECT_META: SoundEffectMeta[] = [
  {
    effect: 'roll',
    label: 'Dice Roll',
    hint: 'When rolling the dice',
    options: [
      { id: 'felt', name: 'Felt Clack' },
      { id: 'ceramic', name: 'Crisp Ceramic' },
      { id: 'shaker', name: 'Wood Shaker' },
      { id: 'marimba', name: 'Soft Marimba' },
      { id: 'arcade', name: 'Playful Pop' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'hop',
    label: 'Token Step',
    hint: 'Each tile your pawn hops',
    options: [
      { id: 'wood', name: 'Soft Wood' },
      { id: 'bubble', name: 'Bubble Pop' },
      { id: 'kalimba', name: 'Tiny Kalimba' },
      { id: 'glass', name: 'Glass Tick' },
      { id: 'thump', name: 'Felt Thump' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'buy',
    label: 'Buy Property',
    hint: 'When purchasing a place',
    options: [
      { id: 'triad', name: 'Warm Triad' },
      { id: 'coin', name: 'Coin Ding' },
      { id: 'harp', name: 'Bright Harp' },
      { id: 'cashpop', name: 'Cash Pop' },
      { id: 'bell', name: 'Joyful Bell' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'cash',
    label: 'Cash & Rent',
    hint: 'Receiving or paying money',
    options: [
      { id: 'clink', name: 'Double Clink' },
      { id: 'register', name: 'Register Ding' },
      { id: 'sparkle', name: 'Gold Sparkle' },
      { id: 'softchime', name: 'Soft Chime' },
      { id: 'drop', name: 'Coin Drop' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'build',
    label: 'Build House',
    hint: 'Upgrading house or hotel',
    options: [
      { id: 'knock', name: 'Wood + Chime' },
      { id: 'hammer', name: 'Double Tap' },
      { id: 'marimba', name: 'Hollow Marimba' },
      { id: 'fifth', name: 'Rising Fifth' },
      { id: 'ping', name: 'Soft Ping' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'card',
    label: 'Surprise / Treasure',
    hint: 'Drawing a chance card',
    options: [
      { id: 'flick', name: 'Card Flick' },
      { id: 'harp', name: 'Sparkle Harp' },
      { id: 'whoosh', name: 'Soft Whoosh' },
      { id: 'pluck', name: 'Warm Pluck' },
      { id: 'bell', name: 'Gentle Bell' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'turn',
    label: 'Your Turn',
    hint: 'Alert when it is your turn',
    options: [
      { id: 'kalimba', name: 'Kalimba Duo' },
      { id: 'glass', name: 'Glass Ping' },
      { id: 'doorbell', name: 'Warm Doorbell' },
      { id: 'whistle', name: 'Soft Rise' },
      { id: 'crystal', name: 'High Crystal' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'bid',
    label: 'Auction Bid',
    hint: 'Each bid during an auction',
    options: [
      { id: 'pop', name: 'Bubble Pop' },
      { id: 'wood', name: 'Wood Tap' },
      { id: 'blip', name: 'Crisp Blip' },
      { id: 'coin', name: 'Tiny Coin' },
      { id: 'pluck', name: 'Rising Pluck' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'tick',
    label: 'Auction Countdown',
    hint: 'Final 3 seconds of auction',
    options: [
      { id: 'clock', name: 'Clock Wood' },
      { id: 'pulse', name: 'Soft Pulse' },
      { id: 'glass', name: 'Glass Tick' },
      { id: 'muted', name: 'Muted Tap' },
      { id: 'beat', name: 'Warm Beat' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'gavel',
    label: 'Auction Sold',
    hint: 'When auction ends',
    options: [
      { id: 'gavel', name: 'Double Gavel' },
      { id: 'stamp', name: 'Crisp Stamp' },
      { id: 'gong', name: 'Warm Gong' },
      { id: 'bell', name: 'Deep Bell' },
      { id: 'pop', name: 'Short Pop' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'jail',
    label: 'Go to Prison',
    hint: 'Sent to jail tile',
    options: [
      { id: 'door', name: 'Door + Drop' },
      { id: 'trombone', name: 'Sad Notes' },
      { id: 'lock', name: 'Lock Click' },
      { id: 'bell', name: 'Low Bell' },
      { id: 'knock', name: 'Heavy Knock' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'trade',
    label: 'Trade Offer',
    hint: 'New trade proposal received',
    options: [
      { id: 'arp', name: 'Glassy Chord' },
      { id: 'chime', name: 'Warm Chime' },
      { id: 'duo', name: 'Two-Note Bell' },
      { id: 'harp', name: 'Soft Harp' },
      { id: 'bubble', name: 'Bubble Chord' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'click',
    label: 'Button / Tile Click',
    hint: 'Tapping a tile or control',
    options: [
      { id: 'pop', name: 'Soft Pop' },
      { id: 'tick', name: 'Crisp Tick' },
      { id: 'wood', name: 'Wood Micro' },
      { id: 'drop', name: 'Water Drop' },
      { id: 'snap', name: 'Gentle Snap' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'win',
    label: 'Victory Fanfare',
    hint: 'When a player wins the game',
    options: [
      { id: 'maj9', name: 'Sparkle Fanfare' },
      { id: 'warm', name: 'Warm Triumph' },
      { id: 'harp', name: 'Harp Cascade' },
      { id: 'bell', name: 'Bright Bells' },
      { id: 'cozy', name: 'Cozy Chord' },
      { id: 'off', name: 'Off' },
    ],
  },
  {
    effect: 'error',
    label: 'Invalid Action',
    hint: 'Blocked or declined action',
    options: [
      { id: 'bump', name: 'Soft Bump' },
      { id: 'low', name: 'Low Double' },
      { id: 'knock', name: 'Muted Knock' },
      { id: 'blip', name: 'Down Blip' },
      { id: 'thud', name: 'Quick Thud' },
      { id: 'off', name: 'Off' },
    ],
  },
];

export const DEFAULT_SELECTIONS: SoundSelectionMap = {
  roll: 'felt',
  hop: 'off',
  buy: 'triad',
  cash: 'clink',
  build: 'knock',
  card: 'flick',
  turn: 'kalimba',
  bid: 'pop',
  tick: 'off',
  gavel: 'gavel',
  jail: 'door',
  trade: 'arp',
  click: 'pop',
  win: 'maj9',
  error: 'bump',
};

export const SOUND_PACKS: SoundPack[] = [
  {
    id: 'tabletop',
    name: 'Classic Tabletop',
    description: 'Physical wood, dice & coins',
    selections: {
      roll: 'felt',
      hop: 'wood',
      buy: 'triad',
      cash: 'clink',
      build: 'knock',
      card: 'flick',
      turn: 'doorbell',
      bid: 'wood',
      tick: 'clock',
      gavel: 'gavel',
      jail: 'door',
      trade: 'chime',
      click: 'wood',
      win: 'warm',
      error: 'knock',
    },
  },
  {
    id: 'crystal',
    name: 'Bright Crystal',
    description: 'Clean glassy bells & harp',
    selections: {
      roll: 'ceramic',
      hop: 'glass',
      buy: 'harp',
      cash: 'sparkle',
      build: 'fifth',
      card: 'harp',
      turn: 'crystal',
      bid: 'coin',
      tick: 'glass',
      gavel: 'bell',
      jail: 'bell',
      trade: 'arp',
      click: 'drop',
      win: 'bell',
      error: 'blip',
    },
  },
  {
    id: 'soft',
    name: 'Calm & Soft',
    description: 'Warm, gentle & relaxed',
    selections: {
      roll: 'marimba',
      hop: 'thump',
      buy: 'bell',
      cash: 'softchime',
      build: 'ping',
      card: 'bell',
      turn: 'kalimba',
      bid: 'pluck',
      tick: 'pulse',
      gavel: 'gong',
      jail: 'bell',
      trade: 'harp',
      click: 'pop',
      win: 'cozy',
      error: 'bump',
    },
  },
  {
    id: 'wooden',
    name: 'Cozy Wooden',
    description: 'Organic marimba & wood taps',
    selections: {
      roll: 'shaker',
      hop: 'wood',
      buy: 'triad',
      cash: 'drop',
      build: 'marimba',
      card: 'pluck',
      turn: 'kalimba',
      bid: 'wood',
      tick: 'muted',
      gavel: 'stamp',
      jail: 'knock',
      trade: 'duo',
      click: 'wood',
      win: 'harp',
      error: 'knock',
    },
  },
  {
    id: 'arcade',
    name: 'Playful Pop',
    description: 'Bouncy modern game pops',
    selections: {
      roll: 'arcade',
      hop: 'bubble',
      buy: 'cashpop',
      cash: 'register',
      build: 'hammer',
      card: 'whoosh',
      turn: 'whistle',
      bid: 'pop',
      tick: 'beat',
      gavel: 'pop',
      jail: 'trombone',
      trade: 'bubble',
      click: 'snap',
      win: 'maj9',
      error: 'low',
    },
  },
  {
    id: 'minimal',
    name: 'Voice-Chat Quiet',
    description: 'Minimal cues, no hop/tick',
    selections: {
      roll: 'marimba',
      hop: 'off',
      buy: 'coin',
      cash: 'softchime',
      build: 'ping',
      card: 'off',
      turn: 'glass',
      bid: 'off',
      tick: 'off',
      gavel: 'stamp',
      jail: 'lock',
      trade: 'duo',
      click: 'off',
      win: 'cozy',
      error: 'thud',
    },
  },
];

const STORAGE_SELECTIONS_KEY = 'monopoly_sound_choices_v1';
const STORAGE_VOLUME_KEY = 'monopoly_sound_volume_v1';

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = false;
let masterVolume = 0.85;
let hopStepCounter = 0;
let selections: SoundSelectionMap = { ...DEFAULT_SELECTIONS };

function loadStoredPrefs() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_SELECTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundSelectionMap>;
      for (const meta of SOUND_EFFECT_META) {
        const picked = parsed[meta.effect];
        if (picked && meta.options.some((o) => o.id === picked)) {
          selections[meta.effect] = picked;
        }
      }
    }
    const rawVol = window.localStorage.getItem(STORAGE_VOLUME_KEY);
    if (rawVol !== null) {
      const num = Number(rawVol);
      if (Number.isFinite(num)) {
        masterVolume = Math.max(0, Math.min(1, num));
      }
    }
  } catch {
    // Ignore storage issues
  }
}

loadStoredPrefs();

function persistSelections() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_SELECTIONS_KEY, JSON.stringify(selections));
  } catch {
    // Ignore storage issues
  }
}

export function setSoundMuted(value: boolean) {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function getSoundVolume(): number {
  return masterVolume;
}

export function setSoundVolume(value: number) {
  masterVolume = Math.max(0, Math.min(1, value));
  if (masterBus && audioCtx) {
    masterBus.gain.setTargetAtTime(masterVolume * 0.92, audioCtx.currentTime, 0.02);
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, String(masterVolume));
    } catch {
      // Ignore storage issues
    }
  }
}

export function getSoundSelections(): SoundSelectionMap {
  return { ...selections };
}

export function setSoundChoice(effect: SoundEffect, variantId: string) {
  selections[effect] = variantId;
  persistSelections();
}

export function applySoundPack(packId: string): SoundSelectionMap {
  const pack = SOUND_PACKS.find((p) => p.id === packId);
  if (pack) {
    selections = { ...pack.selections };
    persistSelections();
  }
  return { ...selections };
}

export function resetSoundChoices(): SoundSelectionMap {
  selections = { ...DEFAULT_SELECTIONS };
  persistSelections();
  return { ...selections };
}

export function formatSoundChoicesSummary(): string {
  const lines = SOUND_EFFECT_META.map((meta) => {
    const id = selections[meta.effect];
    const opt = meta.options.find((o) => o.id === id);
    return `${meta.label}: ${opt ? opt.name : id}`;
  });
  return `My Monopoly Game Sound Choices (Volume ${Math.round(masterVolume * 100)}%):\n${lines.join('\n')}`;
}

function getEngine(ignoreMute = false): { ctx: AudioContext; out: AudioNode } | null {
  if ((!ignoreMute && muted) || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 5600;
    filter.Q.value = 0.65;

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.005;
    compressor.release.value = 0.14;

    masterBus = audioCtx.createGain();
    masterBus.gain.value = masterVolume * 0.92;

    masterBus.connect(filter);
    filter.connect(compressor);
    compressor.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return masterBus ? { ctx: audioCtx, out: masterBus } : null;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

interface ToneOpts {
  freq: number;
  endFreq?: number;
  dur: number;
  gain?: number;
  delay?: number;
  attack?: number;
  type?: OscillatorType;
  harmonic?: number;
  harmonicGain?: number;
  ignoreMute?: boolean;
}

function tone(opts: ToneOpts) {
  const engine = getEngine(opts.ignoreMute);
  if (!engine) return;
  const { ctx, out } = engine;
  const delay = opts.delay ?? 0;
  const now = ctx.currentTime + delay;
  const attack = opts.attack ?? 0.008;
  const peak = opts.gain ?? 0.09;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(35, opts.endFreq), now + opts.dur);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + opts.dur + 0.03);

  if (opts.harmonic && opts.harmonic > 1) {
    const hOsc = ctx.createOscillator();
    const hGain = ctx.createGain();
    hOsc.type = 'sine';
    hOsc.frequency.setValueAtTime(opts.freq * opts.harmonic, now);
    if (opts.endFreq !== undefined) {
      hOsc.frequency.exponentialRampToValueAtTime(
        Math.max(50, opts.endFreq * opts.harmonic),
        now + opts.dur * 0.7
      );
    }
    hGain.gain.setValueAtTime(0.0001, now);
    hGain.gain.linearRampToValueAtTime(peak * (opts.harmonicGain ?? 0.25), now + attack);
    hGain.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur * 0.65);
    hOsc.connect(hGain);
    hGain.connect(out);
    hOsc.start(now);
    hOsc.stop(now + opts.dur * 0.7 + 0.02);
  }
}

function woodKnock(freq: number, dur: number, gainVal: number, delay = 0, ignoreMute = false) {
  const engine = getEngine(ignoreMute);
  if (!engine) return;
  const { ctx, out } = engine;
  const now = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.42, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + dur * 0.65);
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.linearRampToValueAtTime(gainVal, now + 0.003);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(bodyGain);
  bodyGain.connect(out);
  osc.start(now);
  osc.stop(now + dur + 0.02);

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(Math.min(3600, freq * 3.1), now);
  bp.Q.value = 3.2;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(gainVal * 0.62, now + 0.0015);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.min(0.028, dur * 0.45));
  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(out);
  noise.start(now, Math.random() * 0.15, 0.035);
}

function coinClink(baseFreq: number, gainVal: number, delay = 0, ignoreMute = false) {
  tone({ freq: baseFreq, dur: 0.28, gain: gainVal, delay, attack: 0.002, ignoreMute });
  tone({
    freq: baseFreq * 2.02,
    dur: 0.17,
    gain: gainVal * 0.42,
    delay,
    attack: 0.002,
    ignoreMute,
  });
  tone({
    freq: baseFreq * 3.14,
    dur: 0.09,
    gain: gainVal * 0.18,
    delay,
    attack: 0.0015,
    ignoreMute,
  });
}

function paperFlick(delay = 0, gainVal = 0.048, ignoreMute = false) {
  const engine = getEngine(ignoreMute);
  if (!engine) return;
  const { ctx, out } = engine;
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1150, now);
  filter.frequency.exponentialRampToValueAtTime(2550, now + 0.065);
  filter.frequency.exponentialRampToValueAtTime(980, now + 0.13);
  filter.Q.value = 1.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainVal, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(now, Math.random() * 0.1, 0.15);
}

function playVariant(effect: SoundEffect, variant: string, ignoreMute = false) {
  if (variant === 'off') return;
  const m = ignoreMute;

  switch (effect) {
    case 'roll':
      if (variant === 'felt') {
        const hits: Array<[number, number]> = [
          [0, 0.72],
          [0.05, 0.92],
          [0.105, 0.8],
          [0.17, 0.86],
          [0.245, 0.68],
          [0.335, 0.56],
          [0.44, 0.42],
          [0.55, 0.28],
        ];
        hits.forEach(([t, s]) => {
          const j = 0.92 + Math.random() * 0.16;
          woodKnock(520 * j, 0.036, 0.09 * s, t, m);
          woodKnock(1080 * j, 0.022, 0.055 * s, t + 0.004, m);
        });
        woodKnock(310, 0.042, 0.05, 0.61, m);
      } else if (variant === 'ceramic') {
        [0, 0.042, 0.09, 0.15, 0.225, 0.315, 0.42].forEach((t, i) => {
          const s = Math.max(0.32, 1 - i * 0.11);
          const f = 1480 + (Math.random() - 0.5) * 320;
          tone({ freq: f, endFreq: f * 0.72, dur: 0.035, gain: 0.055 * s, delay: t, attack: 0.001, ignoreMute: m });
          woodKnock(980, 0.018, 0.04 * s, t, m);
        });
      } else if (variant === 'shaker') {
        for (let i = 0; i < 6; i++) {
          const t = i * 0.068;
          const f = 410 + (i % 2) * 140 + (Math.random() - 0.5) * 40;
          woodKnock(f, 0.032, 0.085 - i * 0.008, t, m);
        }
        woodKnock(280, 0.05, 0.07, 0.44, m);
        woodKnock(340, 0.04, 0.06, 0.495, m);
      } else if (variant === 'marimba') {
        [329.6, 392, 440, 523.2, 392, 293.6].forEach((f, i) => {
          tone({ freq: f, dur: 0.09, gain: 0.065, delay: i * 0.075, type: 'triangle', harmonic: 2, harmonicGain: 0.18, ignoreMute: m });
        });
      } else if (variant === 'arcade') {
        [0, 0.075, 0.15, 0.225, 0.31, 0.41].forEach((t, i) => {
          const f = 260 + i * 55;
          tone({ freq: f, endFreq: f * 1.45, dur: 0.058, gain: 0.065, delay: t, attack: 0.003, ignoreMute: m });
        });
        tone({ freq: 520, endFreq: 780, dur: 0.11, gain: 0.08, delay: 0.5, ignoreMute: m });
      }
      break;

    case 'hop':
      if (variant === 'wood') {
        woodKnock(hopStepCounter++ % 2 === 0 ? 310 : 360, 0.03, 0.055, 0, m);
      } else if (variant === 'bubble') {
        tone({ freq: 340, endFreq: 620, dur: 0.06, gain: 0.06, attack: 0.004, ignoreMute: m });
      } else if (variant === 'kalimba') {
        const notes = [523.25, 587.33, 659.25, 783.99];
        tone({ freq: notes[hopStepCounter++ % notes.length], dur: 0.1, gain: 0.052, harmonic: 2, harmonicGain: 0.25, ignoreMute: m });
      } else if (variant === 'glass') {
        tone({ freq: 1180 + (hopStepCounter++ % 2) * 140, dur: 0.045, gain: 0.038, attack: 0.002, ignoreMute: m });
      } else if (variant === 'thump') {
        tone({ freq: 185, endFreq: 95, dur: 0.055, gain: 0.075, attack: 0.003, ignoreMute: m });
      }
      break;

    case 'buy':
      if (variant === 'triad') {
        paperFlick(0, 0.03, m);
        tone({ freq: 523.25, dur: 0.2, gain: 0.085, delay: 0.01, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        tone({ freq: 659.25, dur: 0.22, gain: 0.088, delay: 0.075, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        tone({ freq: 783.99, dur: 0.34, gain: 0.092, delay: 0.145, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
        coinClink(1567.98, 0.035, 0.17, m);
      } else if (variant === 'coin') {
        coinClink(1174.66, 0.08, 0, m);
        coinClink(1567.98, 0.085, 0.09, m);
      } else if (variant === 'harp') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone({ freq: f, dur: 0.34, gain: 0.068, delay: i * 0.045, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        });
      } else if (variant === 'cashpop') {
        tone({ freq: 440, endFreq: 880, dur: 0.09, gain: 0.08, attack: 0.003, ignoreMute: m });
        coinClink(1760, 0.075, 0.08, m);
      } else if (variant === 'bell') {
        tone({ freq: 659.25, dur: 0.42, gain: 0.085, harmonic: 3, harmonicGain: 0.18, ignoreMute: m });
        tone({ freq: 987.77, dur: 0.48, gain: 0.085, delay: 0.09, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
      }
      break;

    case 'cash':
      if (variant === 'clink') {
        coinClink(1318.51, 0.075, 0, m);
        coinClink(1760, 0.08, 0.072, m);
      } else if (variant === 'register') {
        woodKnock(420, 0.035, 0.07, 0, m);
        tone({ freq: 1567.98, dur: 0.45, gain: 0.085, delay: 0.045, attack: 0.002, harmonic: 2.5, harmonicGain: 0.25, ignoreMute: m });
      } else if (variant === 'sparkle') {
        [1396.9, 1760, 2093, 2637].forEach((f, i) => {
          tone({ freq: f, dur: 0.22, gain: 0.048, delay: i * 0.042, attack: 0.002, ignoreMute: m });
        });
      } else if (variant === 'softchime') {
        tone({ freq: 698.46, dur: 0.24, gain: 0.072, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        tone({ freq: 1046.5, dur: 0.3, gain: 0.072, delay: 0.08, harmonic: 2, harmonicGain: 0.18, ignoreMute: m });
      } else if (variant === 'drop') {
        coinClink(1046.5, 0.068, 0, m);
        coinClink(1174.66, 0.06, 0.06, m);
        coinClink(1318.51, 0.055, 0.12, m);
      }
      break;

    case 'build':
      if (variant === 'knock') {
        woodKnock(260, 0.055, 0.1, 0, m);
        woodKnock(390, 0.042, 0.075, 0.055, m);
        tone({ freq: 587.33, dur: 0.16, gain: 0.075, delay: 0.095, harmonic: 2, harmonicGain: 0.18, ignoreMute: m });
        tone({ freq: 880, dur: 0.24, gain: 0.08, delay: 0.155, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
      } else if (variant === 'hammer') {
        woodKnock(220, 0.065, 0.13, 0, m);
        woodKnock(275, 0.065, 0.13, 0.11, m);
        woodKnock(360, 0.055, 0.11, 0.22, m);
      } else if (variant === 'marimba') {
        [392, 523.25, 659.25].forEach((f, i) => {
          tone({ freq: f, dur: 0.16, gain: 0.085, delay: i * 0.065, type: 'triangle', harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        });
      } else if (variant === 'fifth') {
        tone({ freq: 523.25, dur: 0.18, gain: 0.08, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        tone({ freq: 783.99, dur: 0.28, gain: 0.085, delay: 0.08, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
      } else if (variant === 'ping') {
        tone({ freq: 659.25, dur: 0.22, gain: 0.07, attack: 0.004, ignoreMute: m });
      }
      break;

    case 'card':
      if (variant === 'flick') {
        paperFlick(0, 0.06, m);
        tone({ freq: 493.88, dur: 0.15, gain: 0.068, delay: 0.05, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        tone({ freq: 739.99, dur: 0.25, gain: 0.072, delay: 0.125, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
      } else if (variant === 'harp') {
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          tone({ freq: f, dur: 0.28, gain: 0.065, delay: i * 0.052, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        });
      } else if (variant === 'whoosh') {
        paperFlick(0, 0.078, m);
        tone({ freq: 380, endFreq: 760, dur: 0.15, gain: 0.065, delay: 0.04, ignoreMute: m });
      } else if (variant === 'pluck') {
        tone({ freq: 440, dur: 0.14, gain: 0.08, type: 'triangle', ignoreMute: m });
        tone({ freq: 659.25, dur: 0.22, gain: 0.08, delay: 0.08, type: 'triangle', ignoreMute: m });
      } else if (variant === 'bell') {
        tone({ freq: 783.99, dur: 0.34, gain: 0.075, harmonic: 2, harmonicGain: 0.26, ignoreMute: m });
      }
      break;

    case 'turn':
      if (variant === 'kalimba') {
        tone({ freq: 587.33, dur: 0.2, gain: 0.082, harmonic: 2, harmonicGain: 0.26, ignoreMute: m });
        tone({ freq: 880, dur: 0.32, gain: 0.088, delay: 0.095, harmonic: 2, harmonicGain: 0.28, ignoreMute: m });
      } else if (variant === 'glass') {
        tone({ freq: 1046.5, dur: 0.34, gain: 0.068, attack: 0.003, harmonic: 2, harmonicGain: 0.18, ignoreMute: m });
      } else if (variant === 'doorbell') {
        tone({ freq: 659.25, dur: 0.36, gain: 0.085, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        tone({ freq: 523.25, dur: 0.45, gain: 0.085, delay: 0.2, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
      } else if (variant === 'whistle') {
        tone({ freq: 440, endFreq: 740, dur: 0.18, gain: 0.072, attack: 0.015, ignoreMute: m });
        tone({ freq: 740, endFreq: 880, dur: 0.18, gain: 0.068, delay: 0.14, attack: 0.01, ignoreMute: m });
      } else if (variant === 'crystal') {
        tone({ freq: 1318.51, dur: 0.25, gain: 0.06, attack: 0.002, ignoreMute: m });
        tone({ freq: 1760, dur: 0.38, gain: 0.062, delay: 0.09, attack: 0.002, ignoreMute: m });
      }
      break;

    case 'bid':
      if (variant === 'pop') {
        tone({ freq: 390, endFreq: 690, dur: 0.085, gain: 0.08, attack: 0.004, harmonic: 2, harmonicGain: 0.16, ignoreMute: m });
      } else if (variant === 'wood') {
        woodKnock(480, 0.04, 0.09, 0, m);
      } else if (variant === 'blip') {
        tone({ freq: 740, endFreq: 980, dur: 0.065, gain: 0.068, attack: 0.002, ignoreMute: m });
      } else if (variant === 'coin') {
        coinClink(1567.98, 0.062, 0, m);
      } else if (variant === 'pluck') {
        tone({ freq: 523.25, endFreq: 587.33, dur: 0.11, gain: 0.078, type: 'triangle', ignoreMute: m });
      }
      break;

    case 'tick':
      if (variant === 'clock') {
        woodKnock(940, 0.022, 0.058, 0, m);
      } else if (variant === 'pulse') {
        tone({ freq: 440, dur: 0.06, gain: 0.048, attack: 0.004, ignoreMute: m });
      } else if (variant === 'glass') {
        tone({ freq: 1650, dur: 0.032, gain: 0.04, attack: 0.001, ignoreMute: m });
      } else if (variant === 'muted') {
        woodKnock(360, 0.024, 0.048, 0, m);
      } else if (variant === 'beat') {
        tone({ freq: 150, endFreq: 85, dur: 0.075, gain: 0.09, attack: 0.004, ignoreMute: m });
      }
      break;

    case 'gavel':
      if (variant === 'gavel') {
        woodKnock(188, 0.09, 0.15, 0, m);
        woodKnock(162, 0.13, 0.16, 0.115, m);
        tone({ freq: 112, endFreq: 72, dur: 0.11, gain: 0.085, delay: 0.115, ignoreMute: m });
      } else if (variant === 'stamp') {
        woodKnock(240, 0.07, 0.16, 0, m);
        tone({ freq: 140, endFreq: 68, dur: 0.09, gain: 0.09, ignoreMute: m });
      } else if (variant === 'gong') {
        tone({ freq: 196, dur: 0.65, gain: 0.095, harmonic: 2.04, harmonicGain: 0.3, ignoreMute: m });
        tone({ freq: 293.66, dur: 0.5, gain: 0.048, delay: 0.01, ignoreMute: m });
      } else if (variant === 'bell') {
        tone({ freq: 392, dur: 0.52, gain: 0.09, harmonic: 2, harmonicGain: 0.32, ignoreMute: m });
      } else if (variant === 'pop') {
        tone({ freq: 320, endFreq: 640, dur: 0.08, gain: 0.085, attack: 0.003, ignoreMute: m });
        tone({ freq: 640, endFreq: 480, dur: 0.1, gain: 0.075, delay: 0.08, ignoreMute: m });
      }
      break;

    case 'jail':
      if (variant === 'door') {
        woodKnock(135, 0.12, 0.15, 0, m);
        tone({ freq: 392, endFreq: 370, dur: 0.16, gain: 0.074, delay: 0.05, type: 'triangle', ignoreMute: m });
        tone({ freq: 311.13, endFreq: 293.66, dur: 0.18, gain: 0.074, delay: 0.17, type: 'triangle', ignoreMute: m });
        tone({ freq: 220, endFreq: 165, dur: 0.34, gain: 0.088, delay: 0.3, ignoreMute: m });
      } else if (variant === 'trombone') {
        tone({ freq: 349.23, dur: 0.22, gain: 0.085, type: 'triangle', ignoreMute: m });
        tone({ freq: 329.63, dur: 0.22, gain: 0.085, delay: 0.2, type: 'triangle', ignoreMute: m });
        tone({ freq: 311.13, dur: 0.22, gain: 0.085, delay: 0.4, type: 'triangle', ignoreMute: m });
        tone({ freq: 293.66, endFreq: 255, dur: 0.45, gain: 0.09, delay: 0.6, type: 'triangle', ignoreMute: m });
      } else if (variant === 'lock') {
        woodKnock(620, 0.03, 0.11, 0, m);
        woodKnock(420, 0.045, 0.13, 0.085, m);
      } else if (variant === 'bell') {
        tone({ freq: 293.66, dur: 0.38, gain: 0.088, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        tone({ freq: 220, dur: 0.5, gain: 0.088, delay: 0.18, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
      } else if (variant === 'knock') {
        woodKnock(150, 0.11, 0.16, 0, m);
        woodKnock(128, 0.14, 0.16, 0.16, m);
      }
      break;

    case 'trade':
      if (variant === 'arp') {
        tone({ freq: 523.25, dur: 0.19, gain: 0.068, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        tone({ freq: 659.25, dur: 0.21, gain: 0.072, delay: 0.075, harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        tone({ freq: 987.77, dur: 0.3, gain: 0.076, delay: 0.15, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
      } else if (variant === 'chime') {
        tone({ freq: 587.33, dur: 0.28, gain: 0.08, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
        tone({ freq: 880, dur: 0.38, gain: 0.082, delay: 0.11, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
      } else if (variant === 'duo') {
        tone({ freq: 659.25, dur: 0.2, gain: 0.075, ignoreMute: m });
        tone({ freq: 783.99, dur: 0.28, gain: 0.078, delay: 0.1, ignoreMute: m });
      } else if (variant === 'harp') {
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          tone({ freq: f, dur: 0.3, gain: 0.062, delay: i * 0.055, harmonic: 2, harmonicGain: 0.18, ignoreMute: m });
        });
      } else if (variant === 'bubble') {
        tone({ freq: 380, endFreq: 560, dur: 0.09, gain: 0.07, ignoreMute: m });
        tone({ freq: 560, endFreq: 840, dur: 0.11, gain: 0.075, delay: 0.085, ignoreMute: m });
      }
      break;

    case 'click':
      if (variant === 'pop') {
        tone({ freq: 640, endFreq: 420, dur: 0.036, gain: 0.052, attack: 0.002, ignoreMute: m });
      } else if (variant === 'tick') {
        tone({ freq: 1200, endFreq: 800, dur: 0.022, gain: 0.044, attack: 0.001, ignoreMute: m });
      } else if (variant === 'wood') {
        woodKnock(560, 0.022, 0.062, 0, m);
      } else if (variant === 'drop') {
        tone({ freq: 520, endFreq: 920, dur: 0.052, gain: 0.055, attack: 0.003, ignoreMute: m });
      } else if (variant === 'snap') {
        woodKnock(1050, 0.018, 0.055, 0, m);
      }
      break;

    case 'win':
      if (variant === 'maj9') {
        tone({ freq: 523.25, dur: 0.22, gain: 0.088, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
        tone({ freq: 659.25, dur: 0.22, gain: 0.09, delay: 0.1, harmonic: 2, harmonicGain: 0.24, ignoreMute: m });
        tone({ freq: 783.99, dur: 0.26, gain: 0.094, delay: 0.2, harmonic: 2, harmonicGain: 0.26, ignoreMute: m });
        tone({ freq: 1046.5, dur: 0.5, gain: 0.1, delay: 0.31, harmonic: 2, harmonicGain: 0.28, ignoreMute: m });
        tone({ freq: 1174.66, dur: 0.44, gain: 0.055, delay: 0.36, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        coinClink(1567.98, 0.04, 0.36, m);
        coinClink(2093, 0.04, 0.44, m);
      } else if (variant === 'warm') {
        [392, 523.25, 659.25, 783.99].forEach((f, i) => {
          tone({ freq: f, dur: 0.45, gain: 0.082, delay: i * 0.095, type: 'triangle', harmonic: 2, harmonicGain: 0.22, ignoreMute: m });
        });
      } else if (variant === 'harp') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          tone({ freq: f, dur: 0.48, gain: 0.072, delay: i * 0.055, harmonic: 2, harmonicGain: 0.2, ignoreMute: m });
        });
      } else if (variant === 'bell') {
        [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
          tone({ freq: f, dur: 0.55, gain: 0.078, delay: i * 0.11, harmonic: 3, harmonicGain: 0.18, ignoreMute: m });
        });
      } else if (variant === 'cozy') {
        [261.63, 329.63, 392, 493.88, 587.33].forEach((f) => {
          tone({ freq: f, dur: 0.85, gain: 0.048, attack: 0.035, ignoreMute: m });
        });
      }
      break;

    case 'error':
      if (variant === 'bump') {
        tone({ freq: 240, endFreq: 190, dur: 0.085, gain: 0.075, attack: 0.004, type: 'triangle', ignoreMute: m });
        tone({ freq: 195, endFreq: 145, dur: 0.13, gain: 0.078, delay: 0.09, attack: 0.004, type: 'triangle', ignoreMute: m });
      } else if (variant === 'low') {
        tone({ freq: 185, endFreq: 155, dur: 0.12, gain: 0.09, type: 'triangle', ignoreMute: m });
        tone({ freq: 155, endFreq: 120, dur: 0.18, gain: 0.09, delay: 0.11, type: 'triangle', ignoreMute: m });
      } else if (variant === 'knock') {
        woodKnock(180, 0.06, 0.12, 0, m);
        woodKnock(150, 0.065, 0.12, 0.09, m);
      } else if (variant === 'blip') {
        tone({ freq: 440, endFreq: 220, dur: 0.14, gain: 0.072, ignoreMute: m });
      } else if (variant === 'thud') {
        tone({ freq: 165, endFreq: 78, dur: 0.1, gain: 0.1, ignoreMute: m });
      }
      break;
  }
}

export function playSound(effect: SoundEffect) {
  if (muted) return;
  const variant = selections[effect] ?? DEFAULT_SELECTIONS[effect];
  playVariant(effect, variant, false);
}

/** Always plays the requested variant immediately for previewing inside the Sound Studio */
export function previewSound(effect: SoundEffect, variantId: string) {
  playVariant(effect, variantId, true);
}
