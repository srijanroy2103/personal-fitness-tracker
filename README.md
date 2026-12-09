# 90-Day Home Strength & 10K Running Tracker

A mobile-first, offline-capable **90-Day (98-Day / 14-Week) Home Strength & 10K Running Tracker** built from `90-Day_Home_Workout_10K_Plan.xlsx` with a 100% free-tier stack (**React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Dexie.js IndexedDB + GitHub Pages**).

## Key Features

- **Today / Command Center (`/#/`)**: Dynamic program day hero (`Day X of 98`, `Starts in X days`, or `Program Complete`), Morning vs. Evening schedule toggle, quick daily log (`Yes / Partial / No`, duration, run km, sleep, energy, weight, `+0.25L` water), collapsible 5-min Warm-Up & Cool-Down checklists, phase-locked strength sets (with Jump Squat unlocking in Phase 3+), Core Finisher Picker (2 from Core Bank), Exercise Form Cue & Mistakes drawer, Spot-Running HIIT weekly cap & Saturday Long Run guardrails, and a persistent floating **Rest & HIIT Interval Timer**.
- **Dashboard & Analytics (`/#/dashboard`)**: All 8 KPI cards, interactive 98-day Consistency Heatmap, 4 theme-aware Recharts visualizations (Weekly Adherence %, Weekly & Cumulative Running Distance, Average Weight Trend, Average Sleep Hours with 7–8h target band), and live 6-Goal Transformation Tracker.
- **98-Day Calendar & Daily Tracker (`/#/tracker`)**: Filter by phase, week, workout type, or completion status, Jump-to-Today, inline status updates, and full modal day editor.
- **14-Week Summary (`/#/weekly`)**: Auto-calculated adherence, running mileage, sparse-aware sleep & weight averages, smart gap-aware weekly weight deltas, and expandable 7-day drilldowns.
- **Training Plans & Exercise Library (`/#/plans`)**: Complete Weekly Split, Phase 1–4 Strength Templates, 14-Week Running Plan (with Week 13 Taper & Week 14 10K Goal Week), and searchable 27-entry Exercise Library.
- **Body Measurements & Progress Vault (`/#/measurements`)**: 8 bi-weekly checkpoints (`Day 0`–`Day 98`) with live deltas vs Day 0 Baseline, multi-metric Recharts trend, local compressed Progress Photo Vault, interactive Before/After Comparison Slider, and How-to-Measure guide.
- **Intelligent Dark Mode (`Light` / `Dark` / `System`)**: Zero-FOUC boot script + WCAG 2.1 AA contrast tokens across all surfaces, badges, and charts.
- **Data Portability & Optional Free Cloud Sync**: Export/Import validated JSON backups, export multi-sheet `.xlsx` workbooks, load/clear demo data, or optionally connect Supabase Free Tier (`supabase/schema.sql`).

---

## Local Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

Re-extract seed data if you update `90-Day_Home_Workout_10K_Plan.xlsx`:

```bash
npm run extract
```

---

## Push to GitHub & Enable GitHub Pages (2 Minutes)

This repository is pre-configured with `.github/workflows/deploy.yml` and `vite.config.ts` (`base: /personal-fitness-tracker/` in CI) plus `HashRouter` so page refreshes never 404.

1. **Push to your GitHub repository (`srijanroy2103/personal-fitness-tracker`)**:
   ```bash
   git init
   git branch -M main
   git remote add origin https://github.com/srijanroy2103/personal-fitness-tracker.git
   git add .
   git commit -m "Build 90-Day Home Strength & 10K Running Tracker"
   git push -u origin main
   ```
2. **Enable GitHub Pages**:
   - Open `https://github.com/srijanroy2103/personal-fitness-tracker/settings/pages`
   - Under **Build and deployment → Source**, select **GitHub Actions**
   - The `Deploy to GitHub Pages` workflow runs automatically on every push to `main` (runs `npm ci`, `npm test`, `npm run build`, and deploys `dist/`).
3. **Access your live app**:
   - Visit `https://srijanroy2103.github.io/personal-fitness-tracker/`
   - On your phone, open in Safari/Chrome and tap **Add to Home Screen** for full offline PWA mode.

---

## Optional Free Cloud Sync (Supabase)

1. Create a free project on [Supabase](https://supabase.com/).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` (or add GitHub Actions repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`) and rebuild.
4. When unset, the app automatically operates in **Local-Only Mode (IndexedDB)**.
