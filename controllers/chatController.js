import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getOnlineUserIds } from "../utils/socketStore.js";

// GET /api/chat/online  - ids of users that are online right now
export const getOnlineUsers = asyncHandler(async (req, res) => {
  res.json({ success: true, onlineUserIds: getOnlineUserIds() });
});

// GET /api/chat/unread  - unread message count per sender
export const getUnreadCounts = asyncHandler(async (req, res) => {
  const counts = await Message.aggregate([
    { $match: { receiver: req.user._id, read: false } },
    { $group: { _id: "$sender", count: { $sum: 1 } } },
  ]);
  res.json({ success: true, counts });
});

// PUT /api/chat/:userId/read  - mark messages from that user as read
export const markConversationRead = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) throw new AppError("Invalid user ID", 400);
  await Message.updateMany({ sender: req.params.userId, receiver: req.user._id, read: false }, { read: true });
  res.json({ success: true });
});

// GET /api/chat/:userId  - conversation history between me and another user
export const getHistory = asyncHandler(async (req, res) => {
  const otherId = req.params.userId;
  if (!mongoose.isValidObjectId(otherId)) throw new AppError("Invalid user ID", 400);
  const other = await User.findById(otherId);
  if (!other) throw new AppError("User not found", 404);

  const messages = await Message.find({
    $or: [
      { sender: req.user._id, receiver: otherId },
      { sender: otherId, receiver: req.user._id },
    ],
  })
    .sort({ createdAt: 1 })
    .limit(200);

  // Opening the conversation marks their messages as read
  await Message.updateMany({ sender: otherId, receiver: req.user._id, read: false }, { read: true });

  res.json({ success: true, messages });
});
