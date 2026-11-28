import type { DailyRoutinePlan, DailyBriefingData } from '../src/types/aerosaathi.ts';
import { isRecord, isText } from './validation.ts';

const slotIds = ['morning', 'exercise', 'school_commute', 'work_commute', 'household_chores', 'indoor_ventilation', 'shopping', 'evening_activities', 'sleep_prep'];
const slotFields = ['title', 'originalTime', 'originalActivity', 'optimizedTime', 'optimizedActivity', 'whatToDo', 'whyRelevant', 'alternative', 'expectedBenefit', 'uncertaintyAndSafety'];

/** Reject malformed provider output rather than marking a partial or invalid plan as live AI. */
export function validRoutineOutput(value: unknown): value is Pick<DailyRoutinePlan, 'headline' | 'summary' | 'safetyDisclaimer' | 'slots'> {
  if (!isRecord(value) || !isText(value.headline) || !isText(value.summary) || !isText(value.safetyDisclaimer)) return false;
  const slots = value.slots;
  if (!Array.isArray(slots) || slots.length !== slotIds.length) return false;
  const ids = new Set<unknown>();
  for (const slot of slots) {
    if (!isRecord(slot) || typeof slot.id !== 'string' || !slotIds.includes(slot.id) || ids.has(slot.id) ||
      !slotFields.every((key) => isText(slot[key])) || !['personal_exposure', 'emissions', 'both'].includes(String(slot.impactDomain))) return false;
    ids.add(slot.id);
  }
  return true;
}

export function validBriefingOutput(value: unknown): value is Omit<DailyBriefingData, 'aiMode' | 'generatedAt'> {
  if (!isRecord(value)) return false;
  return ['headline', 'conditionsSummary', 'keyConcern', 'commuteRecommendation', 'potentialBenefits']
    .every((key) => isText(value[key])) && ['activityChanges', 'familyPrecautions', 'threePracticalActions'].every((key) => {
      const items = value[key];
      return Array.isArray(items) && items.length > 0 && items.length <= 12 && items.every((item) => isText(item));
    });
}
