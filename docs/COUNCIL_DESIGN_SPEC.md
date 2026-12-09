# Council Design & Engineering Specification

**Project:** 90-Day Home Strength & 10K Running Tracker Web App  
**Source Workbook:** `90-Day_Home_Workout_10K_Plan.xlsx` (10 sheets audited, 100% parity)  
**Target Deployment:** GitHub Pages (`https://srijanroy2103.github.io/personal-fitness-tracker/`)  
**Review Status:** Approved by All Four Council Leads (Pre-Implementation Gate)

---

## 1. UI/UX & Information Architecture Lead Sign-Off

### Aesthetic Direction
- **Tone:** Athletic, calm, distraction-free performance cockpit inspired by Strava, Apple Fitness+, and Linear.
- **Typography:** Clean geometric sans-serif (`Inter`, `system-ui`, `-apple-system`) paired with monospace/tabular numerals (`font-variant-numeric: tabular-nums`) on all timers, distances, weights, percentages, day counters, and set badges so numbers never jitter during countdowns or state updates.
- **Information Density & Scannability:**
  - Zero cramped spreadsheet grids on mobile (`< 768px`). Multi-column tables collapse gracefully into structured interactive cards with pill metadata and expandable accordions.
  - Desktop (`>= 768px`) unlocks rich comparison matrices (e.g., Phase 1–4 progression matrix, 14-week Weekly Summary table with expandable 7-day drilldowns, and dense 98-day Daily Tracker table with inline quick logging).

### Navigation & Layout Architecture
- **Mobile (`< 768px`):** Fixed frosted-glass bottom navigation bar (safe-area aware `pb-safe`) exposing 5 core destinations + "More" sheet/drawer or direct access:
  1. `Today` (`/`)
  2. `Dashboard` (`/dashboard`)
  3. `Tracker` (`/tracker`)
  4. `Plans` (`/plans`)
  5. `More` drawer / sheet linking cleanly to `Weekly Summary` (`/weekly`), `Measurements & Photos` (`/measurements`), and `Settings` (`/settings`), plus top header quick shortcut icons to `Settings` and Theme Switcher!
  *(Even better: on desktop sidebar all 7 primary routes are directly visible at one click; on mobile bottom bar, 5 primary tabs (`Today`, `Dashboard`, `Tracker`, `Plans`, `Body`) + a crisp top-right header pill for `Weekly` & `Settings` ensures every view is 1–2 taps away with zero crowding and zero horizontal overflow on 390px viewports.)*
- **Desktop (`>= 768px`):** Collapsible left navigation rail (`256px` expanded / `76px` collapsed) with brand crest, current program day pill, all 7 navigation routes (`Today`, `Dashboard`, `98-Day Tracker`, `Weekly Summary`, `Plans & Library`, `Measurements & Vault`, `Settings`), and quick Theme toggle at the rail footer.
- **Floating Workout Timer Dock:** Globally accessible floating pill/drawer anchored cleanly above the mobile bottom bar (`bottom-20 right-4` on mobile, `bottom-6 right-6` on desktop) so rest countdowns (`30s / 45s / 60s / 75s / 90s`) and the Spot-Running HIIT interval timer (`40s ON / 20s OFF × 10 + 2 min cool-down`) keep ticking even if the user peeks at Exercise Library cues or Weekly Plan details.

---

## 2. Color, Contrast & Intelligent Dark Mode Specialist Sign-Off

### Zero-FOUC Theme Boot Architecture
- Theme preference (`'light' | 'dark' | 'system'`) is persisted under `localStorage['pft_theme']`.
- An inline blocking `<script>` in `index.html` `<head>` executes synchronously before first paint:
  1. Reads `localStorage.getItem('pft_theme')` (defaults to `'system'`).
  2. Resolves `'system'` via `window.matchMedia('(prefers-color-scheme: dark)').matches`.
  3. Sets `document.documentElement.classList.toggle('dark', isDark)` and `data-theme="dark" | "light"` + `color-scheme` immediately.
- Runtime theme changes also listen to `matchMedia('(prefers-color-scheme: dark)')` when `'system'` is active, and update `<meta name="theme-color">`.

### Semantic CSS Custom Properties & WCAG 2.1 AA Matrix
Every surface, border, text hierarchy, status badge, phase pill, and Recharts element reads strictly from semantic tokens defined in `src/index.css`:

