import mongoose from "mongoose";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { recordActivity } from "../utils/activity.js";
import { notifyUser } from "../utils/notify.js";
import { emitToAll } from "../utils/socketStore.js";
import { cloudinary } from "../config/cloudinary.js";
import { getTaskOrFail, populateTask, idOf } from "../utils/taskAccess.js";

// Make sure the person we assign the task to exists and is active
const checkAssignee = async (assigneeId) => {
  if (!assigneeId) return null;
  if (!mongoose.isValidObjectId(assigneeId)) throw new AppError("Invalid assignee ID", 400);
  const assignee = await User.findById(assigneeId);
  if (!assignee || !assignee.isActive) throw new AppError("Assignee not found or inactive", 400);
  return assignee;
};

// Escape special regex characters so search text cannot become a regex attack
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const priorityRank = { high: 3, medium: 2, low: 1 };

// POST /api/tasks
export const createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, status, dueDate } = req.body;
  let { assignedTo } = req.body;

  // Members can only create tasks for themselves. Only admins assign to others.
  if (req.user.role !== "admin") assignedTo = req.user._id.toString();

  const assignee = await checkAssignee(assignedTo);

  const task = await Task.create({
    title,
    description,
    priority,
    status,
    dueDate: dueDate || undefined,
    assignedTo: assignee ? assignee._id : null,
    createdBy: req.user._id,
  });

  await recordActivity(req, "task-created", `${req.user.name} created task "${task.title}"`, task._id);

  // Tell the assignee (if it is somebody else)
  if (assignee && !assignee._id.equals(req.user._id)) {
    await notifyUser(assignee._id, "task-assigned", `${req.user.name} assigned you "${task.title}"`, task._id);
    await recordActivity(req, "task-assigned", `${req.user.name} assigned "${task.title}" to ${assignee.name}`, task._id);
  }

  await populateTask(task);
  res.status(201).json({ success: true, task });
});

// GET /api/tasks?search=&status=&sortBy=priority|dueDate|createdAt&order=asc|desc
export const getTasks = asyncHandler(async (req, res) => {
  const { search, status, sortBy, order } = req.query;
  const filter = {};

  // Members only see tasks they created or that are assigned to them
  if (req.user.role !== "admin") {
    filter.$or = [{ createdBy: req.user._id }, { assignedTo: req.user._id }];
  }

  // typeof checks stop objects like {$ne: ""} (NoSQL injection)
  if (typeof search === "string" && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: "i" };
  }
  if (typeof status === "string" && ["pending", "in-progress", "completed"].includes(status)) {
    filter.status = status;
  }

  const direction = order === "asc" ? 1 : -1;
  let tasks;

  if (sortBy === "priority") {
    // Priority is text (low/medium/high), so we sort it by rank in JavaScript
    tasks = await Task.find(filter).populate("assignedTo", "name email").populate("createdBy", "name");
    tasks.sort((a, b) => (priorityRank[a.priority] - priorityRank[b.priority]) * direction);
  } else {
    const sortField = sortBy === "dueDate" ? "dueDate" : "createdAt";
    tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name")
      .sort({ [sortField]: direction });
  }

  res.json({ success: true, count: tasks.length, tasks });
});

// GET /api/tasks/assigned/me  - tasks assigned to the logged-in user
export const getMyAssignedTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ assignedTo: req.user._id })
    .populate("createdBy", "name")
    .sort({ dueDate: 1 });
  res.json({ success: true, count: tasks.length, tasks });
});

// GET /api/tasks/:id
export const getTask = asyncHandler(async (req, res) => {
  const task = await getTaskOrFail(req.params.id, req.user);
  await populateTask(task);
  res.json({ success: true, task });
});

