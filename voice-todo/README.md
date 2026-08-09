# Voice Todo — AI Voice-Controlled Todo App (₹0/month MVP)

A cross-device todo app you can talk to. Add, complete, update, delete, and
query tasks by voice or by typing, and see changes sync instantly across
your phone, tablet, and laptop.

## 1. Project overview

Voice Todo is a Progressive Web App: one responsive React app that installs
on Android, iPhone, and desktop like a native app, backed by a Postgres
database that's the single source of truth. Say "Add a task to submit the
report tomorrow at 6 PM" on your phone, and it appears instantly on your
laptop — no refresh needed.

## Changelog (UI redesign pass)

- **New visual identity**: dark-first theme (`#0d1219` base, coral/teal/amber accents), Space Grotesk + Inter + IBM Plex Mono type system, replacing the generic dashboard look.
- **Added**: real sidebar navigation (desktop) with live per-view task counts, collapsing to a bottom tab bar + top bar on mobile.
- **Added**: Assistant panel — a persistent voice/AI command log (terminal-style) replacing the old one-shot voice modal, with example prompts for discoverability.
- **Added**: quick-add bar (type + Enter) alongside the full task form.
- **Added**: tasks grouped by Overdue / Today / Upcoming / No date / Completed on the main view.
- **Added**: animated waveform mic button, today's-progress stat ring, light/dark theme toggle (persisted).
- **Fixed during build**: floating mic button overlapped the assistant panel's own mic control on desktop (now desktop-only shows the panel's control); mobile content had insufficient bottom padding to clear the bottom nav + floating button; first light-theme pass drifted into a cream+terracotta look flagged as an overused AI-design default, shifted to a cooler neutral palette; assistant sheet had no backdrop on mobile (added dim + tap-to-dismiss).

## Changelog (latest review pass)

- **Fixed**: Postgres index on `title` referenced `gin_trgm_ops` before the `pg_trgm` extension existed — schema now creates the extension first.
- **Fixed**: Dashboard greeting showed the count of the *active filter*, not tasks actually due today — now a dedicated query.
- **Fixed**: Realtime updates could show tasks that didn't belong in the current filter/search view (e.g. a task completed elsewhere still showing under "Today") — events are now checked against the active view before merging, and the list is re-sorted after each change.
- **Fixed**: Search fired a Supabase query on every keystroke — now debounced (300ms).
- **Fixed**: Google sign-in button could throw an unhandled promise rejection — now caught and surfaced as a form error.
- **Fixed**: Task rows were only clickable with a mouse — now keyboard-accessible (`Tab` + `Enter`/`Space`).
- **Changed**: Delete now uses a themed confirm dialog instead of the browser's native `confirm()`.
- **Added**: Sort control (due date / priority / newest / title).
- **Added**: Keyboard shortcuts — `n` new task, `/` focus search, `Esc` close any open modal.
- **Added**: AI provider switched to OpenRouter (`openai/gpt-4o-mini`) via the OpenAI SDK — see section 8.

## 2. Features

- Manual task create/edit/delete/complete/reopen
- Voice task creation and commands (push-to-talk, not always-on)
- Natural language due dates ("tomorrow", "next Friday", "in 2 hours")
- Search and filter (All / Today / Upcoming / Overdue / Completed)
- AI query answers ("What do I have today?") grounded only in your real data
- Real-time sync across every signed-in device
- Ambiguity handling (asks which task you mean) and delete confirmation
- Installable PWA with offline viewing and a clear offline-write disclaimer
- Row-Level Security — the database itself enforces that you only ever see your own tasks

## 3. Architecture

```
React PWA (Vite)
   │
   ├── direct to Supabase (Postgres + Auth + Realtime), protected by RLS
   │
   └── to Express backend (only for AI) ──> OpenRouter (GPT-4o-mini) ──> validated JSON
                                                                │
                                                                ▼
                                                          Postgres (via
                                                          service-role client,
                                                          scoped by user_id)
```

