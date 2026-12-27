# My Quests — Status Note

## Working features
- **Auth & storage**: email/password sign-in with scrypt hashes + HttpOnly cookies; optional Google OAuth (button hidden when unconfigured); all data in SQLite (`data/todo.db`), no `localStorage`.
- **My Quests (private) & Pounce (shared)**: personal isolation verified; host creates a pounce and invites by email, invitees accept/decline; everyone sees all pounce quests.
- **Quest features**: deadlines (Today/Tomorrow/Next week/custom), priority, custom categories, breakdown parts, progress comments with % done, search/filters, hide/clear caught, project views.
- **Co-hosts**: host promotes/demotes (`Make co-host` / `Demote`); co-hosts invite, manage projects, edit/complete quests, and start the quest day. Owner-only role changes and team deletion return 403 (verified).
- **Start quest & sun/moon**: landing page with animated orange cat chasing a rat, **Start quest** button, day/night forest palette persisted per user/team by local date; sidebar stays visible on landing.
- **Rat metaphor**: tiny-rat icons, "Rat caught" chip, "Rat caught! +1" toast, rats-caught counter, kawaii empty states.

## Locked decisions / constraints
- Latest scope: **kawaii orange cat theme in `index.html` only; keep all existing todo functionality and IDs unchanged**. `index.html` owns palette vars (`--bg-cream`, `--card-peach`, `--accent-orange`, `--ink-brown`, radii, soft shadows), paw dots, `.cat-ears`, `.cat-hover`, Nunito/Quicksand link, cat favicon, title.
- Forest backdrop is inline SVG/CSS (`ForestBackdrop.tsx`, `src/index.css`) because generating an image from the attached JPG failed (`Invalid credential`) and the JPG cannot be viewed by this model.
- Local Express + SQLite backend, scrypt + HttpOnly sessions; quest day keyed by local calendar date.

## Website test pass
- **Passed**: `npm run build` (tsc + Vite); live flow landing → sun/day → personal & pounce quests; create quest, breakdown part, 50% progress comment, catch rat (counter/toast/chip), hide caught, category manager, co-host promote/demote, co-host start quest, owner-only 403s, no horizontal overflow at 608×417, no app console errors or failed requests (aside from intentional 403 probes and a dev-only Vite HMR bfcache WebSocket warning).
- **Should be fixed**:
  1. `tailwind.config.js` `fontFamily.sans: Inter` overrides `index.html`'s `html` Nunito rule → computed body font is Inter and Nunito never loads. Fix within `index.html` by putting the rounded font stack on `body`.
  2. `.paw-dots` / `--bg-cream` are hidden: `src/index.css` sets `body { background-color: transparent }` and `.forest-backdrop` covers the dots.
  3. `.cat-ears` CSS is defined but unused (0 elements) — attach to the landing/quest card or remove.
  4. Backdrop is an SVG approximation of the attached inspiration; visual parity is unverified.
  5. Only the 608×417 viewport was testable; wider/mobile breakpoints unchecked, and test data remains in `data/todo.db`.

## Exact next goal
Finish the **kawaii orange cat forest UI theme in `index.html` only** (CSS variables + minimal markup): make the rounded Nunito font, warm cream/paw-dot background, and cat-ear accents actually render, with zero changes to todo logic or IDs; then re-run `npm run build` and the live visual check.
