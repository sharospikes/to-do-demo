import { TaskStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId } from "@/lib/tasks";

function toDayLabel(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const daysParam = Number(request.nextUrl.searchParams.get("days") ?? "7");
  const days = Number.isFinite(daysParam) ? Math.min(31, Math.max(7, daysParam)) : 7;

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));

  const completed = await prisma.task.findMany({
    where: {
      userId,
      status: TaskStatus.completed,
      completedAt: { gte: start }
    },
    select: { completedAt: true }
  });

  const counts = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    counts.set(toDayLabel(d), 0);
  }

  for (const task of completed) {
    if (!task.completedAt) continue;
    const day = toDayLabel(new Date(task.completedAt));
    if (counts.has(day)) {
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
  }

  const points = Array.from(counts.entries()).map(([day, completedCount]) => ({ day, completedCount }));
  return NextResponse.json({ points, days });
}
