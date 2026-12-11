// Unified Human-Like Voice Engine
// Primary: Gemini 3.8 Flash Lite TTS (/api/tts) with separate Girl (Kore) & Boy (Puck) voices
// Seamless fallback: Crystal-clear natural-pitch Web Speech voices (never robotic high-pitch)
// + Reliable Web Speech Recognition (Talk-to-Play) + Musical Pad Synth

import { CharacterStyle } from '../types/lumo';

type KidVoiceMood = 'friendly' | 'excited' | 'gentle';
type KidVoicePhase = 'idle' | 'loading' | 'speaking';

type VoiceStateListener = (
  speaking: boolean,
  lastLine: string,
  phase: KidVoicePhase,
  errorMessage: string
) => void;

const MAX_CLIENT_AUDIO_CACHE = 80;
const NEURAL_RETRY_COOLDOWN_MS = 45_000;
const COOLDOWN_STORAGE_KEY = 'gnosis_tts_cooldown_until_v1';

function readStoredCooldownUntil(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function setNeuralCooldownSeconds(seconds: number): void {
  const clampedSec = Math.min(900, Math.max(20, Math.round(seconds)));
  neuralUnavailableUntil = Date.now() + clampedSec * 1000;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(neuralUnavailableUntil));
    } catch {
      // Ignore storage errors
    }
  }
}

const listeners = new Set<VoiceStateListener>();
const audioUrlCache = new Map<string, string>();

let activeVoiceStyle: CharacterStyle = 'girl';
let currentlySpeaking = false;
let currentPhase: KidVoicePhase = 'idle';
let lastSpokenLine = '';
let lastVoiceError = '';

let speechSequenceId = 0;
let activeAbortController: AbortController | null = null;
let sharedAudioElement: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeechTimer: number | null = null;
let speechWatchdogTimer: number | null = null;
let neuralUnavailableUntil = readStoredCooldownUntil();

let cachedGirlVoice: SpeechSynthesisVoice | null = null;
let cachedBoyVoice: SpeechSynthesisVoice | null = null;

function notifyVoiceState(
  speaking: boolean,
  line: string,
  phase: KidVoicePhase,
  errorMessage = ''
) {
  currentlySpeaking = speaking;
  currentPhase = phase;
  lastVoiceError = errorMessage;
  if (line) {
    lastSpokenLine = line;
  }
  listeners.forEach((fn) => fn(currentlySpeaking, lastSpokenLine, currentPhase, lastVoiceError));
}

export function setActiveBuddyVoiceStyle(style: CharacterStyle): void {
  activeVoiceStyle = style === 'boy' ? 'boy' : 'girl';
}

export function subscribeKidVoice(listener: VoiceStateListener): () => void {
  listeners.add(listener);
  listener(currentlySpeaking, lastSpokenLine, currentPhase, lastVoiceError);
  return () => {
    listeners.delete(listener);
  };
}

// ============================================================================
// Audio Autoplay Unlock (Ensures <audio> & AudioContext work inside iframes)
// ============================================================================

let audioUnlocked = false;
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function ensureSharedAudioElement(): HTMLAudioElement {
  if (!sharedAudioElement) {
    sharedAudioElement = new Audio();
    sharedAudioElement.preload = 'auto';
  }
  return sharedAudioElement;
}

function unlockKidAudioPlayback(): void {
  if (typeof window === 'undefined' || audioUnlocked) return;
  audioUnlocked = true;
  try {
    const audio = ensureSharedAudioElement();
    audio.src = SILENT_WAV_DATA_URI;
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }).catch(() => {
        audio.muted = false;
        audioUnlocked = false;
      });
    } else {
      audio.muted = false;
    }
  } catch {
    audioUnlocked = false;
  }
}

if (typeof window !== 'undefined') {
  const unlockOnce = () => {
    unlockKidAudioPlayback();
    if (toneCtx && toneCtx.state === 'suspended') {
      toneCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });
}

// ============================================================================
// Natural Human Browser Voice Picker (Warm, Clear, Zero Robotic Pitch Shift)
// ============================================================================

const AVOID_VOICE_MATCHER =
  /fred|ralph|albert|bruce|bahh|bells|boing|bubbles|zarvox|trinoids|whisper|cellos|bad news|good news|organ|reed|rocko|grandpa|junior|espeak|robot|novelty|jester|superstar|wobble/i;