The AI never writes to the database directly. It returns structured intent
(`{ action, task, ... }`), the backend validates that JSON against a strict
schema, resolves ambiguity (multiple matching tasks) or asks for
confirmation (deletes), and only then executes the change. Realtime then
pushes that change to every other open device.

## 4. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + Vite, PWA | Fast dev loop, small bundle, installable |
| Database | Supabase Postgres | Free tier, real Postgres, RLS |
| Auth | Supabase Auth | Free, integrates with RLS via `auth.uid()` |
| Realtime | Supabase Realtime | Free tier, Postgres change streams |
| Backend | Node.js + Express | Holds the OpenRouter key, validates AI output |
| AI | OpenRouter (`openai/gpt-4o-mini`) | Free/low-cost credits, OpenAI-compatible JSON mode, provider-agnostic |
| Speech-to-text | Browser Web Speech API | Free, native, no server audio upload |
| Hosting | Vercel (frontend), Render (backend) | Both have free tiers |

## 5. Free-tier explanation & limitations

- **Supabase free tier**: Postgres database, Auth, and Realtime included.
  Projects pause after ~1 week of inactivity (just reopen the dashboard to
  resume) and have a storage/row cap generous for personal use.
- **OpenRouter**: pay-as-you-go credits (some models have free tiers); rate-limited per your account.
  If you hit limits or want a different model, `server/src/services/aiService.js` is the only
  place that talks to the AI provider — swap it there without touching the rest of the app.
- **Web Speech API**: works well in Chrome/Edge/Safari; unsupported or
  weak in some browsers (notably Firefox). The app detects this and shows
  a clear message rather than failing silently — you can always type instead.
- **Vercel/Render free tiers**: Render's free web services spin down after
  inactivity, so the first AI request after idle time may take a few extra
  seconds to wake up.

This project is built for personal/small-scale use, not high-traffic
production load. None of these free tiers claim unlimited usage.

## 6. Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. Go to **SQL Editor** → paste the entire contents of `database/schema.sql` → run it.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only — never in the client)

## 7. Authentication setup

Email/password auth works out of the box once Supabase is set up. For
Google sign-in (optional):
1. Supabase Dashboard → **Authentication → Providers → Google** → enable it.
2. Add your Google OAuth client ID/secret (from Google Cloud Console).
3. Add your app's URL to the authorized redirect URIs shown in Supabase.

## 8. OpenRouter setup

