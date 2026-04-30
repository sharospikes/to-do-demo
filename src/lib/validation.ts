import { PriorityLabel, TaskEffort, TaskStatus } from "@prisma/client";
import { z } from "zod";

export const taskCategories = ["work", "personal", "health", "school", "errands"] as const;
const taskCategorySchema = z.enum(taskCategories);

export const createTaskSchema = z.object({
  title: z.string().min(1),
  category: taskCategorySchema.default("work"),
  notes: z.string().optional(),
  dueAt: z.string().datetime().optional(),
  importance: z.number().int().min(1).max(5).optional(),
  effort: z.nativeEnum(TaskEffort).optional(),
  isPinned: z.boolean().optional()
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  category: taskCategorySchema.optional(),
  notes: z.string().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  importance: z.number().int().min(1).max(5).nullable().optional(),
  effort: z.nativeEnum(TaskEffort).nullable().optional(),
  isPinned: z.boolean().optional(),
  status: z.nativeEnum(TaskStatus).optional()
});

export const snoozeSchema = z.object({
  snoozedUntil: z.string().datetime()
});

export const overridePrioritySchema = z.object({
  manualPriority: z.nativeEnum(PriorityLabel).nullable()
});