const GIRL_PREFERRED_MATCHERS = [
  /microsoft\s+(aria|jenny|ava|ana|emma|sonia|libby).*natural/i,
  /google\s+us\s+english/i,
  /google\s+uk\s+english\s+female/i,
  /samantha|ava|allison|zoe|nicky|karen|tessa|victoria|moira/i,
  /aria|jenny|ana|salli|kendra|kimberly|ivy/i,
  /zira|hazel|susan|heera/i,
  /female|woman|girl/i,
];

const BOY_PREFERRED_MATCHERS = [
  /microsoft\s+(andrew|guy|brian|christopher|ryan|eric|steffan).*natural/i,
  /google\s+uk\s+english\s+male/i,
  /alex|daniel|aaron|evan|nathan|tom|oliver|arthur|jamie/i,
  /andrew|guy|brian|christopher|justin|joey|matthew/i,
  /david|mark|george|james/i,
  /male|man|boy/i,
];

function pickNaturalHumanVoice(style: CharacterStyle): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return style === 'boy' ? cachedBoyVoice : cachedGirlVoice;
  }

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = englishVoices.length > 0 ? englishVoices : voices;
  const cleanPool = pool.filter((v) => !AVOID_VOICE_MATCHER.test(v.name));
  const candidates = cleanPool.length > 0 ? cleanPool : pool;

  const matchers = style === 'boy' ? BOY_PREFERRED_MATCHERS : GIRL_PREFERRED_MATCHERS;
  for (const matcher of matchers) {
    const found = candidates.find((v) => matcher.test(v.name));
    if (found) {
      if (style === 'boy') cachedBoyVoice = found;
      else cachedGirlVoice = found;
      return found;
    }
  }

  // Fallback to a clean natural English voice (prefer local/default en-US)
  const fallback =
    candidates.find((v) => v.lang.toLowerCase() === 'en-us') ||
    candidates.find((v) => v.default) ||
    candidates[0] ||
    null;
  if (style === 'boy') cachedBoyVoice = fallback;
  else cachedGirlVoice = fallback;
  return fallback;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedGirlVoice = null;
    cachedBoyVoice = null;
    pickNaturalHumanVoice('girl');
    pickNaturalHumanVoice('boy');
  };
  // Prime voice list early
  pickNaturalHumanVoice('girl');
  pickNaturalHumanVoice('boy');
}

function clearTimers(): void {
  if (pendingSpeechTimer !== null) {
    window.clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  if (speechWatchdogTimer !== null) {
    window.clearTimeout(speechWatchdogTimer);
    speechWatchdogTimer = null;
  }
}

function speakWithNaturalBrowserVoice(
  cleanText: string,
  voiceStyle: CharacterStyle,
  mood: KidVoiceMood,
  reqId: number
): void {
  if (reqId !== speechSequenceId) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notifyVoiceState(
      false,
      cleanText,
      'idle',
      'Voice playback is not supported in this browser.'
    );
    return;
  }

  const synth = window.speechSynthesis;
  const wasBusy = synth.speaking || synth.pending;

  try {
    synth.cancel();
  } catch {
    // Ignore cancel errors
  }

  const launchUtterance = () => {
    if (reqId !== speechSequenceId) return;
    try {
      synth.resume();
    } catch {
      // Ignore resume errors
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const chosenVoice = pickNaturalHumanVoice(voiceStyle);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang || 'en-US';
    } else {
      utterance.lang = 'en-US';
    }

    // Keep pitch strictly in the natural human range (0.96 - 1.06) so it NEVER sounds robotic
    if (voiceStyle === 'boy') {
      utterance.pitch = mood === 'excited' ? 1.02 : mood === 'gentle' ? 0.96 : 0.99;
    } else {
      utterance.pitch = mood === 'excited' ? 1.06 : mood === 'gentle' ? 1.0 : 1.03;
    }
    utterance.rate = mood === 'excited' ? 1.03 : mood === 'gentle' ? 0.95 : 0.99;
    utterance.volume = 1;

    // Pin utterance in module scope so Chromium GC never drops callbacks mid-sentence
    activeUtterance = utterance;

    const estimatedMaxMs = Math.min(18_000, Math.max(4_500, cleanText.length * 105));
    speechWatchdogTimer = window.setTimeout(() => {
      if (reqId !== speechSequenceId) return;
      activeUtterance = null;
      speechWatchdogTimer = null;
      notifyVoiceState(false, cleanText, 'idle', '');
    }, estimatedMaxMs);

    utterance.onstart = () => {
      if (reqId !== speechSequenceId) return;
      notifyVoiceState(true, cleanText, 'speaking', '');
    };

    utterance.onend = () => {
      if (reqId !== speechSequenceId) return;
      clearTimers();
      activeUtterance = null;
      notifyVoiceState(false, cleanText, 'idle', '');
    };

    utterance.onerror = (ev) => {
      if (reqId !== speechSequenceId) return;
      clearTimers();
      activeUtterance = null;
      const errCode = (ev as SpeechSynthesisErrorEvent)?.error;
      if (errCode === 'canceled' || errCode === 'interrupted') {
        notifyVoiceState(false, cleanText, 'idle', '');
        return;
      }
      notifyVoiceState(
        false,
        cleanText,
        'idle',
        'Tap your buddy or Hear Kid again to hear the voice.'
      );
    };

    synth.speak(utterance);
  };

  // Chrome can silently drop speak() if called in the exact same tick as cancel()
  if (wasBusy) {
    pendingSpeechTimer = window.setTimeout(() => {
      pendingSpeechTimer = null;
      launchUtterance();
    }, 40);
  } else {
    launchUtterance();
  }
}