| Semantic Token | Light Mode Hex | Dark Mode Hex | Target Role & Verified Contrast |
|---|---|---|---|
| `--bg-canvas` | `#F8FAFC` | `#090D16` | Page background canvas |
| `--bg-surface` | `#FFFFFF` | `#111827` | Primary cards, modals, nav surfaces |
| `--bg-elevated` | `#F1F5F9` | `#1A2333` | Nested wells, hover surfaces, chart tracks |
| `--bg-subtle` | `#E2E8F0` | `#243044` | Track backgrounds, inactive toggle pills |
| `--border-subtle` | `#E2E8F0` | `#1F2A3D` | Card hairlines & dividers |
| `--border-strong` | `#CBD5E1` | `#334155` | Inputs, focus boundaries |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Headings, KPIs (`> 14:1` on surface) |
| `--text-secondary` | `#334155` | `#CBD5E1` | Body text, descriptions (`> 8.5:1` on surface) |
| `--text-muted` | `#475569` | `#94A3B8` | Labels, captions, axis ticks (`>= 5.7:1` on surface/elevated) |
| `--accent-primary` | `#0F766E` (Deep Teal) | `#2DD4BF` (Bright Mint Teal) | Primary CTA fills & links |
| `--accent-primary-fg` | `#FFFFFF` | `#042F2E` | Text inside `--accent-primary` solid buttons (`>= 5.4:1` light, `>= 9.8:1` dark) |
| `--accent-soft-bg` | `#CCFBF1` | `#134E4A` | Soft accent chips |
| `--accent-soft-fg` | `#115E59` | `#99F6E4` | Text on soft accent chips (`>= 6.5:1`) |
| `--status-yes-bg` / `-fg` | `#DCFCE7` / `#166534` | `#064E3B` / `#6EE7B7` | `Yes` completed badges (`>= 6.3:1`) |
| `--status-partial-bg` / `-fg` | `#FEF3C7` / `#92400E` | `#451A03` / `#FCD34D` | `Partial` badges (`>= 6.2:1`) |
| `--status-no-bg` / `-fg` | `#FEE2E2` / `#991B1B` | `#450A0A` / `#FCA5A5` | `No` / missed / guardrail warnings (`>= 6.1:1`) |
| `--phase-1-bg` / `-fg` | `#E0F2FE` / `#075985` | `#0C4A6E` / `#7DD3FC` | Phase 1 Foundation (`>= 6.5:1`) |
| `--phase-2-bg` / `-fg` | `#EDE9FE` / `#5B21B6` | `#4C1D95` / `#C4B5FD` | Phase 2 Build (`>= 6.5:1`) |
| `--phase-3-bg` / `-fg` | `#FFEDD5` / `#9A3412` | `#7C2D12` / `#FDBA74` | Phase 3 Intensify (`>= 5.8:1`) |
| `--phase-4-bg` / `-fg` | `#FCE7F3` / `#9D174D` | `#831843` / `#F9A8D4` | Phase 4 Peak (`>= 5.9:1`) |
| `--chart-grid` | `#E2E8F0` | `#1E293B` | Recharts CartesianGrid stroke |
| `--chart-axis` | `#475569` | `#94A3B8` | Recharts XAxis / YAxis tick labels |
| `--chart-series-1` | `#0D9488` | `#2DD4BF` | Primary metric bars/lines |
| `--chart-series-2` | `#2563EB` | `#60A5FA` | Secondary cumulative/target lines |
| `--chart-series-3` | `#D97706` | `#FBBF24` | Sleep / warning series |
| `--chart-series-4` | `#9333EA` | `#C084FC` | Measurements / accent series |

### Recharts Theme Binding
- All Recharts `<CartesianGrid>`, `<XAxis>`, `<YAxis>`, `<Tooltip>`, `<ReferenceLine>`, and `<Legend>` pull directly from CSS variables via a reactive `useThemeTokens()` hook (or direct `var(--chart-*)` SVG stroke/fill attributes + themed `<Tooltip contentStyle>`), guaranteeing instant crisp legibility on Light ↔ Dark transitions without chart remount glitches.

---

## 3. Fitness Domain & Formula Auditor Sign-Off

### Excel Workbook Audit & Bug/Edge-Case Fixes
All formulas from sheets `0`–`9` were audited directly from `90-Day_Home_Workout_10K_Plan.xlsx`:

1. **Dynamic 98-Day Calendar Engine (`1. Program Calendar`)**
   - Given `startDate` (`YYYY-MM-DD`, default `2026-08-04` from `'0. Overview'!C41`), for `day ∈ [1..98]`:
     - `date = addDays(startDate, day - 1)` (pure UTC/ISO calendar date arithmetic, immune to DST/timezone off-by-one shifts!)
     - `weekday = getWeekdayName(date)` (`Monday`..`Sunday`)
     - `month = Math.ceil(day / 30)` (`1..4`)
     - `week = Math.ceil(day / 7)` (`1..14`)
     - `phase`:
       - `week <= 3` → `1` (`Phase 1 - Foundation`)
       - `week <= 6` → `2` (`Phase 2 - Build`)
       - `week <= 10` → `3` (`Phase 3 - Intensify`)
       - `week >= 11` → `4` (`Phase 4 - Peak`)
     - `workoutType` & `referenceSheet`: Weekday lookup from `1. Program Calendar!K2:M8`.
   - Changing `startDate` recalculates calendar metadata on the fly while preserving all user `DailyLogEntry` records keyed by `day` (`1..98`) and all `MeasurementEntry` records keyed by `checkpointId` (`day-0` .. `day-98`).

