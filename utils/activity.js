// One helper used by controllers to:
//  1) write a Winston log line
//  2) save an entry in the workspace activity feed (MongoDB)
//  3) broadcast it in real time
import Activity from "../models/Activity.js";
import logger from "../config/logger.js";
import { emitToAll } from "./socketStore.js";

export const recordActivity = async (req, action, message, taskId = null) => {
  logger.info(message, {
    action,
    user: req.user?._id?.toString(),
    endpoint: `${req.method} ${req.originalUrl}`,
  });

  const entry = await Activity.create({ user: req.user._id, action, message, task: taskId });
  const populated = await entry.populate("user", "name");
  emitToAll("activity:new", populated);
};
