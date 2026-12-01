# Legal Matters – shipping disputes & claims

A legal matters app for shipping companies: track claims, charterparty disputes and arbitrations (LMAA, SMA, SCMA, …) with a personal overview per user and commercial reporting for management.

## Features (v0.1)

- **My dashboard** – personal overview per user: key figures, upcoming deadlines, approaching time bars, matters by stage, watchlist and recent activity. Widgets can be switched on/off in Settings.
- **Matters** – list with a *My matters / All matters* toggle, search (reference, vessel, IMO, counterparty, counsel), filters (status, type, forum, business unit, stage, owner), sorting and CSV export.
- **Matter detail** – stage tracker, overview (vessel, contract, counterparty, external counsel), financials (claim, counterclaim, reserve, legal spend vs budget), deadlines with check-off, team, notes/activity log, watchlist.
- **Create / edit matter** – full form including deadlines and team.
- **Commercial dashboard** – exposure (claims against us vs claims we pursue), reserves, legal spend vs budget, opened vs resolved trend, breakdown by business unit, type and forum, top-10 matters. Filter by business unit, period and currency; export report as CSV; data tables for every chart.
- **Settings** (per user) – theme (light/dark/system), accent colour, density, date format, default matters view, reporting currency, deadline horizon, dashboard widgets.
- **Admin** – users & roles (Administrator, Legal counsel, Commercial, Viewer), reference lists (matter types, forums, business units), FX rates, data export/import/reset, audit log.

## Current limitations

- Data is stored in the **browser (localStorage)** and seeded with demo data. Each browser has its own workspace.
- Sign-in is simulated: switch user at the bottom of the sidebar to test the different roles.

Next steps: shared database (e.g. Postgres via Vercel/Neon or Supabase), real sign-in (Microsoft Entra ID / SSO), document attachments, email/calendar reminders for deadlines.

## Development

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
```

## Deploy on Vercel

Import the GitHub repository in Vercel ("Add New → Project"). The framework (Next.js) is detected automatically – no environment variables are needed for this version.

## Tech

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Recharts · lucide-react
