# Training App v2

Personal mobile-first training PWA (run / gym / surf / bodyweight / mobility). Used almost only on an iPhone in standalone (home-screen) mode. Deployed to GitHub Pages from this **public** repo.

- Live: `https://w2fy2ngjsy-prog.github.io/training-dashboard/` (Vite `base: '/training-dashboard/'`)
- Deploy: `.github/workflows/deploy.yml` builds on push to `main` and deploys via `actions/deploy-pages`. Check with `gh run list -L 1` / `gh run watch`.
- v1 (pre-rebuild) code is preserved at tag `v1-archive`.

## Hard rules
1. **Public repo, no personal info**: no real names, phone, email, home location, specific local place names, calendar URLs or secrets in files or commits. Commit identity is the GitHub username + GitHub `noreply` email (`git config --local`).
2. **Never lose user data.** All data lives in the browser (localStorage) on the phone, never in the repo. Never delete or overwrite v1 keys; migrate by copying.
3. **Same URL/origin.** Keep the repo name, Pages setup and `base` so the home-screen icon and old storage keep working.
4. Ask before anything destructive: force-push, deleting branches, deleting files outside `src/`, changing hosting.
5. Mobile-first: dark theme, bottom tab bar, big tap targets (≥44px), one-handed use, safe-area insets. Works **offline** (service worker, `registerType: 'autoUpdate'`, skipWaiting + clientsClaim).
6. **Never tell the user to re-add the home-screen icon.** On iOS a newly added icon can get separate storage; any icon change must go through Export → re-add → Import, and only if the user asks.
7. Token-efficient sessions: don't re-read files already read; keep explanations short.
7. Each phase ends with `npm run build` passing, then commit, push, verify deploy, a 3-line summary, and a wait for "next".

## Design direction (follow in every phase)
**Complete visual redesign**: reuse NO styling, layout or components from v1 `App.jsx`. Only the data (migrated) and the gym plan lists (`GYM_PLANS`, `LIFT_TARGETS`) carry over.

Polished native fitness app in the spirit of Hevy (gym logging) and Strava (feed/stats): borrow their ease of use, never their logos, names or brand colours. Must not look AI-generated.

**Look & feel**
- True dark: background `#0B0B0C`, slightly lighter card surfaces, ONE sea-green/teal accent used sparingly, red for warnings. No gradients, glassmorphism, glows or purple.
- iOS system font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", …`). Big bold stat numbers with `font-variant-numeric: tabular-nums`; one large number, small grey label under it.
- 8pt spacing grid, 12–16px radius, 1px hairline dividers instead of boxes in boxes. Flat, quiet cards.
- `lucide-react` icons everywhere, one stroke width. **No emojis in the UI.**
- Safe areas (`env(safe-area-inset-*)`). Bottom tab bar with icon + label; active tab in accent.

**Patterns**
- History = activity feed: card with type icon, title ("Long run", "Push B", "Surf · Fish"), date, stats row (run: Distance · Pace · Time; gym: Volume · Sets · Duration; surf: Time · Board · Rating).
- Gym session screen: card per exercise, set table `SET | PREVIOUS | KG | REPS | ✓`. PREVIOUS = last time's set. ✓ marks done (row tints subtly green) and starts an optional rest timer bar at the bottom. "+ Add set" under each exercise. "Finish workout" → summary sheet (total volume, PRs hit). User picks one of the 5 plans when starting.
- Forms are bottom sheets sliding up, big primary button at the bottom in thumb reach. Numeric fields use `inputmode="decimal"`.
- Big "+" log action (tab bar centre or Today) → Run · Gym · Surf · Weight.
- Plan/stats: this-week Mon–Sun summary bars; clean line/bar charts with no chart junk.
- Empty states: one short helpful line + a button ("No surfs yet." + "Log a surf").
- Boards/spots: start empty; add via a single text field + save; last-used board/spot pre-fills the next surf log.
- Transitions 150–250 ms ease, nothing bouncy.

**Avoid**: "Welcome back!" hero headers, emoji section titles, cards nested in cards, everything centred, walls of borders, lorem text, inconsistent button styles.

## Stack
Vite + React 19 + TypeScript · plain CSS with custom properties · hand-rolled SVG charts (no chart dep) · `vite-plugin-pwa` · `lucide-react` icons · no router (tab state) · Cloudflare Worker (`/worker`, `ical.js`) for calendar.

