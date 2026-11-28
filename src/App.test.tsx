// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App';

beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/health')) {
        return new Response(
          JSON.stringify({ ok: true, aiConfigured: false, model: 'rule-based-demo' }),
          { status: 200 }
        );
      }
      if (url.includes('/api/ai/routine')) {
        return new Response(
          JSON.stringify({
            aiMode: 'rule-based-demo',
            modelLabel: 'Rule-Based Demonstration Mode',
            generatedAt: new Date().toISOString(),
            headline: 'High-Smog Protection Schedule',
            summary: 'Test summary',
            safetyDisclaimer: 'Does not guarantee protection.',
            slots: [
              {
                id: 'morning',
                title: 'Morning Awakening & Prep',
                originalTime: '06:30',
                originalActivity: 'Open windows',
                optimizedTime: '06:45',
                optimizedActivity: 'Keep windows closed',
                whatToDo: 'Delay opening windows',
                whyRelevant: 'Morning inversion peak',
                alternative: 'Damp wiping',
                impactDomain: 'personal_exposure',
                expectedBenefit: 'Lower indoor PM2.5',
                uncertaintyAndSafety: 'Modeled uncertainty',
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('/api/ai/briefing')) {
        return new Response(
          JSON.stringify({
            aiMode: 'rule-based-demo',
            generatedAt: new Date().toISOString(),
            headline: 'New Delhi Daily Smog Briefing',
            conditionsSummary: 'Severe winter smog demo conditions.',
            keyConcern: 'PM2.5 peak during morning and evening inversion.',
            activityChanges: ['Move exercise indoors'],
            familyPrecautions: ['Protect children and elderly'],
            threePracticalActions: ['Run kitchen exhaust', 'Seal gaps', 'Use Metro'],
            commuteRecommendation: 'Prefer Metro or carpool.',
            potentialBenefits: 'Cuts CO2 and exposure proxy.',
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({}), { status: 200 });
    })
  );
});

afterEach(cleanup);

describe('AeroSaathi AI full UI workflow', () => {
  it('focuses onboarding and dismisses it via Escape', () => {
    window.localStorage.clear();
    render(<App />);
    const dialog = screen.getByRole('dialog');
    expect(document.activeElement).toBe(dialog);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: 'Skip to main content' }).getAttribute('href')).toBe('#main-content');
  });
  it('supports Judge Demo onboarding, standard switching, and all sections', async () => {
    window.localStorage.clear();
    render(<App />);

    // 1. Onboarding modal appears on first load -> click 1-Click Judge Demo
    const demoBtn = await screen.findByText(/1-Click Judge Demo/i);
    fireEvent.click(demoBtn);

    // 2. Dashboard displays DEMO SCENARIO and CPCB NAQI
    expect(screen.getByText(/DEMO SCENARIO/i)).toBeTruthy();
    expect(screen.getByText(/Demonstration Scenario Active/i)).toBeTruthy();

    // Toggle CPCB NAQI <-> US EPA
    fireEvent.click(screen.getByRole('button', { name: 'US EPA' }));
    expect(screen.getByText(/Standard: US EPA AQI/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'CPCB NAQI' }));
    expect(screen.getByText(/Standard: India CPCB NAQI/i)).toBeTruthy();

    // 3. Navigate to What-If Impact Lab and test cycling warning + methodology
    fireEvent.click(screen.getByRole('button', { name: /What-If Impact Lab/i }));
    expect(screen.getByRole('heading', { name: /What-If Impact Lab/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Methodology & Assumptions/i }));
    expect(screen.getByText(/Transparent Calculation Basis/i)).toBeTruthy();

    const altSelect = screen.getByLabelText(/Alternative Routine/i) as HTMLSelectElement;
    fireEvent.change(altSelect, { target: { value: 'cycling' } });
    expect(screen.getByText(/active outdoor commuting/i)).toBeTruthy();

    // 4. Navigate to Family Shield and add non-identifying member
    fireEvent.click(screen.getByRole('button', { name: /Family Shield/i }));
    expect(screen.getByText(/Not Medical Advice/i)).toBeTruthy();
    const memberInput = screen.getByPlaceholderText(/Non-identifying label/i);
    fireEvent.change(memberInput, { target: { value: 'Teen Student (15)' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Profile/i }));
    expect(screen.getByText('Teen Student (15)')).toBeTruthy();

    // 5. Navigate to Indoor Air Coach and test Zero-Cost filter + smoke alert
    fireEvent.click(screen.getByRole('button', { name: /Indoor Air Coach/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Zero-Cost' }));
    expect(screen.getByText(/Timed Midday Cross-Ventilation Only/i)).toBeTruthy();
    const smokeCheckbox = screen.getByLabelText(/Incense, candles, or mosquito coils/i);
    fireEvent.click(smokeCheckbox);
    expect(screen.getByText(/Priority Indoor Source Alert/i)).toBeTruthy();

    // 6. Navigate to Clean Commute
    fireEvent.click(screen.getByRole('button', { name: /Clean Commute/i }));
    expect(screen.getByText(/Clean Commute Intelligence/i)).toBeTruthy();

    // 7. Navigate to AI Assistant & Community & Transparency
    fireEvent.click(screen.getByRole('button', { name: /AI Assistant/i }));
    expect(screen.getByText(/Context-Aware AeroSaathi Assistant/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Community & Brief/i }));
    expect(screen.getByText(/Transparent Collective Impact Estimator/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Transparency & Settings/i }));
    expect(screen.getByText(/Documented Transport Emission Factors/i)).toBeTruthy();
  });
});
