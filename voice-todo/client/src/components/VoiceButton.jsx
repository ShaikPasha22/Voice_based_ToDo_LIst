export default function VoiceButton({ onPress, listening }) {
  return (
    <button
      className="voice-fab"
      aria-label={listening ? 'Listening for your task, tap to stop' : 'Tap to speak a task'}
      onClick={onPress}
    >
      {listening ? (
        <span className="waveform" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </span>
      ) : (
        <span className="voice-fab-icon" aria-hidden="true">&#127908;</span>
      )}
    </button>
  );
}
