import React, { useEffect, useRef, useState } from 'react';
import { MarkdownContent } from './MarkdownContent';
import { detectLocationMismatch } from '../lib/cityMention';
import { AlertTriangle, Bot, MapPin, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { sendAssistantMessage } from '../lib/api';
import { isSnapshotForProfile } from '../lib/locationContext';
import type {
  AirQualitySnapshot,
  ChatMessage,
  SimulationResult,
  UserProfile,
} from '../types/aerosaathi';

interface AiAssistantProps {
  profile: UserProfile;
  snapshot: AirQualitySnapshot;
  simulation: SimulationResult;
  aiConfigured: boolean;
  onEditProfile: () => void;
}

const STARTER_PROMPTS = [
  'Should my child play outside today?',
  'When should I open my windows?',
  'How can I reduce exposure without buying an expensive air purifier?',
  'Is cycling better than taking a car during today\u2019s smog?',
  'How much CO\u2082 might my family avoid by changing our commute?',
  '\u0915\u094d\u092f\u093e \u0906\u091c \u092c\u091a\u094d\u091a\u094b\u0902 \u0915\u094b \u092c\u093e\u0939\u0930 \u0926\u0947\u0928\u093e \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u0939\u0948? (Hindi)',
];

export const AiAssistant: React.FC<AiAssistantProps> = ({
  profile,
  snapshot,
  simulation,
  aiConfigured,
  onEditProfile,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      timestamp: new Date().toISOString(),

      content:
        profile.language === 'hi'
          ? `\u0928\u092e\u0938\u094d\u0924\u0947! \u092e\u0948\u0902 AeroSaathi AI \u0939\u0942\u0901\u0964 \u092e\u0941\u091d\u0947 **${profile.city}** \u0915\u0940 \u0935\u0930\u094d\u0924\u092e\u093e\u0928 \u0935\u093e\u092f\u0941 \u0917\u0941\u0923\u0935\u0924\u094d\u0924\u093e (CPCB AQI **${snapshot.cpcb.aqi}**), \u0906\u092a\u0915\u0947 \u092a\u0930\u093f\u0935\u093e\u0930 \u0915\u0940 \u0938\u0902\u0930\u091a\u0928\u093e, \u0914\u0930 What-If \u0938\u093f\u092e\u094d\u092f\u0941\u0932\u0947\u091f\u0930 \u0915\u0947 \u092a\u0930\u093f\u0923\u093e\u092e\u094b\u0902 \u0915\u0940 \u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u0939\u0948\u0964 \u0915\u094b\u0908 \u092d\u0940 \u0938\u0935\u093e\u0932 \u092a\u0942\u091b\u0947\u0902\u0964`
          : `Hello! I'm **AeroSaathi AI**. I can use the available **${snapshot.locationName}** data (${snapshot.provenance}) (CPCB AQI **${snapshot.cpcb.aqi}**, PM2.5 **${Math.round(snapshot.pollutants.pm25)} µg/m³**), your household profile, and your What-If simulator outputs.\n\nAsk me anything in English or Hindi about:\n- Outdoor activity safety for your family\n- Window timing and ventilation\n- Zero-cost indoor air quality steps\n- Commute trade-offs (CO₂ vs. exposure)\n- Your simulator results`,
      groundedMetrics: [
        { label: 'Data city', value: snapshot.locationName },
        { label: 'CPCB AQI', value: `${snapshot.cpcb.aqi} (${snapshot.cpcb.category})` },
        { label: 'Lowest Pollution Window', value: snapshot.recommendedWindows.bestWindowLabel },
      ],
      safetyNote: 'Grounded in structured environmental context. Not medical advice.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [locationAlert, setLocationAlert] = useState<{ city: string; question: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
   bottomRef.current?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth' });
  }, [messages, sending]);

  const handleSend = async (textOverride?: string, confirmed = false) => {
    const q = (textOverride ?? input).trim();
    if (!q || sending) return;
    if (!isSnapshotForProfile(profile, snapshot)) {
      setMessages(prev => [...prev, { id: `location-${Date.now()}`, role: 'assistant', timestamp: new Date().toISOString(), content: `Your profile is ${profile.city}, but available data is for ${snapshot.locationName}. Refresh the forecast or select the explicit demo before asking for local advice.` }]);
      return;
    }

    // Check for location mismatch
    const mismatchCity = detectLocationMismatch(q, profile.city);
    if (mismatchCity && !confirmed) {
      setLocationAlert({ city: mismatchCity, question: q });
      return;
    }
    setLocationAlert(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const reply = await sendAssistantMessage({
        question: q,
        history: messages.slice(-6),
        profile,
        snapshot,
        simulation,
      });
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'The assistant API is temporarily unreachable. Please try again or inspect the deterministic dashboard and What-If Lab directly.',
          timestamp: new Date().toISOString(),
          aiMode: 'rule-based-demo',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              {aiConfigured
                ? 'Gemini-configured Context-Aware Assistant'
                : 'Rule-Based Demonstration Assistant (No GEMINI_API_KEY)'}
            </span>
            <h1 className="font-display mt-2 text-2xl font-bold">
              Context-Aware AeroSaathi Assistant
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Supports English &amp; हिन्दी. Grounded in {profile.city} conditions, forecast windows,
              and deterministic simulator calculations. Responses are formatted with Markdown.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface-muted)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Context-grounded responses • Verify important advice
          </div>
        </div>

        {/* Starter Prompts */}
        <div className="mt-4 flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-emerald-500 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {/* Conversation Thread */}
      <section className="flex h-[560px] flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs">
        <div role="log" aria-label="Assistant conversation" aria-live="polite" className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F3D2E] text-emerald-300">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    isUser
                      ? 'bg-[#0F3D2E] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  <MarkdownContent content={msg.content} isUser={isUser} />

                  {msg.groundedMetrics && msg.groundedMetrics.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                      {msg.groundedMetrics.map((m, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                        >
                          {m.label}: <strong className="text-[var(--text-primary)]">{m.value}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.safetyNote && (
                    <div className="mt-1.5 text-[10px] text-[var(--text-secondary)]">
                      <span className={`font-semibold ${msg.aiMode === 'gemini-live' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {msg.aiMode === 'gemini-live' ? '✦ Live Gemini' : msg.aiMode === 'rule-based-demo' ? '⚙ Rule-Based Demo' : 'Context summary'}
                      </span>
                      {' '}• {msg.safetyNote}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface-muted)] text-[var(--text-primary)]">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Bot className="h-4 w-4 animate-pulse text-emerald-600" />
              Grounding answer in environmental context...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Location mismatch alert */}
        {locationAlert && (
          <div className="mx-3 mb-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="flex-1">
                <strong>Location mismatch detected:</strong> Your active profile is set to <strong>{profile.city}</strong>, but your question mentions <strong className="capitalize">{locationAlert.city}</strong>.
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setLocationAlert(null);
                      handleSend(`Give only general advice for this question; do not use ${profile.city} data as data for another city: ${locationAlert.question}`, true);
                    }}
                    className="rounded-lg bg-amber-700 px-2.5 py-1 font-semibold text-white hover:bg-amber-800"
                  >
                    Give general advice without local estimates
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLocationAlert(null);
                      setInput(locationAlert.question);
                      onEditProfile();
                    }}
                    className="rounded-lg border border-amber-500 px-2.5 py-1 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/30"
                  >
                    <MapPin className="inline h-3 w-3 mr-1" />
                    Update location first (via Profile)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in English or Hindi about outdoor play, window timing, indoor hacks, commute..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </section>
    </div>
  );
};
