export type Lang = 'en' | 'hi';

export function speakText(
  text: string,
  lang: Lang,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (typeof window === 'undefined') {
    onEnd?.();
    return false;
  }

  onStart?.();

  if (!('speechSynthesis' in window)) {
    globalThis.setTimeout(() => onEnd?.(), 1100);
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) =>
      lang === 'hi'
        ? v.lang.toLowerCase().startsWith('hi')
        : v.lang.toLowerCase().startsWith('en-in') || v.lang.toLowerCase().startsWith('en')
    );
    if (preferred) {
      utterance.voice = preferred;
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        onEnd?.();
      }
    };

    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);

    // Safety fallback in case browser speechSynthesis stalls without firing onend
    globalThis.setTimeout(finish, Math.max(3000, Math.min(60000, text.length * 120)));
    return true;
  } catch {
    globalThis.setTimeout(() => onEnd?.(), 1000);
    return false;
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult extends ArrayLike<SpeechRecognitionAlternative> {
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function startContinuousSpeechRecognition(
  lang: Lang,
  callbacks: {
    onStart?: () => void;
    onInterim?: (text: string) => void;
    onFinal: (alternatives: string[]) => void;
    onPermissionDenied?: () => void;
    onError?: (errorCode: string) => void;
    onEnd?: () => void;
  }
): (() => void) | null {
  const Rec = getSpeechRecognitionConstructor();
  if (!Rec) {
    return null;
  }

  let recognition: SpeechRecognitionInstance | null = null;
  let stoppedManually = false;
  let restartTimer: ReturnType<typeof globalThis.setTimeout> | null = null;
  let nextResultIndex = 0;

  const clearRestartTimer = () => {
    if (restartTimer !== null) {
      globalThis.clearTimeout(restartTimer);
      restartTimer = null;
    }
  };

  const launchInstance = (delayMs = 0) => {
    if (stoppedManually) return;
    clearRestartTimer();

    const startNow = () => {
      if (stoppedManually) return;
      const instance = new Rec();
      recognition = instance;
      nextResultIndex = 0;

      instance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      instance.interimResults = true;
      instance.maxAlternatives = 3;
      instance.continuous = true;

      let hadFatalError = false;

      instance.onstart = () => {
        if (!stoppedManually) {
          callbacks.onStart?.();
        }
      };

      instance.onresult = (event: SpeechRecognitionEventLike) => {
        if (stoppedManually) return;
        let interimCombined = '';

        for (let i = nextResultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const primaryText = (res[0]?.transcript || '').trim();
          if (res.isFinal) {
            nextResultIndex = i + 1;
            const alts: string[] = [];
            for (let a = 0; a < res.length; a += 1) {
              const candidate = (res[a]?.transcript || '').trim();
              if (candidate && !alts.includes(candidate)) {
                alts.push(candidate);
              }
            }
            if (alts.length > 0) {
              callbacks.onInterim?.('');
              callbacks.onFinal(alts);
            }
          } else if (primaryText) {
            interimCombined = `${interimCombined} ${primaryText}`.trim();
          }
        }

        if (interimCombined) {
          callbacks.onInterim?.(interimCombined);
        }
      };

      instance.onerror = (ev) => {
        const errCode = ev.error || 'recognition-error';
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          hadFatalError = true;
          stoppedManually = true;
          clearRestartTimer();
          callbacks.onPermissionDenied?.();
          return;
        }
        // Ignore transient no-speech / aborted errors in always-on mode
        if (errCode !== 'no-speech' && errCode !== 'aborted') {
          callbacks.onError?.(errCode);
        }
      };

      instance.onend = () => {
        if (stoppedManually || hadFatalError) {
          callbacks.onEnd?.();
          return;
        }
        // Seamlessly keep mic always on across browser recognition timeouts
        launchInstance(240);
      };

      try {
        instance.start();
      } catch {
        if (!stoppedManually && !hadFatalError) {
          launchInstance(600);
        }
      }
    };

    if (delayMs > 0) {
      restartTimer = globalThis.setTimeout(startNow, delayMs);
    } else {
      startNow();
    }
  };

  launchInstance(0);

  return () => {
    stoppedManually = true;
    clearRestartTimer();
    if (recognition) {
      try {
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.stop();
      } catch {
        // ignore
      }
      recognition = null;
    }
    callbacks.onEnd?.();
  };
}
