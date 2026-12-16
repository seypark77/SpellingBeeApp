import { Platform } from 'react-native';
import { parseSpokenSpelling } from './spellingUtils';

export interface WebSpeechOptions {
  onStart?: () => void;
  /** Called once for each finalized letter/phrase chunk so the input box never flickers */
  onFinalChunk?: (letters: string) => void;
  /** Called when a whole word was spoken instead of individual letters */
  onWholeWordRejected?: (rawTranscript: string) => void;
  /** Called with unstable live interim transcript for status preview only */
  onInterim?: (rawTranscript: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

let activeRecognition: any = null;
let intentionalStop = false;

/**
 * Check whether Web SpeechRecognition is supported in current environment.
 * Standard Chrome, Edge, Safari, and Chromium-based browsers on PC/Mac/Chromebook support this.
 */
export function isWebSpeechSupported(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
}

/**
 * Start browser microphone listening for Spelling Bee input.
 * Uses continuous mode and commits only finalized chunks to avoid flickering letters
 * in the input field while showing live interim speech in the status banner.
 */
export function startSpeechRecognition(options: WebSpeechOptions): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return false;
  }

  const SpeechRecognition =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    options.onError?.('Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
    return false;
  }

  // Stop previous session if any
  stopSpeechRecognition();

  try {
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    intentionalStop = false;
    let lastFinalizedIndex = -1;

    recognition.onstart = () => {
      options.onStart?.();
    };

    recognition.onresult = (event: any) => {
      if (!event.results || event.results.length === 0) return;

      let interimBuffer = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const rawTranscript = result[0]?.transcript || '';

        if (result.isFinal) {
          if (i > lastFinalizedIndex) {
            lastFinalizedIndex = i;
            if (rawTranscript.trim()) {
              const letters = parseSpokenSpelling(rawTranscript);
              if (letters) {
                options.onFinalChunk?.(letters);
              } else {
                options.onWholeWordRejected?.(rawTranscript.trim());
              }
            }
          }
        } else if (rawTranscript.trim()) {
          interimBuffer += (interimBuffer ? ' ' : '') + rawTranscript.trim();
        }
      }

      if (interimBuffer) {
        options.onInterim?.(interimBuffer);
      }
    };

    recognition.onerror = (event: any) => {
      const err = event.error;
      if (err === 'aborted' && intentionalStop) {
        return;
      }

      console.warn('Web Speech error:', err);
      if (err === 'not-allowed') {
        options.onError?.('Microphone access blocked. Please allow microphone permission in your browser.');
      } else if (err === 'no-speech') {
        options.onError?.('No speech detected. Please speak clearly into your mic!');
      } else if (err === 'network') {
        options.onError?.('Network error during speech recognition. Please check your connection.');
      } else {
        options.onError?.(`Speech notice: ${err}`);
      }
      stopSpeechRecognition();
    };

    recognition.onend = () => {
      activeRecognition = null;
      intentionalStop = false;
      options.onEnd?.();
    };

    activeRecognition = recognition;
    recognition.start();
    return true;
  } catch (err: any) {
    console.warn('Failed to start speech recognition:', err);
    options.onError?.(err?.message || 'Failed to start microphone');
    stopSpeechRecognition();
    return false;
  }
}

/**
 * Stop active speech recognition
 */
export function stopSpeechRecognition() {
  if (activeRecognition) {
    intentionalStop = true;
    try {
      activeRecognition.stop();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
}
