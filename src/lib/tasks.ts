import { PriorityLabel, Prisma, Task, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculatePriority } from "@/lib/priority";

export const MVP_TODAY_LIMIT = 5;
const DEFAULT_USER_ID = process.env.DEFAULT_USER_ID ?? "00000000-0000-0000-0000-000000000001";

export function getDefaultUserId(): string {
  return DEFAULT_USER_ID;
}

export async function ensureDefaultUser() {
  await prisma.user.upsert({
    where: { id: DEFAULT_USER_ID },
    update: {},
    create: {
      id: DEFAULT_USER_ID,
      email: "demo@smarttodo.local",
      name: "Demo User",
      timezone: "UTC"
    }
  });
}

type TaskFields = Pick<Task, "dueAt" | "importance" | "effort" | "isPinned" | "manualPriority">;

export function withPriority(fields: TaskFields): Pick<Task, "priorityScore" | "priorityLabel"> {
  return calculatePriority({
    dueAt: fields.dueAt,
    importance: fields.importance,
    effort: fields.effort,
    isPinned: fields.isPinned,
    manualPriority: fields.manualPriority
  });
}

export function todayWhere(userId: string): Prisma.TaskWhereInput {
  const now = new Date();
  return {
    userId,
    OR: [{ status: TaskStatus.open }, { status: TaskStatus.snoozed, snoozedUntil: { lte: now } }]
  };
}

export async function recalculateTask(taskId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return null;
  const score = withPriority(task);
  return prisma.task.update({
    where: { id: taskId },
    data: {
      priorityScore: score.priorityScore,
      priorityLabel: score.priorityLabel
    }
  });
}

export async function logTaskEvent(taskId: string, userId: string, eventType: string, metadata?: Prisma.JsonValue) {
  return prisma.taskEvent.create({
    data: {
      taskId,
      userId,
      eventType: eventType as never,
      metadata: metadata ?? Prisma.JsonNull
    }
  });
}

export function normalizeManualPriority(value: PriorityLabel | null | undefined): PriorityLabel | null {
  return value ?? null;
}
