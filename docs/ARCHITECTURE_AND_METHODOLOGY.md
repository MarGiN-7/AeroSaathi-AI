# Architecture, Data Sources & Methodology

## System Architecture

```mermaid
flowchart LR
  User["User Browser (React + Vite + Tailwind)"] -->|"/api/*"| Express["Express Backend (Node.js)"]
  Express -->|"Weather & Hourly AQ"| OpenMeteo["Open-Meteo AQ, Weather & Geocode APIs"]
  Express -->|"Structured Prompts + Guardrails"| Gemini["Google Gemini API (@google/genai)"]
  User -->|"Deterministic Calculations"| Calc["src/lib/calculators.ts"]
  User -->|"Local Preferences"| Storage["localStorage + PWA Shell"]
```

### Security & Secret Handling
- `GEMINI_API_KEY` is read exclusively inside `server/aiService.ts` via `dotenv` and never bundled into `dist/` or sent to the client.
- User profile text and custom focus inputs are sanitized and wrapped inside `<untrusted_context>` delimiters with explicit instructions forbidding prompt-injection execution.

---

## Data Sources & AQI Standards

1. **Open-Meteo Air Quality API** (`https://air-quality-api.open-meteo.com/v1/air-quality`)
   - Variables: `pm2_5`, `pm10`, `nitrogen_dioxide`, `sulphur_dioxide`, `carbon_monoxide`, `ozone` (`µg/m³`).
   - Unit conversion: Open-Meteo `carbon_monoxide` (`µg/m³`) is divided by `1000` to obtain `mg/m³` before applying CPCB CO breakpoints.
2. **Open-Meteo Weather Forecast API** (`https://api.open-meteo.com/v1/forecast`)
   - Variables: `temperature_2m` (°C), `relative_humidity_2m` (%), `wind_speed_10m` (km/h), `weather_code`.
3. **Open-Meteo Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search`)
   - Supports manual global city selection alongside optional browser geolocation.

### Independent AQI Scales (Never Mixed)
- **India CPCB NAQI:** Linear segmented interpolation across `PM2.5`, `PM10`, `NO₂`, `O₃`, `CO` (`mg/m³`), and `SO₂` using official CPCB category thresholds (0–50 Good, 51–100 Satisfactory, 101–200 Moderately Polluted, 201–300 Poor, 301–400 Very Poor, 401–500 Severe). Overall AQI = $\max(I_p)$.
- **US EPA AQI (2024 PM2.5 revision):** Computed separately from truncated PM2.5 (`0–9.0` Good, `9.1–35.4` Moderate, `35.5–55.4` USG, `55.5–125.4` Unhealthy, `125.5–225.4` Very Unhealthy, `225.5+` Hazardous).

---

## Deterministic Calculation Methods (`src/lib/calculators.ts`)

### 1. Simplified Exposure Proxy (`µg·h/m³`)
$$\text{Outdoor Proxy} = (\text{PM}_{2.5,\text{commute}} \times M_{\text{mode}} \times F_{\text{exertion}} \times t_{\text{commute}}) + (\text{PM}_{2.5,\text{day}} \times t_{\text{outdoor}})$$
- Clearly labeled as an **ambient concentration-time proxy**, not a clinical inhaled dose.
- Indoor modeled exposure uses disclosed infiltration ratios (`0.72` always open, `0.45` midday clean window only, `0.34` sealed; multiplied by `0.42` when HEPA filtration is enabled).

### 2. Transport CO₂ Emissions
$$\text{Daily CO}_2 = 2 \times d_{\text{one-way}} \times EF_{\text{mode}} \times N_{\text{members}}$$
- **Emission Factors (`kg CO₂ / passenger-km`):**
  - Walking / Cycling / Remote Work: `0.000`
  - Metro / Intra-city CNG & Electric Bus: `0.022` (blended WRI India Metro ~0.028 & Bus ~0.0151)
  - Electric 2W / EV Cab: `0.028` (Indian grid mix lifecycle estimate)
  - Private Petrol Car (Solo): `0.130` (India GHG Program / WRI India)
  - Carpool: `0.130 / occupancy`
- Monthly projections multiply by `22` working commute days; annual projections multiply by `260`.
- **Scope Boundary:** Individual CO₂ reductions lower greenhouse gas emissions and marginal tailpipe pollutants, and **never** imply an equivalent 1:1 drop in citywide AQI.

---

## Provenance & Demo Differentiation

Every environmental card and AI panel explicitly shows one of:
- `LIVE MODELED DATA` — fresh Open-Meteo fetch with timestamp
- `CACHED FORECAST` — 10-minute server cache or stale fallback if upstream times out
- `DEMO SCENARIO` — realistic North India November winter inversion profile (`buildDemoWinterSmogSnapshot`)
- `Live Gemini (gemini-2.5-flash)` vs. `Rule-Based Demonstration Mode`
