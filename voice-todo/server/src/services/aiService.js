import OpenAI from 'openai';
import { validateAiAction } from '../middleware/validation.js';

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const SYSTEM_INSTRUCTIONS = `You convert a user's natural-language todo command into a single JSON object.
Respond with ONLY raw JSON — no markdown fences, no commentary.

Schema:
{
  "action": "create_task" | "update_task" | "delete_task" | "complete_task" | "list_tasks" | "search_tasks",
  "task": {                 // for create_task / update_task
    "title": string,
    "description": string | null,
    "priority": "low" | "medium" | "high" | "urgent",
    "category": string | null,
    "due_date": "YYYY-MM-DD" | null,
    "due_time": "HH:MM" | null
  },
  "target_title": string | null,   // for update_task / delete_task / complete_task — the task being referred to
  "query": string | null           // for search_tasks / list_tasks — free-text filter, if any
}

Rules:
- Resolve relative dates (today, tomorrow, next Friday, "in 2 hours", "this evening") against the CURRENT_DATE given below.
  Never invent a date if none was implied — leave due_date null.
- Default priority is "medium" unless the user signals otherwise ("urgent", "important", "asap" -> higher priority).
- Only include the "task" field for create_task/update_task, only include target_title for actions referring to an
  existing task by name, and only include query for list/search actions. Omit fields that don't apply (use null).
- If the command is not a recognizable todo action, use action "list_tasks" with query set to the raw text.`;

/**
 * Sends the transcript to Gemini and returns validated structured intent.
 * Throws if Gemini's output doesn't match the expected schema — the LLM
 * never gets to touch the database directly, this is intent-only.
 */
export async function interpretCommand(text) {
  const today = new Date().toISOString().slice(0, 10);
  const prompt = `CURRENT_DATE: ${today}\nUSER_COMMAND: ${text}`;

  const response = await openai.chat.completions.create({
    model: "openai/gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_INSTRUCTIONS },
      { role: "user", content: prompt }
    ],
    response_format: { type: "json_object" }
  });

  const raw = response.choices[0].message.content;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('The AI returned an unreadable response. Please try rephrasing.'), { status: 502 });
  }

  const { valid, reason } = validateAiAction(parsed);
  if (!valid) {
    throw Object.assign(new Error(`AI response failed validation: ${reason}`), { status: 502 });
  }

  return parsed;
}

/**
 * Summarizes a set of tasks in response to a query like "what do I have today?"
 * Only ever given tasks retrieved from the database — never asked to recall
 * tasks from memory, to prevent hallucination.
 */
export async function summarizeTasks(question, tasks) {
  const taskList = tasks
    .map((t) => `- ${t.title}${t.due_date ? ` (due ${t.due_date}${t.due_time ? ' ' + t.due_time : ''})` : ''} [${t.status}]`)
    .join('\n') || '(no matching tasks)';

  const prompt = `The user asked: "${question}"\n\nHere are their actual tasks from the database:\n${taskList}\n\nAnswer concisely using only this data. Do not invent tasks that aren't listed.`;

  const response = await openai.chat.completions.create({
    model: "openai/gpt-4o-mini",
    messages: [
      { role: "user", content: prompt }
    ]
  });
  
  return response.choices[0].message.content.trim();
}
