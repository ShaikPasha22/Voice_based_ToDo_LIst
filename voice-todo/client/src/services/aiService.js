import { supabase } from './supabase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

async function authedFetch(path, options = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : '',
      ...options.headers
    }
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  return res.json();
}

/**
 * Sends a raw transcript (or typed command) to the backend, which calls
 * Gemini, validates the structured result, executes it against the
 * database, and returns what happened.
 *
 * Possible response shapes:
 *  - { type: 'action_result', action, task }
 *  - { type: 'clarification_needed', question, options: [{id, title}] }
 *  - { type: 'confirmation_needed', message, pendingAction }
 *  - { type: 'answer', message }  (for list/search/query style questions)
 */
export async function sendCommand(text) {
  return authedFetch('/api/ai/parse-command', {
    method: 'POST',
    body: JSON.stringify({ text })
  });
}

/** Used to resolve an ambiguous command once the user picks a specific task. */
export async function resolveCommand(pendingAction, chosenTaskId) {
  return authedFetch('/api/ai/resolve-command', {
    method: 'POST',
    body: JSON.stringify({ pendingAction, chosenTaskId })
  });
}