// ============================================================================
// Client Bounded Audio Cache & Unified Speech Playback
// ============================================================================

function getCachedAudioUrl(cacheKey: string): string | undefined {
  const existing = audioUrlCache.get(cacheKey);
  if (!existing) return undefined;
  audioUrlCache.delete(cacheKey);
  audioUrlCache.set(cacheKey, existing);
  return existing;
}

function putCachedAudioUrl(cacheKey: string, objectUrl: string): void {
  if (audioUrlCache.has(cacheKey)) {
    const prev = audioUrlCache.get(cacheKey);
    audioUrlCache.delete(cacheKey);
    if (prev && prev !== objectUrl && prev !== activeAudioUrl) {
      URL.revokeObjectURL(prev);
    }
  }
  audioUrlCache.set(cacheKey, objectUrl);

  while (audioUrlCache.size > MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = audioUrlCache.keys().next().value;
    if (oldestKey === undefined) break;
    const oldestUrl = audioUrlCache.get(oldestKey);
    audioUrlCache.delete(oldestKey);
    if (oldestUrl && oldestUrl !== activeAudioUrl) {
      URL.revokeObjectURL(oldestUrl);
    }
  }
}

function stopCurrentPlaybackOnly(): void {
  clearTimers();
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
  if (sharedAudioElement) {
    try {
      sharedAudioElement.onplay = null;
      sharedAudioElement.onended = null;
      sharedAudioElement.onerror = null;
      sharedAudioElement.pause();
      sharedAudioElement.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
  }
  activeAudioUrl = null;
  if (activeUtterance) {
    activeUtterance.onstart = null;
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

export function stopKidVoice(): void {
  speechSequenceId += 1;
  stopCurrentPlaybackOnly();
  notifyVoiceState(false, lastSpokenLine, 'idle', '');
}

interface KidSpeakOptions {
  enabled?: boolean;
  voiceStyle?: CharacterStyle;
  mood?: KidVoiceMood;
  /** Optional legacy hint mapped to mood when callers omit explicit mood */
  pitch?: number;
  /** Retained for backwards compatibility with existing game callers */
  rate?: number;
  interrupt?: boolean;
}

function resolveMood(options: KidSpeakOptions): KidVoiceMood {
  if (options.mood) return options.mood;
  if (typeof options.pitch === 'number') {
    if (options.pitch >= 1.6) return 'excited';
    if (options.pitch <= 1.52) return 'gentle';
  }
  return 'friendly';
}

function playObjectUrl(
  objectUrl: string,
  cleanText: string,
  voiceStyle: CharacterStyle,
  mood: KidVoiceMood,
  reqId: number
): void {
  if (reqId !== speechSequenceId) return;

  const audio = ensureSharedAudioElement();
  audio.muted = false;
  audio.src = objectUrl;
  activeAudioUrl = objectUrl;

  audio.onplay = () => {
    if (reqId !== speechSequenceId) return;
    notifyVoiceState(true, cleanText, 'speaking', '');
  };

  audio.onended = () => {
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    if (reqId !== speechSequenceId) return;
    activeAudioUrl = null;
    notifyVoiceState(false, cleanText, 'idle', '');
  };

  audio.onerror = () => {
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    if (reqId !== speechSequenceId) return;
    activeAudioUrl = null;
    speakWithNaturalBrowserVoice(cleanText, voiceStyle, mood, reqId);
  };

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch((err: unknown) => {
      if (reqId !== speechSequenceId) return;
      activeAudioUrl = null;
      const errName = (err as { name?: string })?.name;
      if (errName === 'AbortError') return;
      if (errName === 'NotAllowedError') {
        notifyVoiceState(
          false,
          cleanText,
          'idle',
          'Tap your buddy or Hear Kid to start voice playback!'
        );
        return;
      }
      speakWithNaturalBrowserVoice(cleanText, voiceStyle, mood, reqId);
    });
  }
}

export function speakAsKid(text: string, options: KidSpeakOptions = {}): void {
  const { enabled = true, interrupt = true } = options;
  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (!cleanText) return;

  lastSpokenLine = cleanText;

  if (!enabled || typeof window === 'undefined') {
    if (interrupt) {
      speechSequenceId += 1;
      stopCurrentPlaybackOnly();
    }
    notifyVoiceState(false, cleanText, 'idle', '');
    return;
  }

  unlockKidAudioPlayback();

  if (interrupt) {
    speechSequenceId += 1;
    stopCurrentPlaybackOnly();
  }

  const reqId = speechSequenceId;
  const voiceStyle: CharacterStyle = options.voiceStyle ?? activeVoiceStyle;
  const mood = resolveMood(options);
  const cacheKey = `${voiceStyle}|${mood}|${cleanText}`;

  // 1. Instant playback when Gemini WAV is already cached in browser memory
  const cachedUrl = getCachedAudioUrl(cacheKey);
  if (cachedUrl) {
    playObjectUrl(cachedUrl, cleanText, voiceStyle, mood, reqId);
    return;
  }

  // 2. If server recently reported no Gemini key configured, speak instantly with clear natural browser voice
  if (Date.now() < neuralUnavailableUntil) {
    speakWithNaturalBrowserVoice(cleanText, voiceStyle, mood, reqId);
    return;
  }

  // 3. Request studio-grade Gemini neural audio from /api/tts
  const controller = new AbortController();
  activeAbortController = controller;
  notifyVoiceState(false, cleanText, 'loading', '');

  let timedOut = false;
  const fetchTimeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 9_000);

  void (async () => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: cleanText,
          voiceStyle,
          mood,
        }),
        signal: controller.signal,
      });

      window.clearTimeout(fetchTimeoutId);
      if (reqId !== speechSequenceId) return;

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      if (!response.ok || contentType.includes('application/json')) {
        let retryAfterSeconds = Math.round(NEURAL_RETRY_COOLDOWN_MS / 1000);
        try {
          const payload = (await response.json()) as {
            retryAfterSeconds?: number;
          };
          if (
            typeof payload?.retryAfterSeconds === 'number' &&
            Number.isFinite(payload.retryAfterSeconds) &&
            payload.retryAfterSeconds > 0
          ) {
            retryAfterSeconds = payload.retryAfterSeconds;
          }
        } catch {
          // Ignore non-JSON bodies
        }
        activeAbortController = null;
        setNeuralCooldownSeconds(retryAfterSeconds);
        speakWithNaturalBrowserVoice(cleanText, voiceStyle, mood, reqId);
        return;
      }

      const audioBlob = await response.blob();
      if (reqId !== speechSequenceId) return;

      activeAbortController = null;
      const wavBlob =
        audioBlob.type && audioBlob.type.startsWith('audio/')
          ? audioBlob
          : new Blob([audioBlob], { type: 'audio/wav' });
      const objectUrl = URL.createObjectURL(wavBlob);
      putCachedAudioUrl(cacheKey, objectUrl);

      playObjectUrl(objectUrl, cleanText, voiceStyle, mood, reqId);
    } catch (err: unknown) {
      window.clearTimeout(fetchTimeoutId);
      if (reqId !== speechSequenceId) return;
      activeAbortController = null;
      if ((err as { name?: string })?.name === 'AbortError' && !timedOut) return;
      // Network/timeout fallback so kids' audio still works seamlessly
      speakWithNaturalBrowserVoice(cleanText, voiceStyle, mood, reqId);
    }
  })();
}

