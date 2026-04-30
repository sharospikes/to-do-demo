import { TaskStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId, logTaskEvent } from "@/lib/tasks";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const { id } = await params;

  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const updated = await prisma.task.update({
    where: { id },
    data: {
      status: TaskStatus.completed,
      completedAt: new Date()
    }
  });
  await logTaskEvent(id, userId, "completed");

  return NextResponse.json({ task: updated });
}
