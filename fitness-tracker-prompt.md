# ROLE & MISSION
You are an elite full-stack product engineering team operating inside Google Antigravity.
In this workspace root, I have provided my personal fitness workbook: `90-Day_Home_Workout_10K_Plan.xlsx` (10 sheets: Overview, Program Calendar, Weekly Split, Strength Templates, Running Plan, Exercise Library, Daily Tracker, Weekly Summary, Measurements, Dashboard).

Your mission is to parse EVERY piece of data, schedule rule, exercise progression, form cue, running plan, and formula from `90-Day_Home_Workout_10K_Plan.xlsx` and build a production-grade, mobile-first, offline-capable **90-Day Home Strength & 10K Running Tracker Web App** ready for free hosting on **GitHub Pages** (100% free-tier stack only).

---

# EXECUTION PROTOCOL (STRICT 4-PHASE WORKFLOW)

## PHASE 1: DATA EXTRACTION & FORMULA AUDIT
1. Write and run a script to inspect and extract 100% of the structured data from `90-Day_Home_Workout_10K_Plan.xlsx` into strongly-typed TypeScript seed data modules (`src/data/programData.ts`):
   - Profile summary, 6 goals, Bengaluru running context, default Start Date, and all 8 General Rules (`0. Overview`).
   - Master 98-day calendar logic & weekday-to-workout lookup (`1. Program Calendar`).
   - Weekly Split with Morning (preferred) & Evening (alternate) schedules and durations (`2. Weekly Split`).
   - All Strength Templates across Mon (Full-Body), Wed (Upper Body / Chest focus), Fri (Lower Body / Leg focus), and the Core Exercise Bank — preserving exact Phase 1–4 sets, reps, rest, tempo, and progression cues, including Jump Squat unlocking in Phase 3+ (`3. Strength Templates`).
   - Complete 14-week Running Plan (Tue Intervals, Thu Tempo/Steady, Sat Long Run, weekly km targets, Week 13 taper, Week 14 10K Goal Run), Spot-Running HIIT Substitute rule, and 5 Safety Tips (`4. Running Plan`).
   - All 27 Exercise Library entries (25 exercises + Warm-Up + Cool-Down) with muscles worked, equipment, form cues, and common mistakes (`5. Exercise Library`).
   - Bi-weekly Measurement checkpoints (Day 0, 14, 28, 42, 56, 70, 84, 98) and "How to Measure" guide (`8. Measurements`).
2. Do NOT summarize, truncate, or invent missing exercises. Every single row from the Excel file must be faithfully represented.

## PHASE 2: DESIGN & ENGINEERING COUNCIL VALIDATION (ARTIFACT BEFORE CODE)
Before writing application code, conduct a structured **Council Review** and save the approved blueprint as `docs/COUNCIL_DESIGN_SPEC.md`. Four distinct specialist personas must critique and sign off on the plan:
1. **UI/UX & Information Architecture Lead**:
   - Design an athletic, calm, distraction-free aesthetic (inspired by Strava / Apple Fitness+ / Linear — crisp typography, tabular numbers `tabular-nums`, generous whitespace, clear visual hierarchy).
   - Mobile-first bottom navigation bar on `<768px` + collapsible sidebar on desktop.
   - Zero cluttered spreadsheet tables on mobile: transform rows into scannable interactive cards while offering a clean desktop table view where helpful.
2. **Color, Contrast & Intelligent Dark Mode Specialist**:
   - Architect an **Intelligent Theme System** (`Light` / `Dark` / `Auto System`) stored in `localStorage` with zero flash-of-unstyled-content (inline boot script in `index.html`).
   - Define semantic CSS custom properties (`--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-primary`, plus Phase 1–4 and status tokens).
   - **Intelligent Contrast Rule**: Every foreground text, badge, icon, input, and chart label MUST dynamically adjust against its active background surface to maintain **WCAG 2.1 AA minimum (≥ 4.5:1 for normal text, ≥ 3:1 for large text/UI components)** in BOTH Light and Dark modes. Recharts axes, gridlines, tooltips, and gradients must also bind directly to active theme tokens.
