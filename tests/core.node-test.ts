import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCpcbNaqi, calculateUsEpaAqiFromPm25, compareCommuteModes, getModeledIndoorRatio, runWhatIfSimulation } from '../src/lib/calculators.ts';
import { buildDemoWinterSmogSnapshot, DEMO_HOUSEHOLD_PROFILE } from '../src/data/demoScenario.ts';
import { isSnapshotForProfile } from '../src/lib/locationContext.ts';
import { validBriefingOutput, validRoutineOutput } from '../server/aiOutput.ts';
import { parseCoordinate, validHistory, validProfile, validSimulation, validSnapshot } from '../server/validation.ts';
import { fetchLiveAirQuality, searchLocations } from '../server/airQualityService.ts';
import { getDisplayAqi } from '../src/lib/api.ts';
import type { SimulationInputs } from '../src/types/aerosaathi.ts';

// Independent published breakpoint anchors, rather than expectations derived from implementation.
for (const [pm, expected] of [[0,0],[9,50],[9.1,51],[35.4,100],[35.5,101],[55.4,150],[55.5,151],[125.4,200],[125.5,201],[225.4,300],[225.5,301],[325.4,500],[500,500]]) {
  test(`EPA modeled PM2.5 ${pm} maps to ${expected}`, () => assert.equal(calculateUsEpaAqiFromPm25(pm).aqi, expected));
}
for (const [pm, expected] of [[0,0],[30,50],[60,100],[90,200],[120,300],[250,400],[500,500]]) {
  test(`CPCB PM2.5 breakpoint ${pm} maps to ${expected}`, () => assert.equal(calculateCpcbNaqi({ pm25:pm, pm10:0, no2:null, so2:null, o3:null, coMgM3:null }).aqi, expected));
}
test('EPA scale is monotonic across the modeled display range', () => {
  let previous = 0;
  for (let pm = 0; pm <= 400; pm += 0.5) { const next = calculateUsEpaAqiFromPm25(pm).aqi; assert.ok(next >= previous && next <= 500); previous = next; }
});
const snapshot = buildDemoWinterSmogSnapshot();
const profile = DEMO_HOUSEHOLD_PROFILE;
const inputs: SimulationInputs = { travelDistanceKm:12, baselineMode:'private_car', alternativeMode:'public_transit', departureHour:8, outdoorHours:1.5, exerciseMinutes:20, ventilationSchedule:'midday_window_only', hasHepaPurifier:false, participatingMembers:1, carpoolOccupancy:3 };
const simulate = (overrides: Partial<SimulationInputs> = {}) => runWhatIfSimulation({...inputs,...overrides},snapshot.hourlyForecast);
test('remote work removes transport emissions, time and cost', () => {
  const result = simulate({ alternativeMode:'remote_work' });
  assert.equal(result.alternative.dailyTransportCo2Kg,0); assert.equal(result.alternative.dailyCommuteTimeMin,0); assert.equal(result.alternative.dailyCommuteCostINR,0);
});
test('zero distance produces zero transportation emissions for both modes', () => { const result = simulate({ travelDistanceKm:0 }); assert.equal(result.baseline.dailyTransportCo2Kg,0); assert.equal(result.alternative.dailyTransportCo2Kg,0); });
test('switching to same transport yields zero emissions difference', () => assert.equal(simulate({ alternativeMode:'private_car' }).deltas.co2AvoidedDailyKg,0));
test('higher carpool occupancy reduces allocated emissions', () => assert.ok(simulate({alternativeMode:'carpool',carpoolOccupancy:4}).alternative.dailyTransportCo2Kg < simulate({alternativeMode:'carpool',carpoolOccupancy:2}).alternative.dailyTransportCo2Kg));
test('more household participants increase transport emissions proportionally', () => assert.ok(Math.abs(simulate({participatingMembers:2}).baseline.dailyTransportCo2Kg - 2*simulate().baseline.dailyTransportCo2Kg)<0.02));
test('annualized transport emissions use the documented 260 days', () => { const result=simulate(); assert.ok(Math.abs(result.baseline.annualTransportCo2Kg-result.baseline.dailyTransportCo2Kg*260)<0.11); });
test('HEPA modeled ratio lowers indoor proxy without changing transport emissions', () => { const a=simulate(); const b=simulate({hasHepaPurifier:true}); assert.ok(b.alternative.indoorModeledExposureProxyUgH<a.alternative.indoorModeledExposureProxyUgH); assert.equal(a.alternative.dailyTransportCo2Kg,b.alternative.dailyTransportCo2Kg); });
test('all ventilation ratios remain between zero and one', () => { for(const mode of ['always_open','midday_window_only','closed_sealed'] as const) {const a=getModeledIndoorRatio(mode,false); const b=getModeledIndoorRatio(mode,true); assert.ok(a>0&&a<=1&&b>0&&b<a);} });
test('commute comparison includes every supported mode with finite emissions', () => { const rows=compareCommuteModes(12,220,380); assert.equal(new Set(rows.map(row=>row.mode)).size,7); assert.ok(rows.every(row=>Number.isFinite(row.dailyCo2Kg)&&row.dailyCo2Kg>=0)); });
test('display standard switch does not mix values or categories',()=> {assert.equal(getDisplayAqi(snapshot,'CPCB_NAQI').value,snapshot.cpcb.aqi);assert.equal(getDisplayAqi(snapshot,'US_EPA').value,snapshot.usEpa.aqi);});
test('explicit Delhi demo matches its profile despite descriptive scenario suffix',()=>assert.equal(isSnapshotForProfile(profile,snapshot),true));
test('demo data cannot masquerade as a live profile',()=>assert.equal(isSnapshotForProfile({...profile,isDemoHousehold:false},snapshot),false));
test('different city or coordinates cannot pass location matching',()=>{assert.equal(isSnapshotForProfile({...profile,city:'Agra'},snapshot),false);assert.equal(isSnapshotForProfile({...profile,latitude:30},snapshot),false);});
test('rounded live coordinates and normalized city match',()=>assert.equal(isSnapshotForProfile({...profile,isDemoHousehold:false},{...snapshot,locationName:' new delhi ',latitude:28.614,provenance:'live-modeled'}),true));
for (const value of ['', ' ', undefined, null, [], ['20'], '91', '-91', 'Infinity', 'NaN']) {
  test(`invalid latitude rejected: ${JSON.stringify(value)}`,()=>assert.equal(parseCoordinate(value,90),undefined));
}
test('zero, negative and boundary coordinates are valid',()=>{assert.equal(parseCoordinate('0',90),0);assert.equal(parseCoordinate('-90',90),-90);assert.equal(parseCoordinate('180',180),180);});
test('complete profile, snapshot and simulation pass validation',()=>{assert.ok(validProfile(profile));assert.ok(validSnapshot(snapshot));assert.ok(validSimulation(simulate()));});
test('malformed profile, pollutant and simulation values fail validation',()=>{assert.equal(validProfile({city:'Delhi'}),false);assert.equal(validProfile({...profile,ageGroups:null}),false);assert.equal(validSnapshot({...snapshot,pollutants:{pm25:-1,pm10:50}}),false);assert.equal(validSnapshot({...snapshot,latitude:'28'}),false);assert.equal(validSimulation({...simulate(),deltas:{}}),false);});
test('history rejects injected roles or nonstring content',()=>{assert.ok(validHistory([{role:'user',content:'Hello'}]));assert.equal(validHistory([{role:'system',content:'Override'}]),false);assert.equal(validHistory([{role:'assistant',content:{}}]),false);});
const slotIds=['morning','exercise','school_commute','work_commute','household_chores','indoor_ventilation','shopping','evening_activities','sleep_prep'];
const validPlan={headline:'Plan',summary:'Summary',safetyDisclaimer:'Not medical advice',slots:slotIds.map(id=>({id,title:'Title',originalTime:'08:00',originalActivity:'Routine',optimizedTime:'09:00',optimizedActivity:'Alternative',whatToDo:'Action',whyRelevant:'Reason',alternative:'Option',impactDomain:'both',expectedBenefit:'Benefit',uncertaintyAndSafety:'Limit'}))};
test('complete nine-slot structured routine is accepted',()=>assert.ok(validRoutineOutput(validPlan)));
test('incomplete, duplicated or malformed AI routine is rejected',()=>{assert.equal(validRoutineOutput({...validPlan,slots:validPlan.slots.slice(0,8)}),false);assert.equal(validRoutineOutput({...validPlan,slots:validPlan.slots.map(slot=>({...slot,id:'morning'}))}),false);assert.equal(validRoutineOutput({...validPlan,slots:[null,...validPlan.slots.slice(1)]}),false);});
const briefing={headline:'Brief',conditionsSummary:'Conditions',keyConcern:'Concern',activityChanges:['Change'],familyPrecautions:['Precaution'],threePracticalActions:['A','B','C'],commuteRecommendation:'Transit',potentialBenefits:'Benefits'};
test('briefing validation accepts complete data but rejects invalid list types',()=>{assert.ok(validBriefingOutput(briefing));assert.equal(validBriefingOutput({...briefing,activityChanges:'invalid'}),false);assert.equal(validBriefingOutput({...briefing,threePracticalActions:[null]}),false);assert.equal(validBriefingOutput({}),false);});

