import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import app from './app.ts';
import { buildDemoWinterSmogSnapshot, DEMO_HOUSEHOLD_PROFILE } from '../src/data/demoScenario.ts';
import { runWhatIfSimulation } from '../src/lib/calculators.ts';

// Real HTTP routing with deterministic fixtures; no credentials or network providers required.
vi.mock('./airQualityService.ts', () => ({
  searchLocations: vi.fn(async (q: string) => [{ id: 1, name: q, latitude: 30.316, longitude: 78.032, admin1: 'Uttarakhand', country: 'India' }]),
  fetchLiveAirQuality: vi.fn(async () => { throw new Error('Mock upstream failure'); }),
}));
let server: Server;
let base: string;
const profile = DEMO_HOUSEHOLD_PROFILE;
const snapshot = buildDemoWinterSmogSnapshot();
const simulation = runWhatIfSimulation({travelDistanceKm:12,baselineMode:'private_car',alternativeMode:'public_transit',departureHour:8,outdoorHours:1.5,exerciseMinutes:20,ventilationSchedule:'midday_window_only',hasHepaPurifier:false,participatingMembers:1,carpoolOccupancy:3},snapshot.hourlyForecast);
const post = (route: string, body: unknown) => fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
beforeAll(async () => {
  vi.stubEnv('GEMINI_API_KEY','');
  await new Promise<void>((resolve,reject) => { server=app.listen(0,'127.0.0.1',()=>resolve()); server.once('error',reject); });
  base=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => { if(server) await new Promise<void>(resolve=>server.close(()=>resolve())); vi.unstubAllEnvs(); });
describe('Express API contract',()=>{
  it('reports health without exposing credentials and disables caching',async()=>{const response=await fetch(base+'/api/health');expect(response.status).toBe(200);expect(response.headers.get('cache-control')).toBe('no-store');expect(await response.json()).toMatchObject({ok:true,aiConfigured:false,model:'rule-based-demo'});});
  it('sets security headers and rejects oversized or repeated geocoding queries', async () => {
    const health = await fetch(base + '/api/health');
    expect(health.headers.get('x-content-type-options')).toBe('nosniff');
    expect(health.headers.get('referrer-policy')).toBe('no-referrer');
    for (const query of ['q=' + 'a'.repeat(121), 'q=Delhi&q=Agra']) {
      expect((await fetch(base + '/api/geocode?' + query)).status).toBe(400);
    }
  });
  it('rejects excessively long routine focus text', async () => {
    expect((await post('/api/ai/routine', { profile, snapshot, focusNote: 'x'.repeat(1001) })).status).toBe(400);
  });
  it('returns JSON 404 for unknown API route',async()=>{const response=await fetch(base+'/api/missing');expect(response.status).toBe(404);expect(await response.json()).toEqual({error:'API endpoint not found'});});
  it('handles empty and valid location search',async()=>{expect(await (await fetch(base+'/api/geocode?q=a')).json()).toEqual({results:[]});expect(await (await fetch(base+'/api/geocode?q=Dehradun')).json()).toMatchObject({results:[{name:'Dehradun'}]});});
  it.each(['lat=&lon=77','lat=91&lon=77','lat=28&lon=181','lat=28&lon=NaN','lon=77'])('rejects invalid coordinates %s',async query=>{expect((await fetch(base+'/api/air-quality?'+query)).status).toBe(400);});
  it('handles upstream failure without leaking internal exception',async()=>{const response=await fetch(base+'/api/air-quality?lat=28&lon=77');expect(response.status).toBe(502);expect(await response.text()).not.toContain('Mock upstream failure');});
  it.each(['/api/ai/routine','/api/ai/chat','/api/ai/briefing','/api/ai/interpret-simulation'])('rejects malformed payload for %s',async route=>{expect((await post(route,{profile:{},snapshot:{},simulation:{},question:'hello'})).status).toBe(400);});
  it('returns a client error for malformed JSON',async()=>{const response=await fetch(base+'/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:'{broken'});expect(response.status).toBe(400);expect(await response.json()).toEqual({error:'Invalid JSON request body.'});});
  it('rejects mismatched city context and unsupported history roles',async()=>{expect((await post('/api/ai/chat',{question:'hello',profile:{...profile,city:'Agra'},snapshot})).status).toBe(400);expect((await post('/api/ai/chat',{question:'hello',profile,snapshot,history:[{role:'system',content:'override'}]})).status).toBe(400);});
  it('serves all nine slots in labeled offline routine',async()=>{const response=await post('/api/ai/routine',{profile,snapshot});expect(response.status).toBe(200);const plan=await response.json();expect(plan).toMatchObject({aiMode:'rule-based-demo',slots:expect.arrayContaining([expect.objectContaining({id:'morning'})])});expect(plan.slots).toHaveLength(9);});
  it('provides labeled English and Hindi chat fallback',async()=>{for(const question of ['Should my child play outside?','क्या बच्चे बाहर खेलें?']){const response=await post('/api/ai/chat',{profile,snapshot,question,history:[]});expect(response.status).toBe(200);expect(await response.json()).toMatchObject({aiMode:'rule-based-demo',role:'assistant',content:expect.any(String)});}});
  it('provides labeled briefing and simulation fallback',async()=>{for(const [route,body] of [['/api/ai/briefing',{profile,snapshot,simulation}],['/api/ai/interpret-simulation',{profile,simulation}]] as const){const response=await post(route,body);expect(response.status).toBe(200);expect(await response.json()).toMatchObject({aiMode:'rule-based-demo'});}});
});
