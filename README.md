# AeroSaathi AI

**Tagline:** *Breathe smarter. Live cleaner. Act together.*

AeroSaathi AI is a GenAI-powered urban air quality and winter smog assistant that transforms complex environmental data into personalized, explainable, everyday decisions for families, commuters, and communities—with particular relevance to Indian cities facing severe winter smog and full global extensibility.

**Live demo:** https://aerosaathi-ai-one.vercel.app

---

## Five Core Questions Answered

1. **How polluted is my environment right now?** — Live Open-Meteo atmospheric & weather intelligence (with separate CPCB NAQI and US EPA AQI scales) plus an explicitly labeled severe winter smog demonstration mode.
2. **How might pollution affect my family and daily activities?** — Family Shield guidance across 6 demographic/sensitivity groups without collecting identifying medical records.
3. **What should I do differently today?** — AI Daily Routine Optimizer generating a 9-slot Original vs. Optimized schedule aligned with hourly PM2.5 dips.
4. **What sustainable alternatives are practical for my lifestyle and budget?** — Clean Commute Intelligence (7 transport modes) and Smart Indoor Air Coach (Zero-Cost, Low-Cost, Long-Term).
5. **What measurable difference could these choices make?** — Deterministic **What-If Impact Lab** comparing concentration-time exposure proxies, transport CO₂ avoided, indicative INR cost, and time trade-offs, paired with AI explanation.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Framer Motion, Recharts
- **Backend:** Node.js, Express (`server/app.ts`, with local startup in `server/index.ts`) keeping `GEMINI_API_KEY` strictly server-side
- **Generative AI:** Google Gemini API via `@google/genai` (`gemini-3.5-flash-lite`) with structured JSON outputs + transparent Rule-Based Demonstration fallback when no key is set
- **Environmental Data:** Open-Meteo Air Quality API, Open-Meteo Weather Forecast API, Open-Meteo Geocoding API
- **Testing:** Vitest (UI workflow, environmental calculators, real HTTP API contracts and mocked Gemini failure modes) plus a dependency-free Node regression suite in `tests/core.node-test.ts`
- **Offline / PWA:** `public/manifest.json` + `public/sw.js` + local browser persistence (`localStorage`)

---

## Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional for Live Gemini AI)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` to add your Gemini API key if desired:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=8787
```
> **Note:** If `GEMINI_API_KEY` is omitted, AeroSaathi AI automatically operates in clearly labeled **Rule-Based Demonstration Mode** and never disguises templated responses as live LLM output.

### 3. Run in Development
```bash
npm run dev
```
- Frontend Vite dev server: `http://localhost:5173`
- Backend Express API server: `http://localhost:8787` (proxied automatically via `/api`)

### 4. Run Tests, Typecheck & Production Build
```bash
npm run verify
```

### 5. Production Start / Deployment
After `npm run build`, Express serves both `/api/*` and the compiled `dist/` frontend from a single process:
```bash
npm start
```
For the existing Vercel project, the React frontend is served from `dist/` and the Express backend from the bundled `api/index.js`. Node.js 24 is recommended for this locked dependency set. Never commit `.env` or `.env.local`.

```bash
npm run verify
vercel --prod
```

`npm run verify` runs TypeScript checking, the full test suite, the Vite build and `npm run build:api`. Always regenerate `api/index.js` after backend changes, then commit it with the source. The production Gemini environment variables are managed separately in Vercel. Verify `/api/health` and a real assistant response after deployment; configuration alone is not proof of a successful generation.

### Test strategy

- `npm test`: Vitest plus the Node regression suite. No live provider calls or API credentials are needed by the automated tests.
- `npm run test:core:coverage`: optional native Node coverage for the core regression suite, not a whole-application coverage measurement.
- CI runs `npm ci`, the verification script and an npm dependency audit on pushes and pull requests.
- See [second-attempt QA notes](./docs/SECOND_ATTEMPT_QA.md) for the verification record and remaining checks.

---

## Documentation Index

- [Architecture, Data Sources & Methodology](./docs/ARCHITECTURE_AND_METHODOLOGY.md)
- [3-Minute Hackathon Pitch & Judge Walkthrough](./docs/HACKATHON_PITCH_AND_DEMO.md)

---

## Innovation & Social Impact Summary

- **Separates Exposure from Emissions:** Unlike generic AQI apps or carbon calculators, AeroSaathi explicitly distinguishes *personal PM2.5 exposure* from *greenhouse gas CO₂ savings*—warning users when a zero-CO₂ option (like morning cycling during CPCB AQI 350+) increases inhalation risk.
- **Zero-Cost First Equity:** Indoor Air Coach prioritizes ₹0 interventions (ventilation decisions based on indoor and outdoor conditions, wet mopping, kitchen exhaust, stopping indoor incense/coils) before paid hardware.
- **Deterministic Math + Explainable AI:** Quantitative claims come from auditable formulas and published India GHG Program (WRI India) / CPCB breakpoints, while Gemini handles personalization, bilingual English/Hindi communication, and trade-off explanation.

---

## Known Limitations

- Open-Meteo provides modeled atmospheric grid concentrations rather than hyper-local street-corner regulatory monitors; hourly modeled AQI-like values are not official regulatory daily AQI; US EPA display is capped at 500.
- Exposure proxy (`µg·h/m³`) represents ambient concentration × duration × mode multiplier and is **not** a clinical estimate of inhaled or lung-deposited dose.
- Indoor infiltration factors are modeled assumptions unless paired with physical indoor air sensors.
- Commute comparisons are scenario estimates using urban speed benchmarks rather than live GPS traffic routing.
- AeroSaathi AI provides general environmental guidance only and never diagnoses conditions or replaces medical care.

- Public AI endpoints remain subject to Gemini quota and are not authenticated or distributed-rate-limited. Client-supplied contexts are structurally validated, not independently authenticated observations. Do not submit identifying or sensitive information.