Code map: `src/types.ts` (model) · `src/lib/store.ts` (load/save, schema upgrades, one-time v1 migration, `useDB` hook) · `src/lib/migrateV1.ts` · `src/lib/backup.ts` · `src/lib/date.ts` (local-day helpers) · `src/data/` (defaults, gym plans) · `src/components/` (TabBar, Sheet, ActivityCard, icons, form controls, `RoutinePlayer` timer, Sparkline) · `src/lib/ui.ts` (sheet router, gym draft persisted at `tdv2:gymDraft`, toast) · `src/lib/logs.ts` + `src/lib/gym.ts` (save/delete, previous sets, Epley PRs) · `src/data/routines.ts` · `src/lib/plan.ts` (dated plan versions, one-off move/skip overrides, pauses; week slots: same-day match, then nearest same-kind log in the week; cardio surf fills an easy/unlabelled run; paused/skipped slots are never planned or missed; logs on paused days are bonus) · `src/screens/plan/` (WeekView ‹ › week browser, PlanEditSheet, PauseSheet, SessionSheet) · `src/lib/guardrails.ts` · `src/lib/progress.ts` + `src/components/Chart.tsx` (SVG line/bar/stacked, tap to inspect) · `GraphCard` START → NOW compares complete weeks/months only · `src/lib/mobility.ts` (one MobilityLog per routine per day holds the ticks; streak = days with daily or post-run completed; today not done yet doesn't break it) · `src/lib/sound.ts` (Web Audio synth: tick / ding / complete / restOver; `navigator.audioSession.type = 'playback'` so sounds play with the silent switch on; `unlockAudio()` on the tap that starts a timer; toggles in `settings.sounds`, missing = on. iOS web apps can't vibrate, so rest end = sound + green bar + screen flash) · `settings.planStartDate` (schema v2): plan tracking ignores days before it; +10% km check waits 2 weeks; History/Progress unaffected · `src/illustrations/index.tsx` (all stretch drawings: `POSES` written as joint angles → forward kinematics → tapered-capsule line-art, teal outline on `--illus-bg`, highlighted muscle `hi`, `arrows`, `props` wall/step/block/strap; `ART` maps routine item id → pose, shared between routines; fix a drawing by editing its angles; dev gallery in gitignored `.gallery/`) · `src/components/StretchArt.tsx` (drawing or own photo; thumb = cropped) · `src/screens/StretchSheet.tsx` (big picture, cue, `HOW_TO` steps + common mistake from `routines.ts`, Use my own photo / Use the drawing again) · `src/lib/photos.ts` (own photos in IndexedDB `tdv2-photos`, keyed by art key, shrunk to 1200 px JPEG; Export adds `photos: {key: dataURL}`, Import restores them) · `src/screens/` · `src/styles.css` (all design tokens). `npm run build` = `tsc && vite build`. `useDB` selectors must return stable references (select slices, derive with `useMemo`).

Dates are stored as **local** `YYYY-MM-DD` strings (never `toISOString()` for dates, which is UTC). Weeks start Monday.

## Storage & data model
One localStorage key: `tdv2:data` → `{ schemaVersion, logs, settings, meta }` (schema v3). On a schema upgrade the raw pre-upgrade string is copied once to `tdv2:data:pre-v<N>`. Separate key `tdv2:calendarCache` (future). Migrations are keyed by `schemaVersion` and run on load. `navigator.storage.persist()` is requested on start.

```ts
type ID = string;                                  // crypto.randomUUID()
interface Base { id: ID; date: string; createdAt: number; updatedAt: number; source?: 'v1' }

interface RunLog extends Base { type: 'run'; distanceKm: number | null; durationSec: number | null;
  runType?: 'easy'|'long'|'quality'|'race'|'tt'; rpe?: number; shinPain?: number; anklePain?: number; notes?: string }
interface GymSet { kg: number; reps: number }
interface GymLog extends Base { type: 'gym'; split: 'push'|'pull'|'legs'; variant?: 'A'|'B';
  exercises: { name: string; sets: GymSet[] }[]; notes?: string }
interface SurfLog extends Base { type: 'surf'; spot?: string; board?: string; minutes: number | null;
  waveSize?: string; wind?: string; conditions?: string; notes?: string; rating?: number; countsAsCardio: boolean }
interface WeightLog extends Base { type: 'weight'; kg: number }
interface MobilityLog extends Base { type: 'mobility'; routine: 'daily'|'prehab'|'postrun'|'splits'; itemsDone: string[]; complete: boolean }
interface FlexLog extends Base { type: 'flex'; toeTouchCm: number | null;   // fingertips to floor, negative = past the toes
  splitLeftCm: number | null; splitRightCm: number | null }                // front hip crease to floor, per front leg
type Log = RunLog | GymLog | SurfLog | WeightLog | MobilityLog | FlexLog;

interface Goal { id: ID; name: string; date: string; kind: 'time'|'distance';
  distanceKm?: number; targetTimeSec?: number;     // kind 'time': pace derived = time / distance
  targetDistanceKm?: number }                      // kind 'distance' (e.g. chaser-car run)
interface PlannedSession { kind: 'gym'|'run'|'surf'|'rest'; split?: 'push'|'pull'|'legs'; variant?: 'A'|'B';
  runType?: 'easy'|'quality'|'long'; garmin?: boolean; label: string; optional?: boolean }   // prehab only in pre-v3 data
interface PlanVersion { id: ID; from: string; week: Record<0..6, PlannedSession[]> }      // in force from `from` until the next one
interface Pause { id: ID; what: 'run'|'gym'|'both'; start: string; end?: string; label?: string }  // no end = until resumed
interface PlanOverride { id: ID; origin: string; key: string; action: 'skip'|'move'; to?: string } // one week only
interface Settings {
  goals: Goal[]; activeGoalId: ID | null;
  planVersions: PlanVersion[]; overrides: PlanOverride[]; pauses: Pause[];   // week index 0 = Monday
  gymPlans: Record<string, { split: 'push'|'pull'|'legs'; exercises: { name: string; sets: string; note?: string }[] }>;
  boards: string[]; spots: string[];                       // empty by default; user adds in-app
  workerUrl?: string; weightGoal?: { start: number; target: number };
}
interface Meta { migratedFromV1At?: number; lastBackupAt?: number }
```

