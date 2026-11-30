import { Platform } from 'react-native';
import { parseSpokenSpelling } from './spellingUtils';

export interface WebSpeechOptions {
  onStart?: () => void;
  onResult?: (text: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

let activeRecognition: any = null;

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
 * Automatically parses individual letter names ("see ay tee") as well as words ("cat").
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
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      options.onStart?.();
    };

    recognition.onresult = (event: any) => {
      if (!event.results || event.results.length === 0) return;

      const latestResult = event.results[event.results.length - 1];
      const rawTranscript = latestResult[0]?.transcript || '';

      if (!rawTranscript) return;

      // Parse with Spelling Bee letter-by-letter mapping
      const parsed = parseSpokenSpelling(rawTranscript);
      if (parsed) {
        options.onResult?.(parsed);
      } else {
        const clean = rawTranscript.toLowerCase().replace(/[^a-z]/g, '');
        if (clean) {
          options.onResult?.(clean);
        }
      }
    };

    recognition.onerror = (event: any) => {
      const err = event.error;
      console.warn('Web Speech error:', err);
      if (err === 'not-allowed') {
        options.onError?.('Microphone access blocked. Please click the lock/camera icon in your address bar to allow microphone.');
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
    try {
      activeRecognition.stop();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
}