3. **Fitness Domain & Formula Auditor**:
   - Verify exact mathematical parity with the workbook AND fix spreadsheet edge cases:
     - **Dynamic Start Date Engine**: Editing Start Date recalculates all 98 calendar dates (`StartDate + (day - 1)`), weekdays, months (`Math.ceil(day / 30)`), weeks (`Math.ceil(day / 7)`), phases (`Wk 1–3: Phase 1 - Foundation`, `Wk 4–6: Phase 2 - Build`, `Wk 7–10: Phase 3 - Intensify`, `Wk 11–14: Phase 4 - Peak`), weekday-mapped workouts, and all 8 measurement checkpoint dates (`StartDate + offset`) WITHOUT deleting existing logged entries.
     - **Weekly Adherence**: `workoutsDone = count(Yes) + count(Partial) * 0.5`; `weeklyAdherence = (workoutsDone / 6) * 100` (capped/displayed clearly); `overallAdherence = (totalWorkoutsDone / 84) * 100`.
     - **Running Distance**: Sum of daily `runDistKm` per week and cumulative across 98 days.
     - **Sleep & Weight Averages**: Ignore empty/null days (never average unlogged zeros!).
     - **Smart Weight & Measurement Deltas**: Weekly weight change compares each logged week to the prior logged week. Overall weight/measurement change dynamically compares the **latest logged checkpoint** against **Day 0 Baseline** (not an empty Day 98 cell).
     - **Program Day (Today)**: Shows `"Starts in X days"` before Start Date, `"Day X of 98"` during the program, and `"Program Complete (98/98)"` after Day 98.
4. **Frontend, Database & Free-Tier Deployment Architect**:
   - Stack: **React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide React + Dexie.js (IndexedDB)**.
   - **100% Free-Tier Persistence**:
     - Primary: **Dexie.js (IndexedDB)** for instant, offline-first local persistence of daily logs, set-by-set workout completions, measurements, settings, and local progress photos.
     - Optional Free Cloud Sync: Include a cleanly abstracted **Supabase Free Tier** sync adapter (`src/services/supabaseSync.ts`) with SQL schema (`supabase/schema.sql`) and `.env.example`. If Supabase env vars are not set, the app runs seamlessly in Local-Only mode with a subtle status indicator in Settings.
     - Data Portability: One-click **Export JSON**, **Import JSON** (with validation), and **Export to `.xlsx`** (using `xlsx` library).
   - **PWA Ready**: Add `manifest.webmanifest` and service worker caching so I can "Add to Home Screen" on my phone.
   - **GitHub Pages Ready**: Configure Vite `base` dynamically via env/config, use `HashRouter` (or SPA fallback) so refreshes never 404, and include `.github/workflows/deploy.yml` for automatic free deployment to GitHub Pages.

---

## PHASE 3: APPLICATION FEATURES & PAGES TO BUILD

Build these cohesive, interconnected views:

1. **Today / Command Center (`/`)**:
   - Dynamic Hero Card: Current Program Day (`Day X / 98`), Current Phase badge, Today's Date, Today's Assigned Workout, and **Morning vs. Evening Option toggle** (showing exact time window and notes from `2. Weekly Split`).
   - Quick-Log Action Bar: Mark today `Yes / Partial / No`, log Duration, Run Distance (km), Sleep (hrs), Energy (1–5), Weight (kg), Water (L with `+0.25L` quick-tap buttons), and Notes.
   - Today's Interactive Workout View:
     - Collapsible **5-min Warm-Up** & **5-min Cool-Down** checklists.
     - If Strength Day (Mon/Wed/Fri): Interactive exercise cards showing ONLY the current Phase's sets/reps/rest/tempo, checkboxes per set, a **"View Form Cue & Mistakes"** drawer linked to the Exercise Library, and a **Core Finisher Picker** (choose 2 from the Core Bank).
     - If Running Day (Tue/Thu/Sat): Current week's exact running prescription, **Spot-Running HIIT Substitute toggle** (automatically warns if already used once this week; displays a strong guardrail warning on Saturday Long Runs), plus Bengaluru running safety tips.
     - **Built-In Floating Timer**: Rest countdown timer (preset 30s / 45s / 60s / 75s / 90s) + Interval HIIT Timer (`40s ON / 20s OFF × 10` with audio beep/visual cue).
   - Live Mini-KPI Strip: Current Streak, Weekly Adherence %, Total km Run, 10K Goal Progress Bar.

2. **Dashboard & Analytics (`/dashboard`)**:
   - All 8 Dashboard KPI cards from `9. Dashboard` + interactive **98-Day Consistency Heatmap** (color-coded Yes / Partial / No / Rest / Upcoming).
   - 4 Interactive Theme-Aware Charts (Recharts):
     1. Weekly Adherence % (Bar Chart with 80% target reference line)
     2. Weekly & Cumulative Running Distance (Composed Bar/Line Chart vs. weekly plan target)
     3. Average Weight Trend (Line Chart with smooth trend)
     4. Average Sleep Hours per Week (Area/Line Chart with 7–8h target band)
   - Interactive **6-Goal Tracker** (auto-computes real status where possible, e.g., Wednesday chest-day adherence %, longest run vs. 10 km, waist delta, Phase 4 completion).