Default goals (seeded, editable): HM 1:55 (21.1 km, 5:27/km, 2027-03-25, Garmin Coach plan), a chaser-car world run (2027-05-09, distance goal), full marathon (~2027-11, placeholder).
Default week (0=Mon, matches Garmin Coach, in force from 2026-11-30): Legs · Run · Push · Long run · Pull · Run · Run. Mobility daily and prehab Tue + Thu are automatic (`PREHAB_DAYS`), never part of the plan. Plan edits apply "This week" (from today; earlier days keep their plan) or "From next week"; past weeks never change. v2→v3 migration: old template kept as the version before 2026-11-30, away periods → gym pauses, HM goal → 1:55 / 2027-03-25.

### v1 localStorage keys → v2 (copy only, v1 keys stay untouched)
| v1 key | v1 shape | v2 |
|---|---|---|
| `tracker_sessions` | `[{id,date,type:'gym'\|'run'\|'surf',subtype,notes,surfHours}]` | gym → `GymLog` (split from subtype `"Push Day"`/`"Push Day B"`→variant B, merged with same-date `lift_logs`); run → `RunLog` with `distanceKm/durationSec = null`; surf → `SurfLog` with `minutes = surfHours*60`, `countsAsCardio:false`. All `source:'v1'`. |
| `lift_logs` | `{[exerciseName]: [{id,date,weight,sets:"3",reps:"10"}]}` | Grouped by date into `GymLog.exercises` (`sets` count × `{kg: weight, reps}`); split inferred from which v1 plan contains the exercise. Creates a GymLog if no session exists that day. |
| `weight_entries` | `[{id,date,weight}]` | `WeightLog{kg: weight}` |
| `weight_goals` | `{start,target}` | `settings.weightGoal` |
| `theme`, `classes`, `sleep_times`, `ticked_sessions`, `mobility_ticked` | UI state / undated ticks | Not migrated (kept in storage + raw export) |

Export = JSON `{ app:'training-v2', exportedAt, data: tdv2:data, legacy: {all v1 keys raw} }`. Import validates `app`, then replaces `tdv2:data` after confirm.
Import must also accept the **v1 backup** format made by the v1 "Export backup" button: `{ app:'training-v1', exportedAt, keys: { [localStorageKey]: rawString } }` → run it through the v1 migration.

v1 gym exercise lists live in v1 `src/App.jsx` → `GYM_PLANS` (Push Day, Push Day B, Pull Day, Pull Day B, Legs Day) and `LIFT_TARGETS`; copy verbatim into `src/data/gymPlans.ts`.

## Guardrails (gentle banners, never blocking)
- Weekly run km > +10% vs previous week → caution.
- 2 consecutive easy runs faster than 6:15/km → "keep easy days easy".
- Shin/ankle pain ≥ 4, or pain higher than on the previous run → "back off: cut volume, swap next quality run for easy".
- ≥ 2 planned runs missed in a week → "repeat this week's long-run distance next week". Missed sessions are never rescheduled or doubled.
- A surf with `countsAsCardio` can fill one planned easy run in planned-vs-done.
- All running guardrails are off while running is paused. After a running pause of 7+ days the +10% check waits 2 weeks (like after the plan start).