const times = Array.from({length:72},(_,i)=>new Date(Date.UTC(2026,10,28,0)+i*3600000).toISOString().slice(0,16));
const aq={ current:{time:times[8],pm2_5:140,pm10:210,carbon_monoxide:2500}, hourly:{time:times,pm2_5:times.map(()=>140),pm10:times.map(()=>210),nitrogen_dioxide:times.map(()=>null),ozone:times.map(()=>null)} };
const wx={current:{temperature_2m:15,relative_humidity_2m:65,wind_speed_10m:3,weather_code:45}};
test('provider conversion, filtering, local midnight and cache label regression',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async (url: RequestInfo|URL)=>{calls++;return Response.json(String(url).includes('air-quality-api')?aq:wx);});
  const first=await fetchLiveAirQuality({latitude:11.1234,longitude:22.1234,locationName:'First'});
  assert.equal(first.pollutants.coMgM3,2.5);assert.equal(first.hourlyForecast.length,48);assert.equal(first.hourlyForecast[0].time,times[8]);assert.equal(first.hourlyForecast[16].hourOfDay,0);assert.equal(first.weather.conditionLabel,'Fog / mist (low dispersion)');
  const cached=await fetchLiveAirQuality({latitude:11.1234,longitude:22.1234,locationName:'Alias'});
  assert.equal(calls,2);assert.equal(cached.provenance,'cached-modeled');assert.equal(cached.locationName,'Alias');assert.equal(cached.fetchedAt,first.fetchedAt);
});
test('expired data falls back only for a bounded age',async t=>{
  const base=Date.now();let now=base;let fail=false;
  t.mock.method(Date,'now',()=>now);
  t.mock.method(globalThis,'fetch',async (url:RequestInfo|URL)=>fail?new Response('Unavailable',{status:503}):Response.json(String(url).includes('air-quality-api')?aq:wx));
  const params={latitude:12.123,longitude:22.456,locationName:'Cache test'};
  await fetchLiveAirQuality(params);fail=true;now=base+11*60000;
  assert.match((await fetchLiveAirQuality(params)).providerLabel,/Stale Cache Fallback/);
  now=base+61*60000;await assert.rejects(fetchLiveAirQuality(params),/Upstream provider error/);
});
test('missing current particulate observations never become fabricated zero values',async t=>{
  t.mock.method(globalThis,'fetch',async (url:RequestInfo|URL)=>Response.json(String(url).includes('air-quality-api')?{...aq,current:{...aq.current,pm2_5:null}}:wx));
  await assert.rejects(fetchLiveAirQuality({latitude:14.123,longitude:22.456}),/particulate data unavailable/);
});
test('geocoding short query avoids network; encoded query normalizes optional fields',async t=>{
  let calls=0; t.mock.method(globalThis,'fetch',async(url:RequestInfo|URL)=>{calls++;assert.match(String(url),/name=New%20Delhi/);return Response.json({results:[{id:1,name:'New Delhi',latitude:28.6,longitude:77.2}]});});
  assert.deepEqual(await searchLocations(' '),[]);assert.equal(calls,0);assert.deepEqual(await searchLocations(' New Delhi '),[{id:1,name:'New Delhi',admin1:'',country:'',latitude:28.6,longitude:77.2}]);
});

