import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEMO_HOUSEHOLD_PROFILE,
  buildDemoWinterSmogSnapshot,
} from './data/demoScenario';
import { usePersistentState } from './hooks/usePersistentState';
import {
  checkApiHealth,
  fetchAirQualitySnapshot,
  requestAiRoutine,
  requestDailyBriefing,
} from './lib/api';
import { runWhatIfSimulation } from './lib/calculators';
import { isSnapshotForProfile } from './lib/locationContext';
import type {
  AirQualitySnapshot,
  AppLanguage,
  AppSection,
  AqiStandard,
  CommunityState,
  DailyBriefingData,
  DailyRoutinePlan,
  SimulationInputs,
  UserProfile,
} from './types/aerosaathi';
import { LayoutShell } from './components/LayoutShell';
import { OnboardingModal } from './components/OnboardingModal';
import { AirDashboard } from './components/AirDashboard';
import { RoutinePlanner } from './components/RoutinePlanner';
import { WhatIfLab } from './components/WhatIfLab';
import { FamilyShield } from './components/FamilyShield';
import { IndoorCoach } from './components/IndoorCoach';
import { CleanCommute } from './components/CleanCommute';
import { AiAssistant } from './components/AiAssistant';
import { CommunityAndBriefing } from './components/CommunityAndBriefing';
import { TransparencySettings } from './components/TransparencySettings';

const DEFAULT_COMMUNITY: CommunityState = {
  completedActionIds: ['act-noidle'],
  carpoolDaysPerWeek: 3,
  noIdlingCommitted: true,
  cleanCookingCommitted: false,
  personalDailyCo2SavedKg: 0.45,
  customGoalText: 'Switch 3 morning trips/week to Metro or shared carpool',
  lastUpdated: new Date().toISOString(),
};