const KID_CHEERS = [
  'Yay! You nailed it, super genius!',
  'Woohoo! High five, awesome job!',
  'Boom! Spot on! You are unstoppable!',
  'Yes! That was super smart!',
  'Awesome job! Keep going, champ!',
  'Way to go! Your brain is shining bright!',
];

const KID_TRY_AGAINS = [
  'Ooh, super close! Give it another try!',
  'Almost had it! Let’s try that one again!',
  'Nice try, friend! You have got this!',
  'Not quite yet, buddy! Take another peek!',
];

export function speakKidCheer(enabled: boolean): string {
  const line = KID_CHEERS[Math.floor(Math.random() * KID_CHEERS.length)];
  speakAsKid(line, { enabled, mood: 'excited' });
  return line;
}

export function speakKidTryAgain(enabled: boolean): string {
  const line = KID_TRY_AGAINS[Math.floor(Math.random() * KID_TRY_AGAINS.length)];
  speakAsKid(line, { enabled, mood: 'gentle' });
  return line;
}

export function speakKidVictory(enabled: boolean, coins: number): string {
  const line = `Woohoo! Amazing victory! You just won ${coins} gold coins! Let's play again!`;
  speakAsKid(line, { enabled, mood: 'excited' });
  return line;
}

// ============================================================================
// Web Speech Recognition (Talk-to-Play)
// ============================================================================

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

