import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId } from "@/lib/tasks";

export async function GET() {
  await ensureDefaultUser();
  const userId = getDefaultUserId();

  const grouped = await prisma.task.groupBy({
    by: ["category", "status"],
    where: { userId },
    _count: { _all: true }
  });

  const byCategory = new Map<string, { category: string; open: number; completed: number; snoozed: number; total: number }>();
  for (const row of grouped) {
    const bucket = byCategory.get(row.category) ?? {
      category: row.category,
      open: 0,
      completed: 0,
      snoozed: 0,
      total: 0
    };
    if (row.status === TaskStatus.open) bucket.open = row._count._all;
    if (row.status === TaskStatus.completed) bucket.completed = row._count._all;
    if (row.status === TaskStatus.snoozed) bucket.snoozed = row._count._all;
    bucket.total = bucket.open + bucket.completed + bucket.snoozed;
    byCategory.set(row.category, bucket);
  }

  return NextResponse.json({ points: Array.from(byCategory.values()) });
}
