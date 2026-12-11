import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import {
  isSpeechRecognitionSupported,
  speakAsKid,
  startKidVoiceListen,
  subscribeKidVoice,
} from '../../utils/kidVoice';
import { playPixelClick } from '../../utils/pixelAudio';

interface KidVoiceBarProps {
  voiceEnabled: boolean;
  buddyMessage: string;
  readAloudText?: string;
  micHint?: string;
  micDisabled?: boolean;
  onVoiceInput?: (transcript: string) => void;
}

export function KidVoiceBar({
  voiceEnabled,
  buddyMessage,
  readAloudText,
  micHint = 'Say your answer!',
  micDisabled = false,
  onVoiceInput,
}: KidVoiceBarProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micStatus, setMicStatus] = useState('');
  const stopListenRef = useRef<(() => void) | null>(null);
  const onVoiceInputRef = useRef(onVoiceInput);
  onVoiceInputRef.current = onVoiceInput;

  const speechSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    return subscribeKidVoice((speaking, _line, phase, errorMessage) => {
      setIsSpeaking(speaking);
      setIsVoiceLoading(phase === 'loading');
      setVoiceError(errorMessage);
    });
  }, []);

  useEffect(() => {
    if (micDisabled && listening) {
      stopListenRef.current?.();
      stopListenRef.current = null;
      setListening(false);
      setInterimText('');
    }
  }, [micDisabled, listening]);

  useEffect(() => {
    return () => {
      stopListenRef.current?.();
      stopListenRef.current = null;
    };
  }, []);

  const handleReadAloud = () => {
    playPixelClick();
    speakAsKid(readAloudText || buddyMessage, { enabled: true });
  };

  const handleToggleMic = () => {
    if (!onVoiceInput || micDisabled) return;

    if (listening) {
      playPixelClick();
      stopListenRef.current?.();
      stopListenRef.current = null;
      setListening(false);
      setInterimText('');
      return;
    }

    setMicStatus('');
    setInterimText('');
    setListening(true);

    stopListenRef.current = startKidVoiceListen({
      onInterim: (partial) => setInterimText(partial),
      onResult: (finalTranscript) => {
        setInterimText('');
        setMicStatus(`Heard: "${finalTranscript}"`);
        onVoiceInputRef.current?.(finalTranscript);
      },
      onError: (friendlyMsg) => {
        setMicStatus(friendlyMsg);
      },
      onEnd: () => {
        setListening(false);
        stopListenRef.current = null;
      },
    });
  };

  return (
    <div className="clay-inset px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Kid Buddy Avatar + Speech Bubble */}
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-11 h-11 rounded-2xl border-[1.5px] flex items-center justify-center shrink-0 transition-transform ${
            isSpeaking
              ? 'bg-purple-clay border-purple-dark text-white scale-105'
              : 'bg-white/14 border-white/25 text-purple-dark'
          }`}
          aria-hidden="true"
        >
          {/* Expressive mini kid voice wave icon */}
          <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
            <circle
              cx="14"
              cy="14"
              r="11"
              fill={isSpeaking ? '#FDE047' : '#EEF4DA'}
              stroke={isSpeaking ? '#FFFFFF' : '#7A942E'}
              strokeWidth="1.8"
            />
            <circle cx="10.2" cy="12" r="1.5" fill="#1E293B" />
            <circle cx="17.8" cy="12" r="1.5" fill="#1E293B" />
            <path
              d={isSpeaking ? 'M10 16.5 Q14 21 18 16.5' : 'M10.5 17 Q14 19.5 17.5 17'}
              stroke="#1E293B"
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-purple-clay">
            <span>Kid Voice Coach</span>
            {isSpeaking && (
              <span className="inline-flex items-center gap-0.5" aria-label="Speaking">
                <span className="w-1 h-2.5 bg-purple-clay rounded-full animate-pulse" />
                <span className="w-1 h-3.5 bg-purple-clay rounded-full animate-pulse" />
                <span className="w-1 h-2 bg-purple-clay rounded-full animate-pulse" />
              </span>
            )}
            {!isSpeaking && isVoiceLoading && (
              <span className="text-ink-muted font-semibold normal-case">Getting voice ready...</span>
            )}
            {!voiceEnabled && <span className="text-ink-muted font-semibold">(Voice Muted)</span>}
          </div>
          <p className="text-sm font-bold text-ink leading-snug break-words">
            “{buddyMessage}”
          </p>
          {(listening || interimText || micStatus || voiceError) && (
            <p className="text-xs font-semibold text-emerald-dark mt-0.5">
              {listening
                ? interimText
                  ? `Listening: "${interimText}"...`
                  : `Listening... ${micHint}`
                : micStatus || voiceError}
            </p>
          )}
        </div>
      </div>

      {/* Action buttons: Read Aloud + Speak Answer */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleReadAloud}
          className="clay-btn-white min-h-[44px] px-3.5 py-2 text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer"
          title="Hear Kid Voice Coach read this aloud"
        >
          <Volume2 className="w-4 h-4 text-purple-clay" />
          <span>Hear Kid</span>
        </button>

        {onVoiceInput && (
          <button
            type="button"
            onClick={handleToggleMic}
            disabled={micDisabled || !speechSupported}
            className={`min-h-[44px] px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              listening ? 'clay-btn-emerald' : 'clay-btn-purple'
            }`}
            title={
              speechSupported
                ? 'Tap and speak your answer aloud!'
                : 'Voice microphone requires Chrome, Edge, or Safari'
            }
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{listening ? 'Stop Mic' : 'Speak Answer'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
