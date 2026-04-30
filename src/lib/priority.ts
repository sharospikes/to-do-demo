import { PriorityLabel, TaskEffort } from "@prisma/client";

const PINNED_BOOST = 25;

type ScoreInput = {
  dueAt?: Date | null;
  importance?: number | null;
  effort?: TaskEffort | null;
  isPinned?: boolean;
  manualPriority?: PriorityLabel | null;
  now?: Date;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function scoreUrgency(dueAt: Date | null | undefined, now: Date): number {
  if (!dueAt) return 0;
  const msUntilDue = dueAt.getTime() - now.getTime();
  const hoursUntilDue = msUntilDue / (1000 * 60 * 60);
  if (hoursUntilDue <= 0) return 50;
  if (hoursUntilDue <= 24) return 45;
  if (hoursUntilDue <= 72) return 35;
  if (hoursUntilDue <= 168) return 20;
  return 10;
}

function scoreImportance(importance: number | null | undefined): number {
  if (!importance) return 0;
  return clamp((importance / 5) * 30, 0, 30);
}

function scoreEffortPenalty(effort: TaskEffort | null | undefined): number {
  if (!effort) return 0;
  if (effort === "large") return -10;
  if (effort === "medium") return -5;
  return 0;
}

function scoreOverdue(dueAt: Date | null | undefined, now: Date): number {
  if (!dueAt) return 0;
  return dueAt.getTime() < now.getTime() ? 20 : 0;
}

function toLabel(score: number): PriorityLabel {
  if (score >= 70) return "high";
  if (score >= 35) return "medium";
  return "low";
}

export function applyManualPriority(score: number, manualPriority: PriorityLabel): number {
  if (manualPriority === "high") return Math.max(score, 80);
  if (manualPriority === "medium") return clamp(score, 40, 69);
  return Math.min(score, 34);
}

export function calculatePriority(input: ScoreInput): { priorityScore: number; priorityLabel: PriorityLabel } {
  const now = input.now ?? new Date();
  let score = 0;
  score += scoreUrgency(input.dueAt, now);
  score += scoreImportance(input.importance);
  score += scoreEffortPenalty(input.effort);
  score += scoreOverdue(input.dueAt, now);

  if (input.isPinned) score += PINNED_BOOST;
  score = clamp(score, 0, 100);

  if (input.manualPriority) {
    score = applyManualPriority(score, input.manualPriority);
    return { priorityScore: score, priorityLabel: input.manualPriority };
  }

  return { priorityScore: score, priorityLabel: toLabel(score) };
}