let activeRecognition: SpeechRecognitionInstance | null = null;
let activeRecognitionTimer: number | null = null;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

interface VoiceListenCallbacks {
  onInterim?: (transcript: string) => void;
  onResult: (transcript: string) => void;
  onError?: (friendlyMessage: string) => void;
  onEnd?: () => void;
}

export function startKidVoiceListen(callbacks: VoiceListenCallbacks): () => void {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError?.('Voice mic is not supported in this browser — tap to play!');
    callbacks.onEnd?.();
    return () => {};
  }

  // Unlock speaker audio during this user tap so buddy reply plays smoothly after speaking
  unlockKidAudioPlayback();

  // Stop buddy narrator and any prior mic session before opening the mic
  stopKidVoice();
  if (activeRecognitionTimer !== null) {
    window.clearTimeout(activeRecognitionTimer);
    activeRecognitionTimer = null;
  }
  if (activeRecognition) {
    try {
      activeRecognition.onresult = null;
      activeRecognition.onerror = null;
      activeRecognition.onend = null;
      activeRecognition.abort();
    } catch {
      // Ignore abort errors on prior session
    }
    activeRecognition = null;
  }

  let ended = false;
  let finalSent = false;
  let lastHeard = '';

  const recognition = new Ctor();
  activeRecognition = recognition;
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  const clearMicTimer = () => {
    if (activeRecognitionTimer !== null) {
      window.clearTimeout(activeRecognitionTimer);
      activeRecognitionTimer = null;
    }
  };

  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const res = event.results[i];
      const text = res[0]?.transcript ?? '';
      if (res.isFinal) {
        finalText += ` ${text}`;
      } else {
        interim += ` ${text}`;
      }
    }
    const cleanInterim = interim.trim();
    const cleanFinal = finalText.trim();
    if (cleanInterim) {
      lastHeard = cleanInterim;
      callbacks.onInterim?.(cleanInterim);
    }
    if (cleanFinal) {
      lastHeard = cleanFinal;
      finalSent = true;
      clearMicTimer();
      callbacks.onResult(cleanFinal);
    }
  };

  recognition.onerror = (event) => {
    clearMicTimer();
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      callbacks.onError?.('Please allow microphone access in your browser to talk!');
    } else if (event.error === 'audio-capture') {
      callbacks.onError?.('No microphone was found — check your mic or tap to play!');
    } else if (event.error === 'network') {
      callbacks.onError?.('Speech recognition needs an internet connection — try again!');
    } else if (event.error === 'no-speech') {
      callbacks.onError?.("I didn't hear anything — tap Speak and say it clearly!");
    } else if (event.error !== 'aborted') {
      callbacks.onError?.('Could not hear clearly — try speaking again!');
    }
  };

  recognition.onend = () => {
    if (ended) return;
    ended = true;
    clearMicTimer();
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    if (!finalSent && lastHeard) {
      finalSent = true;
      callbacks.onResult(lastHeard);
    }
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
    // Safety auto-stop after 10 seconds so mic never stays stuck listening
    activeRecognitionTimer = window.setTimeout(() => {
      activeRecognitionTimer = null;
      if (!ended) {
        try {
          recognition.stop();
        } catch {
          // Ignore stop errors
        }
      }
    }, 10_000);
  } catch {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    callbacks.onError?.('Microphone is busy — tap Speak again in a second!');
    callbacks.onEnd?.();
  }

  return () => {
    if (ended) return;
    ended = true;
    clearMicTimer();
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }
    try {
      recognition.abort();
    } catch {
      // Ignore abort errors
    }
  };
}

