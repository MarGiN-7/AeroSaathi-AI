import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import app from './app.ts';
import { getActiveModelName, isAiConfigured } from './aiService.ts';

// The API app is independently importable for tests and serverless execution.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 8787);
  const distDir = path.resolve(process.cwd(), 'dist');
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) {
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => res.sendFile(indexFile));
  }
  app.listen(port, () => {
    console.log(`[AeroSaathi API] Listening on http://localhost:${port} | AI mode: ${isAiConfigured() ? `Gemini (${getActiveModelName()})` : 'Rule-Based Demo'}`);
  });
}

export default app;