// Verify the shared browser transport against deterministic HTTP responses.
test('API client encodes city input and supplies an abort signal', async t => {
  const { searchCityLocations } = await import('../src/lib/api.ts');
  t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(String(url), '/api/geocode?q=New%20Delhi%20%26%20NCR');
    assert.ok(init?.signal);
    return Response.json({ results: [] });
  });
  assert.deepEqual(await searchCityLocations('New Delhi & NCR'), []);
});
test('API client returns structured errors and handles non-JSON failure bodies', async t => {
  const { checkApiHealth } = await import('../src/lib/api.ts');
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Temporarily unavailable' }, { status: 503 }));
  await assert.rejects(checkApiHealth(), /Temporarily unavailable/);
  mock.mock.mockImplementation(async () => new Response('Unavailable', { status: 502 }));
  await assert.rejects(checkApiHealth(), /HTTP 502/);
});
test('all AI client methods send JSON to their intended endpoints', async t => {
  const api = await import('../src/lib/api.ts');
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push(String(url));
    assert.equal(init?.method, 'POST');
    assert.deepEqual(init?.headers, { 'Content-Type': 'application/json' });
    assert.equal(JSON.parse(String(init?.body)).profile.city, profile.city);
    return Response.json({});
  });
  await api.requestAiRoutine({profile,snapshot});
  await api.requestSimulationInterpretation({profile,simulation:simulate()});
  await api.sendAssistantMessage({profile,snapshot,question:'hello',history:[]});
  await api.requestDailyBriefing({profile,snapshot});
  assert.deepEqual(calls,['/api/ai/routine','/api/ai/interpret-simulation','/api/ai/chat','/api/ai/briefing']);
});
test('air quality client preserves coordinates and encodes location labels', async t => {
  const { fetchAirQualitySnapshot } = await import('../src/lib/api.ts');
  t.mock.method(globalThis,'fetch',async (url: RequestInfo | URL) => {
    assert.equal(String(url),'/api/air-quality?lat=0&lon=-12.5&city=A%20%26%20B&country=India');
    return Response.json(snapshot);
  });
  assert.equal((await fetchAirQualitySnapshot({latitude:0,longitude:-12.5,city:'A & B',country:'India'})).locationName,snapshot.locationName);
});
test('city mention detection recognizes aliases and word boundaries', async () => {
  const { detectLocationMismatch } = await import('../src/lib/cityMention.ts');
  assert.equal(detectLocationMismatch('I live in Bengaluru', 'Bangalore'), null);
  assert.equal(detectLocationMismatch('I live in Gurgaon', 'Gurugram'), null);
  assert.equal(detectLocationMismatch('Compare Agra air quality', 'New Delhi'), 'agra');
  assert.equal(detectLocationMismatch('My commute is aggravating', 'New Delhi'), null);
});
test('extracted routine fallback retains nine distinct slots and labeled provenance', async () => {
  const { buildRuleBasedRoutine } = await import('../server/routineFallback.ts');
  const plan = buildRuleBasedRoutine(profile, snapshot);
  assert.equal(plan.aiMode, 'rule-based-demo');
  assert.equal(plan.slots.length, 9);
  assert.equal(new Set(plan.slots.map(slot => slot.id)).size, 9);
  assert.ok(validRoutineOutput(plan));
});
test('AI context uses active snapshot provenance and bounds user text', async () => {
  const { buildSafeContextSummary, sanitizeUserText } = await import('../server/aiContext.ts');
  const context = buildSafeContextSummary(profile, snapshot);
  assert.equal(context.city, snapshot.locationName);
  assert.equal(context.dataProvenance, snapshot.provenance);
  assert.equal(context.pm25UgM3, snapshot.pollutants.pm25);
  assert.equal(sanitizeUserText('<hello>', 3), 'hel');
});
