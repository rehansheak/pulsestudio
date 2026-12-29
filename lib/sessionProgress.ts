// What the app knows about your ear and your practice. It stays on this device.
import type { LabId } from "./labs";
import {
  type SkillScores, type WeeklyCheckRecord,
  LAB_TO_DOMAIN, getDefaultSkillScores, getRecommendedLabs,
} from "./assessment";
import { currentStreak, daysBetween, localDay, nextStreak } from "./days";
import { readKept, writeKept } from "./keep";

export interface LabStats {
  labId: LabId;
  totalSessions: number;
  totalTimeMs: number;
  lastVisit: number;
}

export interface UserSessionData {
  streak: number;
  lastActiveDate: string;
  labStats: Partial<Record<LabId, LabStats>>;
  pretestComplete: boolean;
  skillScores: SkillScores;
  baselineScores: SkillScores | null;
  lastWeeklyCheckDate: string;
  weeklyCheckHistory: WeeklyCheckRecord[];
}

const STORAGE_KEY = "music-lab-progress";

const fresh = (): UserSessionData => ({
  streak: 0,
  lastActiveDate: "",
  labStats: {},
  pretestComplete: false,
  skillScores: getDefaultSkillScores(),
  baselineScores: null,
  lastWeeklyCheckDate: "",
  weeklyCheckHistory: [],
});

function load(): UserSessionData {
  if (typeof window === "undefined") return fresh();
  try {
    const saved = JSON.parse(readKept(STORAGE_KEY) ?? "{}") as Partial<UserSessionData>;
    return { ...fresh(), ...saved, skillScores: { ...getDefaultSkillScores(), ...saved.skillScores } };
  } catch {
    return fresh();
  }
}

const save = (data: UserSessionData) => writeKept(STORAGE_KEY, JSON.stringify(data));

export const clearProgress = () => writeKept(STORAGE_KEY, null);

export function getSessionData(): UserSessionData {
  const data = load();
  return { ...data, streak: currentStreak(data.streak, data.lastActiveDate) };
}

export function recordLabSession(labId: LabId, durationMs: number): void {
  const data = load();
  const today = localDay();
  const old = data.labStats[labId];
  save({
    ...data,
    streak: nextStreak(data.streak, data.lastActiveDate, today),
    lastActiveDate: today,
    labStats: {
      ...data.labStats,
      [labId]: { labId, totalSessions: (old?.totalSessions ?? 0) + 1, totalTimeMs: (old?.totalTimeMs ?? 0) + durationMs, lastVisit: Date.now() },
    },
  });
}

export function savePretestResults(scores: SkillScores): void {
  save({ ...load(), pretestComplete: true, skillScores: scores, baselineScores: scores, lastWeeklyCheckDate: localDay() });
}

export function saveWeeklyCheckResults(scores: SkillScores, record: WeeklyCheckRecord): void {
  const data = load();
  save({ ...data, skillScores: scores, lastWeeklyCheckDate: localDay(), weeklyCheckHistory: [...data.weeklyCheckHistory.slice(-11), record] });
}

/** A lab's listening round nudges the score for its area. */
export function recordLabQuizScore(labId: LabId, quizScore: number): void {
  const data = load();
  const domain = LAB_TO_DOMAIN[labId];
  const score = Math.max(0, Math.min(100, quizScore));
  save({ ...data, skillScores: { ...data.skillScores, [domain]: Math.round(data.skillScores[domain] * 0.7 + score * 0.3) } });
}

export const needsWeeklyCheck = (data: UserSessionData) =>
  data.pretestComplete && (!data.lastWeeklyCheckDate || daysBetween(data.lastWeeklyCheckDate, localDay()) >= 7);

export function labsForYourEar(data: UserSessionData, count = 2): LabId[] {
  const recent = Object.values(data.labStats).sort((a, b) => b.lastVisit - a.lastVisit).slice(0, 4).map((s) => s.labId);
  return getRecommendedLabs(data.skillScores, count, recent);
}