## Phase checklist
- [x] 0 Recon & plan, this file
- [x] 1 Export button in v1 → user downloads backup → tag `v1-archive` → scaffold v2 (TS, PWA, tab bar Today·Log·Plan·Mobility·History, data layer, migration, Export/Import) → deploy → verify migrated data in History
- [x] 2 Logging: run, gym (last-session numbers, PRs, add exercise), surf, bodyweight; edit/delete
  - Post-run stretch sheet after saving a run: "Post-run stretches · ~8 min" — straight-leg calf wall 45 s/side, bent-knee soleus wall 45 s/side, kneeling shin 45 s, couch stretch 45 s/side, figure-4 glute (lying) 45 s/side, legs up the wall 2 min (long runs only). One-line cue + countdown each, using the shared `RoutinePlayer` (reused by Mobility). Buttons: "Start now" (runs timers), "Tonight" (pins an "Evening stretches" card on top of Today until ticked off or the day ends), "Skip". Completing it logs a `MobilityLog` (routine `postrun`) that counts toward the mobility streak. No nagging.
- [x] 3 Plan: editable week template, goals + countdowns, Today screen, weekly km chart (12 wk), long-run trend, HM progress card, guardrails, missed-session logic, away periods
  - **Progress graphs in History**: segmented control Feed | Progress; sections Running · Strength · Body · Surf · All. All computed live from logs (incl. imported). Each graph card: START → NOW (first value, current, change +amount and %), chart under it, tap a point for date + value. Range 1M · 3M · 6M · All. Own SVG charts, teal accent, tabular nums. < 2 points → short empty state.
    - Running: weekly distance (bars); longest run over time with 21.1 km target line; avg pace of runs ≥ 5 km with target pace line (lower = better). Imported runs without distance excluded.
    - Strength: list of every exercise, start → now best set (kg × reps) and % change, sorted by biggest improvement, recent PRs marked. Tap → estimated 1RM (Epley) over time with PRs highlighted + volume per session.
    - Body (own section): all weigh-ins incl. imported, time-scaled dots + weekly-average line + dashed target (Settings → Weight target), START → NOW with lost/gained, kg to go, avg kg/week over last 4 weeks (least squares).
    - Surfing: sessions per month (bars) + hours in water per month; cumulative totals (sessions + hours) for the year and all-time; breakdown by board and by spot.
    - All activities: sessions per month split by type (run / gym / surf / mobility).
- [x] 4 Mobility: daily routine (~12 min) + prehab (Tue/Thu), per-item timers, tick-off, streak, shown on Today
- [x] Splits routine (Mobility → Daily | Prehab | Splits, ~12 min, `settings.splitsDays` default Mon/Wed/Fri, hidden on Today when a long run is planned/logged; player supports `phases` (contract 5 s / relax 10 s) and `sidesBlocked`). Flexibility check (`FlexLog`, every 14 days, "Next check" card on Mobility, also in the + sheet) and History → Progress → Flex (toe touch + split per side, START → NOW, lower = better). Splits don't count toward the streak.
- [x] Plan start date (Plan → Plan start, Restart plan) and Body view in History → Progress
- [x] HM goal 1:55 / 25 Mar 2027 · editable weekly plan with dated versions · one-off Move to… / Skip this week · Pause running/gym/both (replaces away periods) · week browser in Plan (‹ ›, swipe, Week X of Y), Today strip opens Plan on that day

The app is feature-complete for now. The calendar integration (former Phase 5) was deliberately deferred to keep the app simple; see Future.

## Future (not now)
- **iPhone Calendar → app via Cloudflare Worker** (was Phase 5, deferred by choice). Plan, ready to pick up:
  - Public iCloud "Training" calendar → Cloudflare Worker (`/worker`) fetches the ICS (`webcal://`→`https://`), expands RRULE, handles all-day + TZ, returns next ~60 days as JSON. CORS only for the Pages origin. ICS URL is a Worker secret (`wrangler secret put ICAL_URL`), never in the repo or `wrangler.toml`. Title keywords (case-insensitive): `run`→run, `gym|push|pull|legs`→gym, `surf`→surf, `travel|away`→gym pause, else general event. App caches the last result; fails quietly to the weekly template. Worker URL is entered in Settings (browser storage).
  - Worker lives in `/worker` with its own `wrangler.toml` (no secrets), uses `ical.js`, time zone `Africa/Johannesburg` as a Worker var. Calendar events merge into Today and the week view with a calendar badge (a lucide icon, no emoji); `Travel`/`Away` events pause gym like a manual pause.
  - Walk the user through: creating the iPhone "Training" calendar + public link, `wrangler login`, deploy, `wrangler secret put ICAL_URL`, entering the Worker URL in Settings, testing.
- Garmin / Strava run import.
- Optional cross-device sync (e.g. Cloudflare D1 behind the same Worker).
- Next goal blocks after April (chaser-car run speed block, marathon build).