3. **98-Day Calendar & Daily Tracker (`/tracker`)**:
   - Filterable by Phase, Week, Workout Type, or Status (`Yes` / `Partial` / `No` / `Unlogged`).
   - Inline quick-edit or modal log editor for any Day 1–98, with instant recalculation across the entire app.
   - Jump-to-Today button.

4. **Weekly Summary (`/weekly`)**:
   - Full 14-week breakdown table/cards matching `7. Weekly Summary` + Total/Overall summary footer.
   - Clicking any week expands the 7 daily logs for that week.

5. **Training Plans & Exercise Library (`/plans`)**:
   - Sub-tabs for **Weekly Split**, **Strength Templates** (with Phase 1–4 progression matrix highlighting the user's current phase), **14-Week Running Plan** (highlighting current week and 10K Goal Week), and **Searchable Exercise Library** (filter by Muscle Group or Equipment, showing Form Cues & Common Mistakes).

6. **Body Measurements & Progress Vault (`/measurements`)**:
   - All 8 bi-weekly checkpoints (Day 0 to Day 98) with auto-calculated dates and live Delta badges (`-cm` / `+cm`) from Baseline.
   - Multi-metric Body Measurements Trend Chart (Waist, Chest, Arms, Thighs).
   - **Private Local Progress Photo Vault**: Upload Front/Side/Back photos stored locally in IndexedDB (compressed client-side) + interactive **Before/After Side-by-Side Comparison Slider**.
   - Built-in "How to Measure" reference guide.

7. **Settings & Program Setup (`/settings`)**:
   - **Editable Program Start Date** (with live preview of new End Date and confirmation).
   - Editable Profile (Starting Weight, Target Weight, Daily Water Goal, Sleep Goal, Preferred Time Morning/Evening).
   - Intelligent Dark Mode switcher (`Light` / `Dark` / `System`).
   - Data Management: Load Sample Demo Data (for testing), Clear Demo Data, Export JSON, Import JSON, Export `.xlsx`, and optional Supabase Sync setup guide.

---

## PHASE 4: AUTONOMOUS QA TESTING & VERIFICATION (BY ANTIGRAVITY)
After building, do NOT stop until you have autonomously tested and verified the app yourself:

1. **Automated Unit Tests (Vitest)**:
   - Write and run unit tests (`src/utils/__tests__/calculations.test.ts`) verifying:
     - Start Date recalculation across all 98 days, leap/month boundaries, phase boundaries (Week 3→4, 6→7, 10→11), and measurement checkpoint dates.
     - Adherence math (`Yes = 1`, `Partial = 0.5`, `No = 0`, divided by 6 weekly and 84 total).
     - Sparse weight/sleep averages (ensuring unlogged days are never treated as `0`).
     - Spot-Running HIIT weekly cap detection.
2. **Browser-in-the-Loop QA Testing (Antigravity Browser Subagent)**:
   - Start the Vite dev server and open the running app in your browser agent.
   - Execute and verify ALL of the following end-to-end flows:
     - **Desktop (1440×900) & Mobile (390×844)** responsiveness — check for zero horizontal overflow, readable typography, and working mobile bottom nav.
     - **Intelligent Dark Mode Audit**: Toggle Light → Dark → Light across Dashboard, Today, Tracker, and Charts. Inspect computed colors and verify text/background contrast, chart legibility, and persistence after page reload.
     - **Start Date Mutation Test**: Change Start Date in Settings, verify Day 1–98 dates and Measurement checkpoint dates update everywhere.
     - **Live Logging & Math Propagation**: Log 3 days (`Yes`, `Partial`, `No`) with Run Distance, Sleep, Weight, and Water; navigate to Weekly Summary and Dashboard and verify every KPI and chart updates accurately and persists across a full browser refresh.
     - **Timer & Exercise Drawer**: Open an exercise form cue modal and run/pause/reset the rest timer.
     - **Export & Build Check**: Verify `npm run build` succeeds with zero TypeScript or bundler errors, and zero uncaught runtime console errors exist during browser testing.
3. **Final Deliverables**:
   - Save a `docs/QA_VERIFICATION_REPORT.md` documenting all test results, council checks, contrast verification, and any fixes made.
   - Provide clear step-by-step instructions in `README.md` on how to push to GitHub and enable GitHub Pages in 2 minutes.