// Ownership / permission checks for tasks (used by controllers).
import mongoose from "mongoose";
import Task from "../models/Task.js";
import AppError from "./AppError.js";

const idOf = (value) => (value && value._id ? value._id : value)?.toString();

// A user can access a task if they are admin, created it, or it is assigned to them.
export const canAccessTask = (task, user) =>
  user.role === "admin" ||
  idOf(task.createdBy) === user._id.toString() ||
  idOf(task.assignedTo) === user._id.toString();

// Loads a task (404 if missing) and checks permission (403 if not allowed).
export const getTaskOrFail = async (taskId, user) => {
  if (!mongoose.isValidObjectId(taskId)) throw new AppError("Invalid task ID", 400);
  const task = await Task.findById(taskId);
  if (!task) throw new AppError("Task not found", 404);
  if (!canAccessTask(task, user)) throw new AppError("You do not have access to this task", 403);
  return task;
};

export const populateTask = (task) =>
  task.populate([
    { path: "assignedTo", select: "name email role" },
    { path: "createdBy", select: "name email" },
  ]);

export { idOf };
