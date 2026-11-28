import React, { useState } from 'react';
import {
  Activity,
  Bot,
  CalendarClock,
  CarFront,
  FlaskConical,
  Home,
  Info,
  Leaf,
  Menu,
  Moon,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import type {
  AirQualitySnapshot,
  AppLanguage,
  AppSection,
  AqiStandard,
  UserProfile,
} from '../types/aerosaathi';

interface LayoutShellProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  standard: AqiStandard;
  onToggleStandard: (std: AqiStandard) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onToggleLanguage: (lang: AppLanguage) => void;
  onOpenOnboarding: () => void;
  onLoadDemoMode: () => void;
  onFetchLive: () => void;
  aiConfigured: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppSection;
  labelEn: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}> = [
  { id: 'dashboard', labelEn: 'Air Intelligence', labelHi: 'वायु डैशबोर्ड', icon: Activity },
  { id: 'planner', labelEn: 'AI Daily Planner', labelHi: 'दैनिक योजना', icon: CalendarClock },
  { id: 'simulator', labelEn: 'What-If Impact Lab', labelHi: 'इम्पैक्ट लैब', icon: FlaskConical, badge: 'Core' },
  { id: 'family', labelEn: 'Family Shield', labelHi: 'परिवार सुरक्षा', icon: ShieldAlert },
  { id: 'indoor', labelEn: 'Indoor Air Coach', labelHi: 'इनडोर कोच', icon: Home },
  { id: 'commute', labelEn: 'Clean Commute', labelHi: 'स्वच्छ सफर', icon: CarFront },
  { id: 'assistant', labelEn: 'AI Assistant', labelHi: 'AI सहायक', icon: Bot },
  { id: 'community', labelEn: 'Community & Brief', labelHi: 'समुदाय और सार', icon: Users },
  { id: 'methodology', labelEn: 'Transparency & Settings', labelHi: 'पारदर्शिता व सेटिंग्स', icon: Info },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeSection,
  onSelectSection,
  profile,
  snapshot,
  standard,
  onToggleStandard,
  darkMode,
  onToggleDarkMode,
  onToggleLanguage,
  onOpenOnboarding,
  onLoadDemoMode,
  onFetchLive,
  aiConfigured,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isHi = profile.language === 'hi';

  const provenanceBadge =
    snapshot.provenance === 'demo-scenario'
      ? {
          text: isHi ? 'डेमो परिदृश्य (दिल्ली स्मॉग)' : 'DEMO SCENARIO',
          cls: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
        }
      : snapshot.provenance === 'cached-modeled'
      ? {
          text: 'CACHED FORECAST',
          cls: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700',
        }
      : {
          text: 'LIVE MODELED DATA',
          cls: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700',
        };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D2E] text-emerald-300 shadow-sm">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              AeroSaathi AI
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Breathe smarter. Live cleaner.
            </div>
          </div>
        </div>

        <nav className="mt-5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  setMobileOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#0F3D2E] text-white shadow-sm dark:bg-emerald-700'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{isHi ? item.labelHi : item.labelEn}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? 'bg-emerald-400/20 text-emerald-100'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
        <div className="rounded-xl bg-[var(--bg-surface-muted)] p-3 text-xs">
          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
            <span>{profile.city}</span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {profile.householdSize} {isHi ? 'सदस्य' : 'members'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            AI: {aiConfigured ? 'Gemini configured' : 'Rule-Based Demo Mode'}
          </p>
          <div className="mt-2.5 flex gap-1.5">
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Profile
            </button>
            <button
              type="button"
              onClick={onLoadDemoMode}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-700"
            >
              <Sparkles className="h-3 w-3" />
              Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:p-3 focus:text-black">Skip to main content</a>
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-surface)] shadow-xl">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${provenanceBadge.cls}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {provenanceBadge.text}
              </span>
              {snapshot.provenance === 'demo-scenario' ? (
                <button
                  type="button"
                  onClick={onFetchLive}
                  className="text-xs font-medium text-emerald-700 underline decoration-emerald-500/50 underline-offset-2 hover:text-emerald-800 dark:text-emerald-300"
                >
                  Switch to Live API
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onLoadDemoMode}
                  className="text-xs font-medium text-amber-700 underline decoration-amber-500/50 underline-offset-2 hover:text-amber-800 dark:text-amber-300"
                >
                  Load Winter Smog Demo
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-xs"
                role="group"
                aria-label="AQI Standard selector"
              >
                <button
                  type="button"
                  onClick={() => onToggleStandard('CPCB_NAQI')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    standard === 'CPCB_NAQI'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  CPCB NAQI
                </button>
                <button
                  type="button"
                  onClick={() => onToggleStandard('US_EPA')}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    standard === 'US_EPA'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  US EPA
                </button>
              </div>

              <button
                type="button"
                onClick={() => onToggleLanguage(profile.language === 'en' ? 'hi' : 'en')}
                aria-label="Toggle language between English and Hindi"
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                {profile.language === 'en' ? 'EN / हिं' : 'हिं / EN'}
              </button>

              <button
                type="button"
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};
