import Task from "../models/Task.js";
import Activity from "../models/Activity.js";
import asyncHandler from "../utils/asyncHandler.js";

// The filter decides which tasks the user is allowed to see
const taskScope = (user) =>
  user.role === "admin" ? {} : { $or: [{ createdBy: user._id }, { assignedTo: user._id }] };

// GET /api/dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const scope = taskScope(req.user);

  const [total, pending, inProgress, completed] = await Promise.all([
    Task.countDocuments(scope),
    Task.countDocuments({ ...scope, status: "pending" }),
    Task.countDocuments({ ...scope, status: "in-progress" }),
    Task.countDocuments({ ...scope, status: "completed" }),
  ]);

  const recentlyCreated = await Task.find(scope)
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("assignedTo", "name");

  const recentlyUpdated = await Task.find(scope)
    .sort({ updatedAt: -1 })
    .limit(5)
    .populate("assignedTo", "name");

  res.json({
    success: true,
    scope: req.user.role === "admin" ? "workspace" : "personal",
    stats: { total, pending, inProgress, completed },
    recentlyCreated,
    recentlyUpdated,
  });
});

// GET /api/activity  - workspace activity feed
export const getActivityFeed = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role !== "admin") {
    // Members see their own actions and activity on tasks they can access
    const myTaskIds = await Task.find(taskScope(req.user)).distinct("_id");
    filter = { $or: [{ user: req.user._id }, { task: { $in: myTaskIds } }] };
  }
  const activities = await Activity.find(filter)
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("user", "name");
  res.json({ success: true, activities });
});
