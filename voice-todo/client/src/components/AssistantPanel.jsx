import { useEffect, useRef, useState } from 'react';
import { isSpeechSupported, startListening } from '../services/speechService';
import { sendCommand, resolveCommand } from '../services/aiService';

const EXAMPLES = [
  'Add a task to submit the report tomorrow at 6pm',
  'Mark my grocery task as done',
  "What's on my plate today?",
  'Move the presentation to Friday'
];

let idCounter = 0;
const nextId = () => `log-${++idCounter}`;

export default function AssistantPanel({ open, onClose, onTasksChanged }) {  const [log, setLog] = useState([]);
  const [textValue, setTextValue] = useState('');
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const controllerRef = useRef(null);
  const logEndRef = useRef(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [log]);

  useEffect(() => () => controllerRef.current?.stop(), []);

  function appendEntry(entry) {
    setLog((l) => [...l, { id: nextId(), ...entry }]);
  }

  async function runCommand(text) {
    appendEntry({ kind: 'command', text });
    try {
      const result = await sendCommand(text);
      handleResult(result);
    } catch (err) {
      appendEntry({ kind: 'response', status: 'error', text: err.message || 'Something went wrong.' });
    }
  }

  function handleResult(result) {
    if (result.type === 'clarification_needed') {
      appendEntry({ kind: 'response', status: 'clarify', text: result.question, options: result.options, pendingAction: result.pendingAction });
    } else if (result.type === 'confirmation_needed') {
      appendEntry({ kind: 'response', status: 'confirm', text: result.message, pendingAction: result.pendingAction });
    } else if (result.type === 'answer') {
      appendEntry({ kind: 'response', status: 'success', text: result.message });
    } else {
      appendEntry({ kind: 'response', status: 'success', text: summarizeAction(result) });
      onTasksChanged?.();
    }
  }

  async function handleChoice(pendingAction, chosenTaskId) {
    try {
      const result = await resolveCommand(pendingAction, chosenTaskId);
      handleResult(result);
    } catch (err) {
      appendEntry({ kind: 'response', status: 'error', text: err.message || 'Could not complete that action.' });
    }
  }

  function handleTextSubmit(e) {
    e.preventDefault();
    const text = textValue.trim();
    if (!text) return;
    setTextValue('');
    runCommand(text);
  }

  function handleMicPress() {
    if (listening) {
      controllerRef.current?.stop();
      setListening(false);
      return;
    }
    if (!isSpeechSupported()) {
      appendEntry({
        kind: 'response',
        status: 'error',
        text: "Voice input isn't supported in this browser. Please use a supported browser or type your task instead."
      });
      return;
    }
    setListening(true);
    setInterim('');
    controllerRef.current = startListening({
      onInterim: setInterim,
      onResult: (text) => {
        setListening(false);
        setInterim('');
        runCommand(text);
      },
      onError: (msg) => {
        setListening(false);
        setInterim('');
        appendEntry({ kind: 'response', status: 'error', text: msg });
      },
      onEnd: () => setListening(false)
    });
  }

  return (
    <>
      {open && <div className="assistant-backdrop" onClick={onClose} />}
      <aside className={`assistant-panel ${open ? 'assistant-panel-open' : ''}`} aria-label="Voice assistant">
        <div className="assistant-header">
          <span className="assistant-title">
            <span className="assistant-title-dot" aria-hidden="true" />
            Assistant
          </span>
          <button className="assistant-close" onClick={onClose} aria-label="Close assistant panel">&#10005;</button>
        </div>

        <div className="assistant-log">
          {log.length === 0 && (
            <div className="assistant-empty">
              Ask me to add, complete, move, or find tasks — by typing or by voice.
              <div className="assistant-examples">
                {EXAMPLES.map((ex) => (
                  <button key={ex} className="assistant-example" onClick={() => runCommand(ex)}>
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {log.map((entry) =>
            entry.kind === 'command' ? (
              <div key={entry.id} className="log-entry-command">{entry.text}</div>
            ) : (
              <div key={entry.id} className={`log-entry-response log-entry-response-${entry.status}`}>
                {entry.text}
                {entry.status === 'clarify' && (
                  <div className="log-entry-options">
                    {entry.options.map((opt) => (
                      <button key={opt.id} onClick={() => handleChoice(entry.pendingAction, opt.id)}>
                        {opt.title}
                      </button>
                    ))}
                  </div>
                )}
                {entry.status === 'confirm' && (
                  <div className="log-entry-options">
                    <button onClick={() => handleChoice(entry.pendingAction, null)}>Confirm</button>
                  </div>
                )}
              </div>
            )
          )}
          <div ref={logEndRef} />
        </div>

        {listening && <p className="assistant-listening-indicator">Listening&hellip; {interim}</p>}

        <form className="assistant-input-row" onSubmit={handleTextSubmit}>
          <button
            type="button"
            className={`assistant-mic-btn ${listening ? 'assistant-mic-btn-listening' : ''}`}
            onClick={handleMicPress}
            aria-label={listening ? 'Stop listening' : 'Speak a command'}
          >
            {listening ? '\u25A0' : '\u{1F3A4}'}
          </button>
          <input
            className="assistant-text-input"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Type a command…"
            aria-label="Type a command for the assistant"
          />
        </form>
      </aside>
    </>
  );
}

function summarizeAction(result) {
  const map = {
    create_task: `Added "${result.task?.title}".`,
    update_task: `Updated "${result.task?.title}".`,
    delete_task: 'Task deleted.',
    complete_task: `Marked "${result.task?.title}" as done.`
  };
  return map[result.action] || 'Done.';
}
