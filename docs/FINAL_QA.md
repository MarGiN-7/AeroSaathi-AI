# Final QA handoff

Source review changes: safe Markdown rendering, actual data-city identification in AI context, location mismatch workflow, no live label for empty model replies, configurable fallback (defaults to current model), future-only forecast selection, rejection of missing particulate data, explicit illustrative forecast bands, on-demand routine and briefing calls, Express 4 SPA fallback.

Validation: TypeScript transpile-only syntax check of source files. Full dependency installation was blocked by missing npm cache entries in the review environment; build, type checking, runtime and API tests must be performed on the original Windows machine. Existing App.test.tsx requires @testing-library/react (not listed in package.json). Install it with @testing-library/dom if needed. No API key included.

Remaining limitations: city detection uses a finite list of city names; indoor exposure and emission factors, regulatory averaging, Hindi fallback and health guidance require further audit. Public hosting needs access controls/rate limits to protect the API quota. Do not claim a verified official AQI or guaranteed health outcome.

Manual smoke tests: open dashboard and verify location and forecast dates; switch Delhi to Agra through Profile; ask the assistant an Agra question while Delhi is selected; confirm proper Markdown and per-response AI labels; test the simulator controls and separate commute charts; verify mobile, dark mode and Hindi; run npm test, npm run lint, npm run build.
