# Second-attempt engineering and QA notes

## Baseline

The user-provided first evaluation reported 93.94/100, with Testing 79 and Code Quality 86. This update targets actual regressions, test coverage and maintainability. No claim is made about the next evaluation score.

## Changes

- Separate Express API routing from local server startup; retain the same Vercel bundle entry point.
- Validate request coordinates and essential runtime JSON fields; return JSON errors for malformed requests and unknown endpoints; avoid returning internal upstream exception details. This is structural validation, not independent authentication of client-provided environmental context.
- Validate generated nine-slot routine and briefing structures before labeling outputs as live Gemini; preserve labeled fallback on malformed or empty results.
- Centralize profile/snapshot matching, explicitly allow the correct Delhi demo, reject mismatched data, and avoid older location or routine requests overwriting newer state.
- Bound the forecast cache to 128 entries; reject stale cache older than one hour, preserve fetch timestamps, and preserve the requesting location label. Fix local-midnight handling and reject invalid particulate readings.
- Correct the EPA 2024 PM2.5 interpolation anchors, including 225.5–325.4 µg/m³ for the displayed hazardous band. The app caps at AQI 500 and labels hourly modeled inputs as distinct from regulatory daily AQI. Reference: https://aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html
- Improve ventilation and privacy wording. No design overhaul or new production dependencies.
- Add automated core regression, HTTP integration, mocked Gemini success/failure tests, and CI verification. Limit outgoing chat history to the six previous messages instead of duplicating the current question.

## Verification evidence and limitations

- **56/56 core regression tests passed** in Node.js 22.16.0 in the review environment after transpiling project-owned TypeScript modules to temporary CommonJS JavaScript with TypeScript. This executes the actual new core suite with Node's test runner, not the complete npm/Vitest workflow.
- The attached CORE_TEST_REPORT.txt is the real Node output, including a coverage report for the temporary compiled core modules. It does not establish UI/backend-wide coverage.
- The complete Vitest suite, full-project TypeScript checks, Vite production build, esbuild backend bundling, HTTP integration and mocked SDK tests must be executed on the user's machine. Exact npm dependencies could not be installed in the review environment; do not represent those tests as passed before running them.
- Live Gemini, public deployment, accessibility and mobile behavior require browser verification. The existing assumptions about emissions and indoor exposure remain modeled approximations. Public AI endpoints lack distributed rate limiting.

## Before the second submission

1. Back up the current project and leave production untouched until verification passes.
2. Extract the patch at project root. Preserve private `.env` / `.env.local` files locally. Do not include them in shared archives.
3. Run `npm ci`, `npm run verify`, and `npm audit`. If any test or build fails, resolve it before deploying.
4. Run `npm run test:core:coverage` if desired to inspect locally measured core coverage.
5. Run `npm start`; confirm dashboard, demo chat/routine/briefing, real city switch, actual Gemini response, simulator and mobile navigation. Test `/api/health` after `vercel --prod`.
6. Stage changed source, tests, docs, CI and regenerated `api/index.js`, check the staged names and never stage secrets. Commit and push. Verify public links and organizer policy on retaining highest vs latest score before consuming another attempt.
