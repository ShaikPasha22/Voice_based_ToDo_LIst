/**
 * SpeechService — wraps the browser's native SpeechRecognition API.
 *
 * The rest of the app talks to this module only, never to
 * window.SpeechRecognition directly. Swapping in a hosted engine
 * (e.g. Whisper) later means rewriting this file, not the UI.
 */

const SpeechRecognitionImpl =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

export function isSpeechSupported() {
  return Boolean(SpeechRecognitionImpl) && typeof navigator !== 'undefined' && !!navigator.mediaDevices;
}

/**
 * Starts a single push-to-talk listening session.
 * @param {Object} handlers
 * @param {(transcript: string) => void} handlers.onResult - final transcript
 * @param {(interim: string) => void} [handlers.onInterim] - partial transcript, for live captioning
 * @param {() => void} [handlers.onStart]
 * @param {() => void} [handlers.onEnd]
 * @param {(error: string) => void} handlers.onError - human-readable error
 * @returns {{ stop: () => void }} controller to cancel the session
 */
export function startListening({ onResult, onInterim, onStart, onEnd, onError }) {
  if (!isSpeechSupported()) {
    onError(
      "Voice input isn't supported in this browser. Please use a supported browser (e.g. Chrome, Edge, Safari) or type your task manually."
    );
    return { stop: () => {} };
  }

  const recognition = new SpeechRecognitionImpl();
  recognition.lang = navigator.language || 'en-US';
  recognition.continuous = false; // push-to-talk, not always-on
  recognition.interimResults = Boolean(onInterim);
  recognition.maxAlternatives = 1;

  let finished = false;

  recognition.onstart = () => onStart?.();

  recognition.onresult = (event) => {
    let interim = '';
    let final = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) final += transcript;
      else interim += transcript;
    }
    if (interim) onInterim?.(interim);
    if (final) {
      finished = true;
      onResult(final.trim());
    }
  };

  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Microphone access was denied. Enable it in your browser settings to use voice input.',
      'no-speech': "Didn't catch that — no speech detected. Try again.",
      'audio-capture': 'No microphone was found. Please check your device settings.',
      network: 'A network error interrupted speech recognition. Please try again.'
    };
    onError(messages[event.error] || 'Speech recognition failed. Please try again or type your task.');
  };

  recognition.onend = () => {
    if (!finished) {
      // Recognition ended without a final result (e.g. silence timeout)
    }
    onEnd?.();
  };

  recognition.start();

  return {
    stop: () => recognition.stop()
  };
}
