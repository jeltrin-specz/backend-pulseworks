// All Zod validation schemas in one file.
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.email("Enter a valid email").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

const prioritySchema = z.enum(["low", "medium", "high"]);
const statusSchema = z.enum(["pending", "in-progress", "completed"]);

// dueDate may be a date string, empty string, or null
const dueDateSchema = z
  .string()
  .nullable()
  .optional()
  .refine((value) => !value || !isNaN(new Date(value).getTime()), "Invalid due date");

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().max(5000).optional(),
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
  dueDate: dueDateSchema,
  assignedTo: z.string().nullable().optional(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, "Title cannot be empty").max(120).optional(),
  description: z.string().max(5000).optional(),
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
  dueDate: dueDateSchema,
  assignedTo: z.string().nullable().optional(),
});

export const assignTaskSchema = z.object({
  assignedTo: z.string().nullable(),
});

export const updateRoleSchema = z.object({
  role: z.enum(["admin", "member"]),
});

export const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

export const aiSummarySchema = z.object({
  taskId: z.string().min(1, "taskId is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(60),
});
