import { TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function runReminderPass() {
  const now = new Date();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const tasks = await prisma.task.findMany({
    where: {
      status: TaskStatus.open,
      priorityLabel: "high",
      dueAt: { gte: now, lte: next24h }
    },
    select: { id: true, title: true, dueAt: true, user: { select: { email: true } } }
  });

  for (const task of tasks) {
    // MVP stub: replace with email or push provider integration.
    console.log(`Reminder queued for ${task.user.email}: ${task.title} due at ${task.dueAt?.toISOString()}`);
  }

  return tasks.length;
}
