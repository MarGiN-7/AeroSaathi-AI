import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import { isSnapshotForProfile } from '../src/lib/locationContext.ts';
import { parseCoordinate, validProfile, validSnapshot, validSimulation, validHistory, isText } from './validation.ts';

import {
  fetchLiveAirQuality,
  searchLocations,
} from './airQualityService.ts';

import {
  answerContextualChat,
  generateAiRoutine,
  generateDailyBriefing,
  getActiveModelName,
  interpretSimulationWithAi,
  isAiConfigured,
} from './aiService.ts';

import type {
  AirQualitySnapshot,
  ChatMessage,
  SimulationResult,
  UserProfile,
} from '../src/types/aerosaathi.ts';

const app = express();

// Middleware
app.disable('x-powered-by');
app.use(cors());
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(express.json({ limit: '1mb' }));

// ==========================================
// HEALTH CHECK
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'AeroSaathi AI API',
    aiConfigured: isAiConfigured(),
    model: isAiConfigured()
      ? getActiveModelName()
      : 'rule-based-demo',
    environment: process.env.VERCEL ? 'vercel' : 'local',
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// LOCATION SEARCH
// ==========================================

app.get('/api/geocode', async (req, res) => {
  try {
    const raw = req.query.q;
    if (raw !== undefined && (typeof raw !== 'string' || raw.length > 120)) {
      res.status(400).json({ error: 'Location query must be a string of at most 120 characters.' });
      return;
    }
    const query = (raw || '').trim();

    if (query.length < 2) {
      res.json({ results: [] });
      return;
    }

    const results = await searchLocations(query);

    res.json({ results });
  } catch (err) {
    res.status(502).json({
      error: 'Location search unavailable',
      details:
        'The location provider could not complete this request.',
    });
  }
});

// ==========================================
// LIVE AIR QUALITY
// ==========================================

app.get('/api/air-quality', async (req, res) => {
  try {
    const latitude = parseCoordinate(req.query.lat, 90);
    const longitude = parseCoordinate(req.query.lon, 180);

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({
        error: 'Valid numeric lat and lon query parameters are required.',
      });
      return;
    }

    const locationName =
      typeof req.query.city === 'string'
        ? req.query.city.slice(0, 100)
        : undefined;

    const country =
      typeof req.query.country === 'string'
        ? req.query.country.slice(0, 80)
        : undefined;

    const snapshot = await fetchLiveAirQuality({
      latitude,
      longitude,
      locationName,
      country,
    });

    res.json(snapshot);
  } catch (err) {
    res.status(502).json({
      error: 'Live air quality data provider unreachable',
      details:
        'The environmental provider could not complete this request.',
    });
  }
});

// ==========================================
// AI DAILY ROUTINE
// ==========================================

app.post('/api/ai/routine', async (req, res) => {
  try {
    const { profile, snapshot, focusNote } = (req.body ?? {}) as {
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      focusNote?: string;
    };

    if (!profile || !snapshot || !validProfile(profile) || !validSnapshot(snapshot) || !isSnapshotForProfile(profile, snapshot)) {
      res.status(400).json({
        error: 'profile and snapshot are required.',
      });
      return;
    }

    if (focusNote !== undefined && (typeof focusNote !== 'string' || focusNote.length > 1000)) {
      res.status(400).json({ error: 'focusNote must be a string of at most 1000 characters.' });
      return;
    }

    const plan = await generateAiRoutine(
      profile,
      snapshot,
      focusNote
    );

    res.json(plan);
  } catch (err) {
    console.error('AI routine generation failed');

    res.status(500).json({
      error: 'Failed to generate AI routine',
      details: 'The AI service could not complete this request.',
    });
  }
});

// ==========================================
// WHAT-IF IMPACT INTERPRETATION
// ==========================================

app.post('/api/ai/interpret-simulation', async (req, res) => {
  try {
    const { simulation, profile } = (req.body ?? {}) as {
      simulation?: SimulationResult;
      profile?: UserProfile;
    };

    if (!simulation || !profile || !validSimulation(simulation) || !validProfile(profile)) {
      res.status(400).json({
        error: 'simulation and profile are required.',
      });
      return;
    }

    const result = await interpretSimulationWithAi(
      simulation,
      profile
    );

    res.json(result);
  } catch (err) {
    console.error('Simulation interpretation failed');

    res.status(500).json({
      error: 'Failed to interpret simulation',
      details: 'The AI service could not complete this request.',
    });
  }
});

// ==========================================
// CONTEXT-AWARE AI ASSISTANT
// ==========================================

app.post('/api/ai/chat', async (req, res) => {
  try {
    const {
      question,
      history,
      profile,
      snapshot,
      simulation,
    } = (req.body ?? {}) as {
      question?: string;
      history?: ChatMessage[];
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      simulation?: SimulationResult | null;
    };

    if (
      !isText(question, 6000) || !profile || !snapshot ||
      !validProfile(profile) || !validSnapshot(snapshot) || !isSnapshotForProfile(profile, snapshot) ||
      (history !== undefined && !validHistory(history)) ||
      (simulation != null && !validSimulation(simulation))
    ) {
      res.status(400).json({
        error: 'question, profile, and snapshot are required.',
      });
      return;
    }

    const reply = await answerContextualChat({
      question: question.trim(),
      history: Array.isArray(history) ? history : [],
      profile,
      snapshot,
      simulation,
    });

    res.json(reply);
  } catch (err) {
    console.error('AI assistant request failed');

    res.status(500).json({
      error: 'Assistant reply failed',
      details: 'The AI service could not complete this request.',
    });
  }
});

// ==========================================
// DAILY CLEAN-AIR BRIEFING
// ==========================================

app.post('/api/ai/briefing', async (req, res) => {
  try {
    const { profile, snapshot, simulation } = (req.body ?? {}) as {
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      simulation?: SimulationResult | null;
    };

    if (!profile || !snapshot || !validProfile(profile) || !validSnapshot(snapshot) || !isSnapshotForProfile(profile, snapshot)) {
      res.status(400).json({
        error: 'profile and snapshot are required.',
      });
      return;
    }

    if (simulation != null && !validSimulation(simulation)) {
      res.status(400).json({ error: 'Invalid simulation.' });
      return;
    }
    const briefing = await generateDailyBriefing(
      profile,
      snapshot,
      simulation
    );

    res.json(briefing);
  } catch (err) {
    console.error('Daily briefing generation failed');

    res.status(500).json({
      error: 'Failed to generate briefing',
      details: 'The AI service could not complete this request.',
    });
  }
});

// ==========================================
// UNKNOWN API ROUTES
// ==========================================

app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
  });
});

// Body parser errors are client errors, not server failures. Never expose raw request bodies.
const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request body exceeds the 1 MB limit.' });
    return;
  }
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  res.status(500).json({ error: 'Unexpected server error.' });
};
app.use(handleError);

export default app;
