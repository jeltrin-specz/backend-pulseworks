// Saves a notification in MongoDB and pushes it to the user in real time.
import Notification from "../models/Notification.js";
import { emitToUser } from "./socketStore.js";

export const notifyUser = async (userId, type, message, taskId) => {
  const notification = await Notification.create({ user: userId, type, message, task: taskId });
  emitToUser(userId, "notification:new", notification);
};
