# AeroSaathi AI — Hackathon Pitch Script & Judge Walkthrough

## 3-Minute Hackathon Pitch Script

### 0:00 – 0:35 | The Problem
"Every November and December, millions of families across Delhi-NCR and North India wake up to CPCB AQI above 350. Existing AQI apps only show a scary red number—they don't answer what a parent should do at 7:30 AM: *Should my 8-year-old walk to the school bus? Should I open bedroom windows? Should I cycle to work to cut carbon, or will heavy breathing in winter smog hurt my lungs?* And almost none show affordable steps for households that cannot buy ₹15,000 air purifiers."

### 0:35 – 1:15 | Meet AeroSaathi AI
"AeroSaathi AI—*Breathe smarter. Live cleaner. Act together.*—turns live atmospheric forecasts into personalized, scientifically honest daily action.
In two clicks, a family sets their city, household members, commute, cooking fuel, and budget—or launches our **Delhi Severe Winter Smog Demo** immediately.
Our **Air Intelligence Dashboard** separates CPCB NAQI and US EPA scales cleanly, visualizes 24-to-48-hour PM2.5 uncertainty bands, and highlights the exact cleanest midday window—like 13:00 to 15:00—when boundary-layer inversion lifts."

### 1:15 – 2:00 | Signature Innovation: What-If Impact Lab & AI Routine Optimizer
"What makes AeroSaathi unique is pairing **deterministic environmental math** with **explainable Generative AI**.
In the **AI Daily Planner**, Gemini generates a 9-slot comparison of a family's original vs. optimized schedule—moving workouts indoors, batching errands, and timing ventilation.
In our **What-If Impact Lab**, families test changes in real time: shifting a 12 km solo petrol car commute to Metro + midday window ventilation cuts transport CO₂ by ~57 kg/month while also slashing their daily concentration-time exposure proxy—and crucially, if a user tries cycling during Severe smog, AeroSaathi warns them that zero CO₂ does not mean low lung exposure."

### 2:00 – 2:40 | Family Shield, Indoor Coach & Bilingual Assistant
"**Family Shield** tailors non-diagnostic precautions for children, elderly parents, pregnant individuals, and outdoor workers. **Smart Indoor Air Coach** prioritizes ₹0 actions first—stopping dry sweeping, running kitchen exhaust, eliminating mosquito coils—and explicitly warns against ozone ionizers. And our bilingual **English/Hindi AI Assistant** grounds every answer in live data and deterministic calculator outputs, with a clearly labeled Rule-Based Demo fallback whenever an API key isn't present."

### 2:40 – 3:00 | Impact & Close
"AeroSaathi AI bridges awareness and action with scientific honesty: zero fabricated numbers, full methodology transparency, and actionable guidance for every budget. Breathe smarter. Live cleaner. Act together."

---

## Judge Demonstration Walkthrough (7-Step End-to-End Flow)

1. **Launch & Understand Pollution Situation (`Air Intelligence`)**
   - Click **"1-Click Judge Demo (Delhi Winter Smog)"** inside the onboarding modal (or **Demo** in the sidebar).
   - Observe the explicit `DEMO SCENARIO` badge, CPCB NAQI score, dominant pollutant, weather strip, cleanest midday window (`13:00 – 15:00`), and 24h/48h PM2.5 forecast chart.
   - Toggle `CPCB NAQI` ↔ `US EPA` in the top bar to verify strict scale separation, or click **Switch to Live API** to fetch real Open-Meteo data.
2. **Receive Personalized AI Daily Routine (`AI Daily Planner`)**
   - Navigate to **AI Daily Planner** to inspect the 9-slot **Original vs. Optimized** timeline, exposure vs. emissions badges, uncertainties, and custom regeneration prompt.
3. **Compare Baseline vs. Sustainable Commute (`Clean Commute`)**
   - Open **Clean Commute** and adjust the distance slider. Verify all 7 modes and notice the severe-smog warning on walking/cycling when CPCB AQI > 200.
4. **Simulate Trade-Offs (`What-If Impact Lab`)**
   - Open **What-If Impact Lab**, adjust transport mode, departure hour, ventilation schedule, and HEPA toggle. Observe instant deterministic updates to Exposure Proxy (`µg·h/m³`), CO₂ avoided (daily/monthly/annual), INR cost, time trade-off, and click **Explain Results with AI** + **Methodology & Assumptions**.
5. **Explore Family Precautions (`Family Shield`)**
   - Open **Family Shield** to review the 6 demographic/sensitivity cards, add a non-identifying local profile, and verify medical disclaimers.
6. **Inspect Affordable Indoor Hacks (`Indoor Air Coach`)**
   - Open **Indoor Air Coach**, filter by **Zero-Cost**, toggle the indoor smoke checkbox, and check the ventilation-vs-infiltration guidance and anti-ozone warning.
7. **Generate Shareable Plan & Ask Assistant (`Community & Brief` & `AI Assistant`)**
   - Open **Community & Brief** to view/print/copy the **Daily Smog Briefing Action Card** and test the honest collective impact estimator.
   - Open **AI Assistant**, click a starter prompt (English or Hindi), and verify grounded metric tags and safety framing.
