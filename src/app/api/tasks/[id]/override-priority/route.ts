import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId, logTaskEvent, normalizeManualPriority, withPriority } from "@/lib/tasks";
import { overridePrioritySchema } from "@/lib/validation";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const { id } = await params;
  const body = await request.json();
  const parsed = overridePrioritySchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existingTask = await prisma.task.findFirst({ where: { id, userId } });
  if (!existingTask) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const manualPriority = normalizeManualPriority(parsed.data.manualPriority);
  const priority = withPriority({
    dueAt: existingTask.dueAt,
    importance: existingTask.importance,
    effort: existingTask.effort,
    isPinned: existingTask.isPinned,
    manualPriority
  });

  const task = await prisma.task.update({
    where: { id },
    data: {
      manualPriority,
      priorityScore: priority.priorityScore,
      priorityLabel: priority.priorityLabel
    }
  });
  await logTaskEvent(id, userId, "priority_overridden", { manualPriority });

  return NextResponse.json({ task });
}
