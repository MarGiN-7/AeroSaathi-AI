import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildDemoWinterSmogSnapshot, DEMO_HOUSEHOLD_PROFILE } from '../src/data/demoScenario.ts';

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('@google/genai', () => ({
  GoogleGenAI: class { models = { generateContent }; },
  Type: { OBJECT: 'OBJECT', ARRAY: 'ARRAY', STRING: 'STRING' },
}));
const profile = DEMO_HOUSEHOLD_PROFILE;
const snapshot = buildDemoWinterSmogSnapshot();
const chat = { question: 'Should my child play outside?', history: [], profile, snapshot };

beforeEach(() => {
  vi.resetModules();
  generateContent.mockReset();
  vi.stubEnv('GEMINI_API_KEY', '');
  vi.stubEnv('GEMINI_MODEL', 'test-primary');
  vi.stubEnv('GEMINI_FALLBACK_MODEL', 'test-fallback');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe('Gemini integration and truthful fallback', () => {
  it('does not call provider without a configured key', async () => {
    const service = await import('./aiService.ts');
    const reply = await service.answerContextualChat(chat);
    expect(reply.aiMode).toBe('rule-based-demo');
    expect(generateContent).not.toHaveBeenCalled();
    expect(reply.groundedMetrics).toEqual(expect.arrayContaining([expect.objectContaining({label:'PM2.5'})]));
  });
  it('marks an actual successful provider response as live', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockResolvedValueOnce({text:'Choose indoor play during severe smog.'});
    const service = await import('./aiService.ts');
    expect(await service.answerContextualChat(chat)).toMatchObject({aiMode:'gemini-live',content:'Choose indoor play during severe smog.'});
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('switches to the configured fallback model on a transient 503', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockRejectedValueOnce(new Error('503 UNAVAILABLE')).mockResolvedValueOnce({text:'Use indoor activities.'});
    const service = await import('./aiService.ts');
    const reply = await service.answerContextualChat(chat);
    expect(reply.aiMode).toBe('gemini-live');
    expect(reply.safetyNote).toContain('test-fallback');
    expect(generateContent.mock.calls.map(([request])=>request.model)).toEqual(['test-primary','test-fallback']);
  });
  it('bounds retry attempts and labels exhausted transient failures', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockRejectedValue(new Error('503 UNAVAILABLE'));
    const service = await import('./aiService.ts');
    vi.useFakeTimers();
    const pending = service.answerContextualChat(chat);
    await vi.runAllTimersAsync();
    expect((await pending).aiMode).toBe('rule-based-demo');
    expect(generateContent).toHaveBeenCalledTimes(3);
  });
  it.each(['', '   '])('does not label empty provider output %j as live', async text => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockResolvedValueOnce({text});
    const service = await import('./aiService.ts');
    expect((await service.answerContextualChat(chat)).aiMode).toBe('rule-based-demo');
  });
  it('does not retry non-transient authentication errors', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockRejectedValue(new Error('401 Unauthorized'));
    const service = await import('./aiService.ts');
    expect((await service.answerContextualChat(chat)).aiMode).toBe('rule-based-demo');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('rejects malformed routine JSON and retains the full deterministic plan', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockResolvedValueOnce({text:JSON.stringify({headline:'Malformed',slots:Array(9).fill(null)})});
    const service = await import('./aiService.ts');
    const result = await service.generateAiRoutine(profile,snapshot);
    expect(result.aiMode).toBe('rule-based-demo');expect(result.slots).toHaveLength(9);
  });
  it('rejects a malformed daily briefing instead of labeling it live', async () => {
    vi.stubEnv('GEMINI_API_KEY','test-key-not-a-real-credential');
    generateContent.mockResolvedValueOnce({text:'{"activityChanges":null}'});
    const service = await import('./aiService.ts');
    const result = await service.generateDailyBriefing(profile,snapshot);
    expect(result.aiMode).toBe('rule-based-demo');expect(result.activityChanges.length).toBeGreaterThan(0);
  });
});
