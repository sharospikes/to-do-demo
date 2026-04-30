import { TaskStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createTaskSchema } from "@/lib/validation";
import { ensureDefaultUser, getDefaultUserId, logTaskEvent, MVP_TODAY_LIMIT, todayWhere, withPriority } from "@/lib/tasks";

export async function GET(request: NextRequest) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const view = request.nextUrl.searchParams.get("view") ?? "all";

  if (view === "today") {
    const tasks = await prisma.task.findMany({
      where: todayWhere(userId),
      orderBy: [{ priorityScore: "desc" }, { dueAt: "asc" }, { createdAt: "desc" }],
      take: MVP_TODAY_LIMIT
    });
    return NextResponse.json({ tasks, view: "today" });
  }

  const tasks = await prisma.task.findMany({
    where: { userId, status: { not: TaskStatus.completed } },
    orderBy: [{ createdAt: "desc" }]
  });
  return NextResponse.json({ tasks, view: "all" });
}

export async function POST(request: NextRequest) {
  await ensureDefaultUser();
  const userId = getDefaultUserId();
  const body = await request.json();
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const dueAt = parsed.data.dueAt ? new Date(parsed.data.dueAt) : null;
  const priority = withPriority({
    dueAt,
    importance: parsed.data.importance ?? null,
    effort: parsed.data.effort ?? null,
    isPinned: parsed.data.isPinned ?? false,
    manualPriority: null
  });

  const task = await prisma.task.create({
    data: {
      userId,
      title: parsed.data.title,
      category: parsed.data.category,
      notes: parsed.data.notes,
      dueAt,
      importance: parsed.data.importance,
      effort: parsed.data.effort,
      isPinned: parsed.data.isPinned ?? false,
      status: TaskStatus.open,
      priorityScore: priority.priorityScore,
      priorityLabel: priority.priorityLabel
    }
  });
  await logTaskEvent(task.id, userId, "created");

  return NextResponse.json({ task }, { status: 201 });
}
