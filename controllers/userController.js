import mongoose from "mongoose";
import User from "../models/User.js";
import Task from "../models/Task.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { recordActivity } from "../utils/activity.js";

const findUserOrFail = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Invalid user ID", 400);
  const user = await User.findById(id);
  if (!user) throw new AppError("User not found", 404);
  return user;
};

// GET /api/users  (admin) - full list
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ success: true, users });
});

// GET /api/users/directory  (any logged-in user) - minimal info for chat and the assign dropdown
export const userDirectory = asyncHandler(async (req, res) => {
  const users = await User.find({ isActive: true }).select("name role").sort({ name: 1 });
  res.json({ success: true, users });
});

// GET /api/users/:id  (admin) - details + tasks assigned to that user
export const getUser = asyncHandler(async (req, res) => {
  const user = await findUserOrFail(req.params.id);
  const tasks = await Task.find({ assignedTo: user._id })
    .populate("createdBy", "name")
    .sort({ createdAt: -1 });
  res.json({ success: true, user, tasks });
});

// PUT /api/users/:id/role  (admin)
export const updateRole = asyncHandler(async (req, res) => {
  const user = await findUserOrFail(req.params.id);
  if (user._id.equals(req.user._id)) {
    throw new AppError("You cannot change your own role", 400);
  }
  user.role = req.body.role;
  await user.save();
  await recordActivity(req, "admin-role-change", `${req.user.name} changed ${user.name}'s role to ${user.role}`);
  res.json({ success: true, user });
});

// PUT /api/users/:id/status  (admin) - activate / deactivate
export const updateStatus = asyncHandler(async (req, res) => {
  const user = await findUserOrFail(req.params.id);
  if (user._id.equals(req.user._id)) {
    throw new AppError("You cannot deactivate your own account", 400);
  }
  user.isActive = req.body.isActive;
  await user.save();
  await recordActivity(
    req,
    "admin-status-change",
    `${req.user.name} ${user.isActive ? "activated" : "deactivated"} ${user.name}`
  );
  res.json({ success: true, user });
});
