# My Quests — Kawaii Forest Todo & Pounce App

A multi-user todo app reimagined as a kawaii forest quest: every task is a tiny rat, and an orange cat runs after it. Built with React, TypeScript, Vite, Tailwind CSS, and a local Express/SQLite API.

## Features

- **Authentication**: email/password registration and login with scrypt-hashed passwords and HttpOnly session cookies, plus optional **Google sign-in** (OAuth 2.0)
- **Kawaii orange cat theme**: warm cream background, soft peach/apricot cards, pastel orange buttons, soft brown text, rounded shapes, paw-print accents, and an animated orange cat chasing a tiny rat across the forest clearing
- **Start quest & sun/moon day**: a landing screen with the cat chase animation and a **Start quest** button opens today's quest page and switches the forest from moonlit to sunny; personal quests start for the user, and pounce quests start for the host or a co-host. Each new calendar day returns to the moon until started again.
- **Every quest is a rat**: tasks show a tiny-rat icon, completing a quest triggers a "Rat caught! +1" pounce and updates the rats-caught counter
- **Separate personal workspace (My Quests)**: every user's quests, deadlines, breakdowns, progress comments, categories, and preferences are private and stored under their user ID
- **Pounce & invitations**: a host creates a pounce and invites people by email; invitees see a pending invitation after signing in and can accept or decline
- **Co-hosts**: the host can promote a member to **co-host**; co-hosts can invite cats, manage projects, edit/complete any pounce quest, and start the daily quest, while only the host can promote/demote co-hosts or delete the pounce
- **Team monitoring & permissions**: everyone in a pounce can see all pounce quests, breakdowns, and progress updates; only the assignee, host, or co-host can edit, complete, add progress to, or delete a quest
- **Projects & assignment**: pounce quests belong to a project (e.g. General) and are assigned to a member; hosts and co-hosts can reassign quests, and hosts/co-hosts manage projects
- **Sidebar navigation**: switch between My quests, pounces, and individual projects; create pounces and manage members/projects
- **Quest details**: Today / Tomorrow / Next week or custom deadlines with overdue indicators, priority, customizable categories, breakdown parts, progress comments with optional % done, search, filters, hide caught

## Getting started

Requires Node.js 22.5+ (for built-in `node:sqlite`; developed on Node 26) and npm.

```bash
npm install
npm run dev
```

`npm run dev` starts both the API on `http://127.0.0.1:3001` and Vite on `http://127.0.0.1:5173` (with `/api` proxied to the API). Create an account on first visit, then press **Start quest** on the landing page.

You can also run them separately with `npm run dev:server` and `npm run dev:client`.

## Enabling Google sign-in

Google sign-in is optional; email/password works immediately. To enable **Continue with Google**:

1. In [Google Cloud Console](https://console.cloud.google.com/), create an OAuth 2.0 Client ID of type **Web application**.
2. Add `http://127.0.0.1:3001/api/auth/google/callback` to **Authorized redirect URIs** (or your public API URL if deployed).
3. Copy `.env.example` to `.env` and fill in `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
4. Restart `npm run dev`. The Google button appears on the sign-in screen automatically.

Use `GOOGLE_REDIRECT_URI` to match your deployment URL and `COOKIE_SECURE=1` when serving over HTTPS. Accounts are matched by verified email address, so a Google user and a password user with the same email share one account.

## Other commands

```bash
npm run typecheck   # TypeScript check
npm run build       # Type-check and build frontend to dist/
npm start           # Serve the built frontend + API from Express on port 3001
```

Set `PORT` to change the API port. Delete `data/todo.db` to reset all accounts, pounces, quest days, and quests.

## Project structure

```
index.html              # Vite entry HTML + kawaii palette CSS variables and cat-ear accents
vite.config.ts          # Vite + React plugin + /api proxy
tailwind.config.js      # Tailwind theme config
postcss.config.js       # PostCSS plugins
tsconfig*.json          # TypeScript configs
scripts/dev.mjs         # Runs Vite and the API server together
server/
  index.mjs             # Express API (auth, pounces, projects, invites, quest days, state)
  db.mjs                # SQLite schema + migrations + default categories
  auth.mjs              # Password hashing, sessions, Google OAuth
  validate.mjs          # Payload validation
  env.mjs               # .env loader
data/todo.db            # SQLite database (created automatically, gitignored)
src/
  App.tsx               # Auth gate, sidebar, quest-day landing, modals, workspace layout
  api.ts                # Typed fetch client
  types.ts              # Shared data types
  constants.ts          # Categories, priorities, badge styles
  index.css             # Kawaii forest scene, sun/moon palettes, cat/rat animations
  hooks/useTodos.ts     # Scope-aware state + API sync
  utils/date.ts         # Date formatting helpers
  components/           # AuthScreen, Sidebar, CreateTeamModal, TeamManager,
                        # TodoForm, TodoItem, TodoDetails, FilterBar,
                        # CategoryManager, EmptyState, QuestLanding,
                        # ForestBackdrop, CritterIcons
```
