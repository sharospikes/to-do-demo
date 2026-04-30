import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultUser, getDefaultUserId, withPriority } from "@/lib/tasks";
import { updateTaskSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const { id } = await params;
  const body = await request.json();
  const parsed = updateTaskSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existingTask = await prisma.task.findFirst({ where: { id, userId } });
  if (!existingTask) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const nextTaskState = {
    dueAt: parsed.data.dueAt !== undefined ? (parsed.data.dueAt ? new Date(parsed.data.dueAt) : null) : existingTask.dueAt,
    importance: parsed.data.importance !== undefined ? parsed.data.importance : existingTask.importance,
    effort: parsed.data.effort !== undefined ? parsed.data.effort : existingTask.effort,
    isPinned: parsed.data.isPinned !== undefined ? parsed.data.isPinned : existingTask.isPinned,
    manualPriority: existingTask.manualPriority
  };

  const priority = withPriority(nextTaskState);
  const task = await prisma.task.update({
    where: { id },
    data: {
      title: parsed.data.title ?? existingTask.title,
      category: parsed.data.category ?? existingTask.category,
      notes: parsed.data.notes ?? existingTask.notes,
      dueAt: nextTaskState.dueAt,
      importance: nextTaskState.importance,
      effort: nextTaskState.effort,
      isPinned: nextTaskState.isPinned,
      status: parsed.data.status ?? existingTask.status,
      priorityScore: priority.priorityScore,
      priorityLabel: priority.priorityLabel
    }
  });

  return NextResponse.json({ task });
}
