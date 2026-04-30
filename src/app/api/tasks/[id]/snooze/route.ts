import { TaskStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId, logTaskEvent } from "@/lib/tasks";
import { snoozeSchema } from "@/lib/validation";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const { id } = await params;
  const body = await request.json();
  const parsed = snoozeSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const updated = await prisma.task.update({
    where: { id },
    data: {
      status: TaskStatus.snoozed,
      snoozedUntil: new Date(parsed.data.snoozedUntil)
    }
  });
  await logTaskEvent(id, userId, "snoozed", { snoozedUntil: parsed.data.snoozedUntil });

  return NextResponse.json({ task: updated });
}