// PUT /api/tasks/:id
export const updateTask = asyncHandler(async (req, res) => {
  const task = await getTaskOrFail(req.params.id, req.user);
  const { title, description, priority, status, dueDate, assignedTo } = req.body;
  const isAdmin = req.user.role === "admin";
  const oldStatus = task.status;
  const oldAssignee = idOf(task.assignedTo);

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (priority !== undefined) task.priority = priority;
  if (status !== undefined) task.status = status;
  if (dueDate !== undefined) task.dueDate = dueDate || undefined;

  // Only admins may change who the task is assigned to
  let newAssignee = null;
  if (assignedTo !== undefined) {
    if (!isAdmin && (assignedTo || null)?.toString() !== (oldAssignee || null)) {
      throw new AppError("Only admins can assign tasks to other users", 403);
    }
    if (isAdmin) {
      newAssignee = await checkAssignee(assignedTo);
      task.assignedTo = newAssignee ? newAssignee._id : null;
    }
  }

  await task.save();

  const statusChanged = oldStatus !== task.status;
  await recordActivity(
    req,
    "task-updated",
    statusChanged
      ? `${req.user.name} moved "${task.title}" to ${task.status}`
      : `${req.user.name} updated task "${task.title}"`,
    task._id
  );

  // New assignee notification
  const assigneeChanged = newAssignee && newAssignee._id.toString() !== oldAssignee;
  if (assigneeChanged && !newAssignee._id.equals(req.user._id)) {
    await notifyUser(newAssignee._id, "task-assigned", `${req.user.name} assigned you "${task.title}"`, task._id);
    await recordActivity(req, "task-assigned", `${req.user.name} assigned "${task.title}" to ${newAssignee.name}`, task._id);
  }

  // Tell the other people involved that the task changed
  const toNotify = new Set([idOf(task.assignedTo), idOf(task.createdBy)]);
  toNotify.delete(req.user._id.toString());
  if (assigneeChanged) toNotify.delete(newAssignee._id.toString()); // already notified above
  for (const userId of toNotify) {
    if (!userId) continue;
    await notifyUser(
      userId,
      "task-updated",
      statusChanged
        ? `${req.user.name} changed "${task.title}" to ${task.status}`
        : `${req.user.name} updated "${task.title}"`,
      task._id
    );
  }

  emitToAll("task:changed", { taskId: task._id });
  await populateTask(task);
  res.json({ success: true, task });
});

// PUT /api/tasks/:id/assign  (admin only - protected in the route)
export const assignTask = asyncHandler(async (req, res) => {
  const task = await getTaskOrFail(req.params.id, req.user);
  const assignee = await checkAssignee(req.body.assignedTo);

  task.assignedTo = assignee ? assignee._id : null;
  await task.save();

  if (assignee) {
    await recordActivity(req, "task-assigned", `${req.user.name} assigned "${task.title}" to ${assignee.name}`, task._id);
    if (!assignee._id.equals(req.user._id)) {
      await notifyUser(assignee._id, "task-assigned", `${req.user.name} assigned you "${task.title}"`, task._id);
    }
  } else {
    await recordActivity(req, "task-unassigned", `${req.user.name} unassigned "${task.title}"`, task._id);
  }

  emitToAll("task:changed", { taskId: task._id });
  await populateTask(task);
  res.json({ success: true, task });
});

// DELETE /api/tasks/:id  (admin only - protected in the route)
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await getTaskOrFail(req.params.id, req.user);

  // Remove the file from Cloudinary too
  if (task.attachment?.publicId) {
    try {
      await cloudinary.uploader.destroy(task.attachment.publicId, {
        resource_type: task.attachment.resourceType || "image",
      });
    } catch (error) {
      // Do not block the delete if Cloudinary is unavailable
    }
  }

  await Notification.deleteMany({ task: task._id });
  await task.deleteOne();

  await recordActivity(req, "task-deleted", `${req.user.name} deleted task "${task.title}"`);
  emitToAll("task:changed", { taskId: task._id });
  res.json({ success: true, message: "Task deleted" });
});