1. Create an account and API key at [openrouter.ai/keys](https://openrouter.ai/keys).
2. Put it in `server/.env` as `OPENROUTER_API_KEY`. Never put it in the client `.env`.
3. The default model is `openai/gpt-4o-mini` (set in `aiService.js`) — swap to any OpenRouter-supported model by editing the `model` field there.

## 9. Local development

```bash
git clone <your-repo-url> voice-todo
cd voice-todo
npm run install:all

# Fill in env files (see section 10)
cp client/.env.example client/.env
cp server/.env.example server/.env

# In two terminals:
npm run dev:server   # http://localhost:8787
npm run dev:client   # http://localhost:5173
```

## 10. Environment variables

**`client/.env`** (safe for the browser — only `VITE_`-prefixed vars are exposed):
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_BASE_URL=http://localhost:8787
```

**`server/.env`** (server-only, never committed, never sent to the browser):
```
PORT=8787
CLIENT_URL=http://localhost:5173
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
```

## 11. Database setup

See section 6 — running `database/schema.sql` once in the Supabase SQL
editor creates everything (tables, enums, indexes, triggers, RLS, realtime).

## 12. RLS setup

Already scripted in `schema.sql`. To verify it's working: log in as two
different users and confirm neither can see the other's tasks, even by
querying `tasks` directly from the Supabase table editor with RLS enabled.

## 13. Realtime setup

`schema.sql` adds `tasks` to the `supabase_realtime` publication. No extra
dashboard steps needed — `useRealtimeTasks.js` subscribes automatically per
signed-in user.

## 14. Running frontend

```bash
npm run dev:client
```
Opens at `http://localhost:5173`.

## 15. Running backend

```bash
npm run dev:server
```
Runs at `http://localhost:8787`. Check `http://localhost:8787/health`.

## 16. PWA installation

- **Android (Chrome)**: open the deployed URL → menu → "Add to Home screen" (or the install banner Chrome shows automatically).
- **iPhone (Safari)**: open the URL → Share → "Add to Home Screen".
- **Desktop (Chrome/Edge)**: an install icon appears in the address bar → click it.

> Replace `client/public/icons/icon-192.png` and `icon-512.png` with your
> own artwork before shipping — the included ones are placeholders.

## 17. Vercel deployment (frontend)

1. Push this repo to GitHub.
2. In Vercel: **New Project** → import the repo → set **Root Directory** to `client`.
3. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL` = your deployed backend URL).
4. Deploy. Build command `npm run build`, output directory `dist` (Vercel autodetects Vite).

## 18. Render (or serverless) deployment (backend)

1. In Render: **New → Web Service** → connect the repo → set **Root Directory** to `server`.
2. Build command: `npm install`. Start command: `npm start`.
3. Add environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `CLIENT_URL` = your Vercel URL).
4. Deploy, then set the frontend's `VITE_API_BASE_URL` to this service's URL and redeploy the frontend.

(Any other free Node-hosting option — Fly.io free tier, a serverless
function platform, etc. — works the same way; the server is a plain
Express app with no host-specific code.)

## 19. Troubleshooting

- **"Missing VITE_SUPABASE_URL..."** in the browser console → `client/.env` wasn't created/filled in, or the dev server needs a restart after editing it.
- **401 on AI requests** → the Supabase session token is missing/expired; log out and back in.
- **Voice button shows the unsupported message** → try Chrome/Edge/Safari; Firefox has limited Web Speech support.
- **Realtime not updating** → confirm `alter publication supabase_realtime add table public.tasks;` ran successfully (check Supabase Dashboard → Database → Replication).
- **OpenRouter errors** → check your API key, account credit balance, and rate limits at [openrouter.ai](https://openrouter.ai).

## 20. Security

- Row Level Security is mandatory and enforced at the database level, not just in frontend code.
- `SUPABASE_SERVICE_ROLE_KEY` and `OPENROUTER_API_KEY` live only in `server/.env`, never in client code or `VITE_`-prefixed variables.
- The AI never executes actions directly — every AI-proposed change is validated server-side (`validation.js`) before touching the database.
- Destructive actions (delete) require explicit user confirmation; ambiguous references ask the user to pick.

## 21. Future improvements

- Full offline write support with conflict resolution (currently offline disables writes rather than risk silent data loss)
- Server-side STT fallback (`/api/voice/command`) for browsers without Web Speech support
- Push notifications for due tasks
- Recurring tasks
- Multi-language voice support
- Swap models or providers by editing only `server/src/services/aiService.js` (OpenAI SDK works with OpenRouter, Groq, Together, or OpenAI directly by changing `baseURL`)

## Cost

| Service | Tier used | Cost |
|---|---|---|
| Frontend hosting (Vercel) | Free (Hobby) | ₹0 |
| Backend hosting (Render) | Free web service | ₹0 |
| Database (Supabase Postgres) | Free | ₹0 |
| Authentication (Supabase Auth) | Free | ₹0 |
| Realtime (Supabase Realtime) | Free | ₹0 |
| AI (OpenRouter) | Free/low-cost models | ₹0–low cost, within account credit and rate limits |
| Speech recognition | Browser Web Speech API | ₹0 |
| Source control (GitHub) | Free | ₹0 |
| PWA | N/A | ₹0 |

**Total: ₹0/month** for personal/small-scale use. Free tiers have usage
limits (rate limits, storage caps, idle-pause behavior) — this is designed
as a personal MVP, not a claim of unlimited free capacity at any scale.