export const App: React.FC = () => {
  const [profile, setProfile] = usePersistentState<UserProfile>(
    'aerosaathi_profile_v1',
    DEMO_HOUSEHOLD_PROFILE
  );
  const [standard, setStandard] = usePersistentState<AqiStandard>(
    'aerosaathi_aqi_standard_v1',
    'CPCB_NAQI'
  );
  const [darkMode, setDarkMode] = usePersistentState<boolean>(
    'aerosaathi_dark_v1',
    false
  );
  const [community, setCommunity] = usePersistentState<CommunityState>(
    'aerosaathi_community_v1',
    DEFAULT_COMMUNITY
  );

  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(
    () => !window.localStorage.getItem('aerosaathi_profile_v1')
  );

  const [snapshot, setSnapshot] = useState<AirQualitySnapshot>(() =>
    buildDemoWinterSmogSnapshot()
  );
  const [loadingAq, setLoadingAq] = useState<boolean>(false);
  const [aqError, setAqError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);

  const [routinePlan, setRoutinePlan] = useState<DailyRoutinePlan | null>(null);
  const [loadingRoutine, setLoadingRoutine] = useState<boolean>(false);
  const [briefing, setBriefing] = useState<DailyBriefingData | null>(null);

  const [simInputs, setSimInputs] = useState<SimulationInputs>({
    travelDistanceKm: profile.commuteDistanceKm ?? 12,
    baselineMode: profile.preferredTransport || 'private_car',
    alternativeMode: 'public_transit',
    departureHour: 8,
    outdoorHours: 1.5,
    exerciseMinutes: 20,
    ventilationSchedule: 'midday_window_only',
    hasHepaPurifier: profile.hasAirPurifier,
    participatingMembers: 1,
    carpoolOccupancy: 3,
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // The interface is bilingual; assistive technology must know the selected language.
  useEffect(() => {
    document.documentElement.lang = profile.language;
  }, [profile.language]);

  // Check API health once on mount
  useEffect(() => {
    checkApiHealth()
      .then((h) => setAiConfigured(Boolean(h.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  const requestGeneration = useRef(0);
  const routineGeneration = useRef(0);
  const refreshLiveSnapshot = useCallback(
    async (targetProfile: UserProfile) => {
      const generation = ++requestGeneration.current;
      routineGeneration.current++;
      setRoutinePlan(null);
      setBriefing(null);
      setLoadingRoutine(false);
      setLoadingAq(true);
      setAqError(null);
      try {
        const data = await fetchAirQualitySnapshot({
          latitude: targetProfile.latitude,
          longitude: targetProfile.longitude,
          city: targetProfile.city,
          country: targetProfile.regionLabel,
        });
        if (generation === requestGeneration.current) setSnapshot(data);
      } catch (err) {
        if (generation !== requestGeneration.current) return;
        setAqError(
          err instanceof Error
            ? `${err.message}. Showing clearly labeled demonstration scenario.`
            : 'Unable to reach live Open-Meteo API.'
        );
        setSnapshot(buildDemoWinterSmogSnapshot());
      } finally {
        if (generation === requestGeneration.current) setLoadingAq(false);
      }
    },
    []
  );

  // On initial load, fetch live unless demo household is active
  useEffect(() => {
    if (!profile.isDemoHousehold) {
      refreshLiveSnapshot(profile);
    }
  }, []);

  const simulationResult = useMemo(
    () => runWhatIfSimulation(simInputs, snapshot.hourlyForecast),
    [simInputs, snapshot.hourlyForecast]
  );

  const loadRoutine = useCallback(
    async (focusNote?: string) => {
      if (!isSnapshotForProfile(profile, snapshot)) return;
      const generation = ++routineGeneration.current;
      setLoadingRoutine(true);
      try {
        const plan = await requestAiRoutine({ profile, snapshot, focusNote });
        if (generation === routineGeneration.current) setRoutinePlan(plan);
      } catch {
        // Ignore transient UI error; retry available
      } finally {
        if (generation === routineGeneration.current) setLoadingRoutine(false);
      }
    },
    [profile, snapshot]
  );

  const contextMatches = isSnapshotForProfile(profile, snapshot);
  useEffect(() => {
    if (activeSection === "planner" && !loadingAq && contextMatches) loadRoutine();
  }, [activeSection, loadRoutine, loadingAq, contextMatches]);

  useEffect(() => {
    if (activeSection !== "community" || loadingAq || !contextMatches) return;
    let active = true;
    requestDailyBriefing({ profile, snapshot, simulation: simulationResult })
      .then((value) => { if (active) setBriefing(value); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [activeSection, snapshot, profile, loadingAq, contextMatches]);

  const handleLoadJudgeDemo = () => {
    requestGeneration.current++;
    routineGeneration.current++;
    setLoadingRoutine(false);
    setLoadingAq(false);
    setRoutinePlan(null);
    setBriefing(null);
    setProfile(DEMO_HOUSEHOLD_PROFILE);
    setSimInputs((prev) => ({
      ...prev,
      travelDistanceKm: DEMO_HOUSEHOLD_PROFILE.commuteDistanceKm,
      baselineMode: 'private_car',
      alternativeMode: 'public_transit',
      hasHepaPurifier: false,
    }));
    setAqError(null);
    setSnapshot(buildDemoWinterSmogSnapshot());
    setActiveSection('dashboard');
  };

  const handleSaveProfile = (next: UserProfile, fetchLive: boolean) => {
    routineGeneration.current++;
    setLoadingRoutine(false);
    setRoutinePlan(null);
    setBriefing(null);
    setProfile(next);
    setSimInputs((prev) => ({
      ...prev,
      travelDistanceKm: next.commuteDistanceKm,
      baselineMode: next.preferredTransport,
      hasHepaPurifier: next.hasAirPurifier,
    }));
    if (!fetchLive || next.isDemoHousehold) {
      requestGeneration.current++;
      setLoadingAq(false);
    }
    if (fetchLive && !next.isDemoHousehold) {
      refreshLiveSnapshot(next);
    }
  };

  const handleToggleLanguage = (lang: AppLanguage) => {
    setProfile((prev) => ({ ...prev, language: lang }));
  };

  const handleResetProfile = () => {
    requestGeneration.current++;
    routineGeneration.current++;
    setLoadingRoutine(false);
    setLoadingAq(false);
    setSnapshot(buildDemoWinterSmogSnapshot());
    setRoutinePlan(null);
    setBriefing(null);
    setAqError(null);
    window.localStorage.removeItem('aerosaathi_profile_v1');
    window.localStorage.removeItem('aerosaathi_community_v1');
    setProfile(DEMO_HOUSEHOLD_PROFILE);
    setCommunity(DEFAULT_COMMUNITY);
    setOnboardingOpen(true);
  };

  return (
    <LayoutShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      profile={profile}
      snapshot={snapshot}
      standard={standard}
      onToggleStandard={setStandard}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      onToggleLanguage={handleToggleLanguage}
      onOpenOnboarding={() => setOnboardingOpen(true)}
      onLoadDemoMode={handleLoadJudgeDemo}
      onFetchLive={() => {
        const liveProfile = { ...profile, isDemoHousehold: false };
        setProfile(liveProfile);
        refreshLiveSnapshot(liveProfile);
      }}
      aiConfigured={aiConfigured}
    >
      {activeSection === 'dashboard' && (
        <AirDashboard
          snapshot={snapshot}
          profile={profile}
          standard={standard}
          loading={loadingAq}
          errorMsg={aqError}
          onRefresh={() => {
            const liveProfile = { ...profile, isDemoHousehold: false };
            setProfile(liveProfile);
            refreshLiveSnapshot(liveProfile);
          }}
          onSwitchToDemo={handleLoadJudgeDemo}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'planner' && (
        <RoutinePlanner
          plan={routinePlan}
          loading={loadingRoutine}
          onRegenerate={loadRoutine}
        />
      )}

      {activeSection === 'simulator' && (
        <WhatIfLab
          inputs={simInputs}
          onChangeInputs={setSimInputs}
          result={simulationResult}
          profile={profile}
        />
      )}

      {activeSection === 'family' && (
        <FamilyShield
          profile={profile}
          snapshot={snapshot}
          onUpdateMembers={(members) =>
            setProfile((prev) => ({ ...prev, familyMembers: members }))
          }
        />
      )}

      {activeSection === 'indoor' && (
        <IndoorCoach profile={profile} snapshot={snapshot} />
      )}

      {activeSection === 'commute' && (
        <CleanCommute profile={profile} snapshot={snapshot} />
      )}

      {activeSection === 'assistant' && (
        <AiAssistant
          key={`${profile.city}-${profile.latitude}-${profile.longitude}-${snapshot.locationName}-${profile.language}`}
          profile={profile}
          snapshot={snapshot}
          simulation={simulationResult}
          aiConfigured={aiConfigured}
          onEditProfile={() => setOnboardingOpen(true)}
        />
      )}

      {activeSection === 'community' && (
        <CommunityAndBriefing
          profile={profile}
          snapshot={snapshot}
          simulation={simulationResult}
          community={community}
          onUpdateCommunity={setCommunity}
          briefing={briefing}
          onSetBriefing={setBriefing}
        />
      )}

      {activeSection === 'methodology' && (
        <TransparencySettings
          profile={profile}
          snapshot={snapshot}
          aiConfigured={aiConfigured}
          onResetProfile={handleResetProfile}
          onLoadDemo={handleLoadJudgeDemo}
        />
      )}

      <OnboardingModal
        key={`${profile.city}-${onboardingOpen}`}
        open={onboardingOpen}
        profile={profile}
        onClose={() => setOnboardingOpen(false)}
        onSaveProfile={handleSaveProfile}
        onLoadJudgeDemo={handleLoadJudgeDemo}
      />
    </LayoutShell>
  );
};

export default App;
