import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId } from "@/lib/tasks";

export async function GET() {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const [completedToday, overdueOpen] = await Promise.all([
    prisma.task.count({
      where: {
        userId,
        status: TaskStatus.completed,
        completedAt: { gte: start, lt: end }
      }
    }),
    prisma.task.count({
      where: {
        userId,
        status: { not: TaskStatus.completed },
        dueAt: { lt: new Date() }
      }
    })
  ]);

  return NextResponse.json({
    completedToday,
    overdueCount: overdueOpen
  });
}