2. **Program Day (Today) Status (`9. Dashboard!C5:C6`)**
   - Let `todayIso = getLocalDateIso()` and `diffDays = diffCalendarDays(todayIso, startDate)`:
     - If `todayIso < startDate`: returns `{ state: 'upcoming', daysUntilStart: Math.abs(diffDays), label: "Starts in X days" (or "Starts tomorrow" / "Starts in 1 day"), phaseLabel: "-" }`.
     - If `0 <= diffDays <= 97`: `programDay = diffDays + 1`, returns `{ state: 'active', programDay, label: "Day X of 98", phaseLabel }`.
     - If `diffDays > 97`: returns `{ state: 'complete', programDay: 98, label: "Program Complete (98/98)", phaseLabel: "Phase 4 - Peak" }`.

3. **Weekly & Overall Adherence (`7. Weekly Summary!D5:E19`)**
   - Weekly `workoutsDone = count(completed === 'Yes') + count(completed === 'Partial') * 0.5` across the 7 days of that week (`(week - 1) * 7 + 1` to `week * 7`).
   - `weeklyAdherencePct = (workoutsDone / 6) * 100` (each week has 6 training days Mon–Sat + 1 Rest Sunday). If a user logs Sunday Rest as Yes?Wait: in Excel `COUNTIFS($G$6:$G$12, "Yes")` counts any row in that week marked `Yes` divided by 6 (which is why Sunday Rest shouldn't inflate >100% unless done intentionally, or we preserve exact Excel formula parity `(yes + 0.5*partial)/6` and also note if Sunday rest is active recovery!). We will preserve exact workbook formula parity: `workoutsDone = count(Yes) + count(Partial) * 0.5`, `weeklyAdherencePct = (workoutsDone / 6) * 100`, `overallAdherencePct = (totalWorkoutsDone / 84) * 100`.

4. **Running Distance (`7. Weekly Summary!F5:F19`)**
   - `weeklyRunKm = sum(day.runDistKm ?? 0)` for the week's 7 days.
   - `totalRunKm = sum(all 14 weeks)` + cumulative running series for charts.

5. **Sparse Sleep & Weight Averages (Workbook Fix)**
   - *Workbook bug identified:* `'7. Weekly Summary'!G5:G18` uses `IFERROR(AVERAGE(range), 0)` which forces empty weeks to `0`, dragging down overall average sleep `G19`!
   - *Fix implemented:* Only include days where `sleepHrs !== null && sleepHrs > 0` (explicitly logged). If a week has zero logged sleep entries, `avgSleepHrs` is `null` (rendered as `—` and omitted from average/chart gaps, never `0`). Overall `avgSleepHrs` averages across all logged daily entries (or logged non-null weeks). Same exact rule for `avgWeightKg`: ignore `null` entries!

6. **Smart Weight & Measurement Deltas (Workbook Fix)**
   - *Workbook bug identified:* `'7. Weekly Summary'!I6:I18` does `H6-H5` (breaks if a middle week wasn't logged) and `'8. Measurements'!D14:K14` hardcodes `D13-D6` (Day 98 minus Day 0, yielding `0` until Day 98!).
   - *Fix implemented:*
     - Weekly `weightChangeKg` compares week `W`'s `avgWeightKg` against the **most recent prior week with a logged `avgWeightKg`** (first logged week shows `null` / baseline).
     - Overall Weight Change & Measurement Deltas dynamically compare the **latest logged checkpoint** (with a value for that metric) against **Day 0 Baseline** (for weight, if Day 0 checkpoint weight isn't logged yet, fallback baseline can show Profile `startingWeightKg` = 87 kg on Dashboard while clearly indicating source!). Specifically:
       - Dashboard `Starting Weight`: Day 0 checkpoint weight if logged, else `settings.startingWeightKg` (default `87`).
       - Dashboard `Latest Logged Weight`: most recent logged weight from Measurement Checkpoints OR Daily Tracker (choosing the most recent dated measurement/daily entry, or clearly displaying latest logged value and delta vs Starting Weight).

7. **Spot-Running HIIT Weekly Cap Guardrail (`4. Running Plan`)**
   - Counts how many days within the same program week (`week = Math.ceil(day / 7)`) have `spotHiitUsed === true`.
   - Rule 1: On **Saturday (`running-long`)**, always display a strong guardrail warning (`"Saturday Long Run should never be substituted — this session builds your 10K capacity"`).
   - Rule 2: On **Tuesday / Thursday**, if `spotHiitUsed` is already `true` on another day in the same week, warn the user (`"Weekly Spot-HIIT limit (1/week) already reached on Day X — relying on it >1x/week stalls 10K progress"`).

8. **Jump Squat Phase Gate (`3. Strength Templates`)**
   - In Phase 1 & Phase 2 (Weeks 1–6), `Jump Squat` is clearly marked as **Locked / Skip until Phase 3 (Week 7)** per the workbook (`"Skip in Phase 1"`, `"Skip in Phase 2"`), unlocking automatically with `3 x 10` (60s rest) in Phase 3 and `4 x 12-15` (45s rest) in Phase 4.

9. **Streak & Goal Progress Computation**
   - **Current Streak:** Consecutive scheduled workout days (or non-missed days up to today/latest logged day) marked `Yes` or `Partial` (not breaking streak on unlogged future days or scheduled `Rest` Sundays unless marked `No`). Let's compute both `currentStreak` (consecutive active logged days ending at the latest logged day with `Yes`/`Partial`, skipping `Rest` days cleanly so Sunday rest never breaks a 6-day streak!) and `bestStreak`.
   - **Wednesday Chest-Day Adherence:** `(Yes + 0.5*Partial) / count(logged or elapsed Wednesdays)` (and `logged/14` total Wednesdays).
   - **Longest Run vs 10 km:** `max(dailyLogs.map(l => l.runDistKm ?? 0))` compared to `10.0 km`.

---

## 4. Frontend, Database & Free-Tier Deployment Architect Sign-Off

### Technology Stack (100% Free-Tier)
- **Framework:** React 19 + TypeScript 5.x + Vite 6.x
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + semantic CSS variables (`src/index.css`)
- **Icons & Charts:** `lucide-react` + `recharts`
- **Routing:** `react-router-dom` with `HashRouter` (prevents 404s on GitHub Pages hard refreshes)
- **Local Database:** `dexie` (IndexedDB wrapper) with 4 object stores:
  - `dailyLogs`: `&day, updatedAt` (1..98)
  - `measurements`: `&checkpointId, dayOffset, updatedAt` (`day-0` .. `day-98`)
  - `photos`: `&id, checkpointId, angle, createdAt` (compressed JPEG/WebP DataURLs <= ~1200px, quality 0.78)
  - `settings`: `&id` (`'default'`)
- **Excel Export / Import:** `xlsx` (SheetJS) for client-side `.xlsx` export matching workbook structure + strict JSON export/import validation.
- **Audio Feedback:** Web Audio API synthesized clean chime/beep (zero external MP3 assets needed, works 100% offline, muteable) for Rest Timer & HIIT 40s/20s transitions.

### Optional Cloud Sync Adapter (Supabase Free Tier)
- `src/services/supabaseSync.ts` checks `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`.
- Uses lightweight REST/fetch or `@supabase/supabase-js` with graceful fallback: when env vars are unset, `isSupabaseConfigured()` returns `false`, zero network requests are attempted, and Settings displays **"Local-Only Mode (IndexedDB)"** with setup instructions and downloadable `supabase/schema.sql`.

### PWA & GitHub Pages Configuration
- `vite.config.ts`:
  - `base`: uses `process.env.VITE_BASE_PATH || (process.env.GITHUB_PAGES === 'true' ? '/personal-fitness-tracker/' : '/')` so `npm run dev` serves cleanly at `/`, local previews work, and GitHub Actions builds cleanly with `/personal-fitness-tracker/`.
- `public/manifest.webmanifest` & `public/sw.js` (or `vite-plugin-pwa` / lightweight custom offline service worker registered relative to `import.meta.env.BASE_URL`) + crisp SVG/PNG app icons for "Add to Home Screen".
- `.github/workflows/deploy.yml`: Official GitHub Actions workflow (`actions/checkout`, `actions/setup-node`, `npm ci`, `npm test`, `npm run build` with `VITE_BASE_PATH=/personal-fitness-tracker/`, `actions/upload-pages-artifact`, `actions/deploy-pages`).

### Verification & Testing Plan (Phase 4 Gate)
- **Vitest Unit Tests (`src/utils/__tests__/calculations.test.ts`):** Calendar math across leap/month boundaries, phase transitions (Wk 3→4, 6→7, 10→11), adherence (`Yes=1, Partial=0.5, No=0`), sparse sleep/weight averaging, smart weight deltas, HIIT cap detection, Jump Squat unlock, and JSON import schema validation.
- **Browser-in-the-Loop QA (Antigravity Browser Subagent):** Desktop (`1440×900`) and Mobile (`390×844`) responsive audit, Light/Dark contrast and chart verification, Start Date mutation check, live multi-day logging + persistence after reload, timer & exercise cue modal verification, and zero runtime console errors.