// ============================================================================
// Spoken Answer Normalizer & Fuzzy Matcher for Kids
// ============================================================================

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  oh: 0,
  one: 1,
  won: 1,
  two: 2,
  to: 2,
  too: 2,
  three: 3,
  tree: 3,
  four: 4,
  for: 4,
  fore: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  ate: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

export function normalizeSpokenText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9.\s/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseSpokenNumber(raw: string): number | null {
  const cleaned = normalizeSpokenText(raw);
  if (!cleaned) return null;

  const digitMatch = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (digitMatch) {
    const num = Number(digitMatch[0]);
    if (!Number.isNaN(num)) return num;
  }

  if (cleaned.includes(' point ')) {
    const [leftPart, rightPart] = cleaned.split(' point ');
    const leftVal = parseSpokenNumber(leftPart);
    const rightVal = parseSpokenNumber(rightPart);
    if (leftVal !== null && rightVal !== null && rightVal >= 0) {
      const combined = Number(`${leftVal}.${rightVal}`);
      if (Number.isFinite(combined)) return combined;
    }
  }

  const tokens = cleaned.replace(/-/g, ' ').split(/\s+/);
  let total = 0;
  let current = 0;
  let foundAny = false;

  for (const token of tokens) {
    if (token === 'and' || token === 'is' || token === 'equals' || token === 'answer') {
      continue;
    }
    if (token in NUMBER_WORDS) {
      current += NUMBER_WORDS[token];
      foundAny = true;
    } else if (token === 'hundred') {
      current = (current === 0 ? 1 : current) * 100;
      foundAny = true;
    } else if (token === 'thousand') {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      foundAny = true;
    }
  }

  if (!foundAny) return null;
  return total + current;
}

export function matchSpokenOption(transcript: string, options: string[]): string | null {
  const norm = normalizeSpokenText(transcript);
  if (!norm) return null;

  for (const opt of options) {
    const optNorm = normalizeSpokenText(opt);
    if (!optNorm) continue;
    if (norm === optNorm || norm.includes(optNorm) || optNorm.includes(norm)) {
      return opt;
    }
  }

  const spokenNum = parseSpokenNumber(norm);
  if (spokenNum !== null) {
    for (const opt of options) {
      const optNum = parseSpokenNumber(opt);
      if (optNum !== null && Math.abs(optNum - spokenNum) < 0.001) {
        return opt;
      }
    }
  }

  const letterMap: Record<string, number> = {
    a: 0,
    first: 0,
    'option a': 0,
    'number one': 0,
    b: 1,
    bee: 1,
    second: 1,
    'option b': 1,
    'number two': 1,
    c: 2,
    see: 2,
    sea: 2,
    third: 2,
    'option c': 2,
    'number three': 2,
    d: 3,
    fourth: 3,
    'option d': 3,
    'number four': 3,
  };
  if (norm in letterMap) {
    const idx = letterMap[norm];
    if (idx < options.length) return options[idx];
  }

  const spokenTokens = norm.split(' ').filter((t) => t.length >= 3);
  let bestOpt: string | null = null;
  let bestScore = 0;
  for (const opt of options) {
    const optTokens = normalizeSpokenText(opt)
      .split(' ')
      .filter((t) => t.length >= 3);
    const hits = spokenTokens.filter((t) => optTokens.includes(t)).length;
    if (hits > bestScore) {
      bestScore = hits;
      bestOpt = opt;
    }
  }
  return bestScore > 0 ? bestOpt : null;
}

// ============================================================================
// Musical Pad Tone Synth for Simon Rhythm & Color Echo
// ============================================================================

let toneCtx: AudioContext | null = null;

function scheduleMusicalTone(ctx: AudioContext, frequency: number, durationMs: number): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playMusicalTone(frequency: number, enabled: boolean, durationMs = 260): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!toneCtx) toneCtx = new AudioCtx();
    const ctx = toneCtx;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => scheduleMusicalTone(ctx, frequency, durationMs))
        .catch(() => {});
      return;
    }
    scheduleMusicalTone(ctx, frequency, durationMs);
  } catch {
    // Ignore audio context errors
  }
}
