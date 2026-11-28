import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fetchLiveAirQuality, searchLocations } from './airQualityService.ts';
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
const PORT = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'AeroSaathi AI API',
    aiConfigured: isAiConfigured(),
    model: isAiConfigured() ? getActiveModelName() : 'rule-based-demo',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/geocode', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (query.length < 2) {
      res.json({ results: [] });
      return;
    }
    const results = await searchLocations(query);
    res.json({ results });
  } catch (err) {
    res.status(502).json({
      error: 'Location search unavailable',
      details: err instanceof Error ? err.message : 'Unknown geocoding error',
    });
  }
});

app.get('/api/air-quality', async (req, res) => {
  try {
    const latitude = Number(req.query.lat);
    const longitude = Number(req.query.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      res.status(400).json({ error: 'Valid numeric lat and lon query parameters are required.' });
      return;
    }
    const locationName =
      typeof req.query.city === 'string' ? req.query.city.slice(0, 100) : undefined;
    const country =
      typeof req.query.country === 'string' ? req.query.country.slice(0, 80) : undefined;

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
      details: err instanceof Error ? err.message : 'Unknown upstream error',
    });
  }
});

app.post('/api/ai/routine', async (req, res) => {
  try {
    const { profile, snapshot, focusNote } = req.body as {
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      focusNote?: string;
    };
    if (!profile || !snapshot) {
      res.status(400).json({ error: 'profile and snapshot are required.' });
      return;
    }
    const plan = await generateAiRoutine(profile, snapshot, focusNote);
    res.json(plan);
  } catch (err) {
    res.status(500).json({
      error: 'Failed to generate AI routine',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/ai/interpret-simulation', async (req, res) => {
  try {
    const { simulation, profile } = req.body as {
      simulation?: SimulationResult;
      profile?: UserProfile;
    };
    if (!simulation || !profile) {
      res.status(400).json({ error: 'simulation and profile are required.' });
      return;
    }
    const result = await interpretSimulationWithAi(simulation, profile);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Failed to interpret simulation',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { question, history, profile, snapshot, simulation } = req.body as {
      question?: string;
      history?: ChatMessage[];
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      simulation?: SimulationResult | null;
    };
    if (!question || !profile || !snapshot) {
      res.status(400).json({ error: 'question, profile, and snapshot are required.' });
      return;
    }
    const reply = await answerContextualChat({
      question,
      history: Array.isArray(history) ? history : [],
      profile,
      snapshot,
      simulation,
    });
    res.json(reply);
  } catch (err) {
    res.status(500).json({
      error: 'Assistant reply failed',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/ai/briefing', async (req, res) => {
  try {
    const { profile, snapshot, simulation } = req.body as {
      profile?: UserProfile;
      snapshot?: AirQualitySnapshot;
      simulation?: SimulationResult | null;
    };
    if (!profile || !snapshot) {
      res.status(400).json({ error: 'profile and snapshot are required.' });
      return;
    }
    const briefing = await generateDailyBriefing(profile, snapshot, simulation);
    res.json(briefing);
  } catch (err) {
    res.status(500).json({
      error: 'Failed to generate briefing',
      details: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

// Serve built production bundle if present
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    `[AeroSaathi API] Listening on http://localhost:${PORT} | AI mode: ${
      isAiConfigured() ? `Gemini (${getActiveModelName()})` : 'Rule-Based Demo'
    }`
  );
});
