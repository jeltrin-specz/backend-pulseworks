// Socket.IO: authentication, online status and private messages.
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import logger from "../config/logger.js";
import { cookieName } from "../utils/token.js";
import { addOnlineUser, removeOnlineUser, getOnlineUserIds, emitToUser } from "../utils/socketStore.js";

// Read one cookie value from the raw "Cookie" header
const readCookie = (header = "", name) => {
  const pair = header.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
};

export const setupSockets = (io) => {
  // 1) Authenticate every socket connection with the same JWT cookie
  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, cookieName());
      if (!token) return next(new Error("Not authenticated"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) return next(new Error("Not authenticated"));

      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Not authenticated"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    // Each user has a private room named after their id
    socket.join(userId);
    addOnlineUser(userId);
    io.emit("users:online", getOnlineUserIds());

    // 2) Private message
    socket.on("message:send", async (data, ack) => {
      try {
        const text = typeof data?.text === "string" ? data.text.trim() : "";
        const receiverId = data?.receiverId;
        if (!text || text.length > 2000) throw new Error("Message must be 1-2000 characters");

        const receiver = await User.findById(receiverId);
        if (!receiver || !receiver.isActive) throw new Error("Receiver not found");

        const message = await Message.create({ sender: userId, receiver: receiver._id, text });

        // Deliver to the receiver and to the sender's other open tabs
        emitToUser(receiver._id, "message:new", message);
        emitToUser(userId, "message:new", message);

        if (typeof ack === "function") ack({ success: true, message });
      } catch (error) {
        if (typeof ack === "function") ack({ success: false, message: error.message });
      }
    });

    socket.on("disconnect", () => {
      removeOnlineUser(userId);
      io.emit("users:online", getOnlineUserIds());
      logger.info("Socket disconnected", { action: "socket-disconnect", user: userId });
    });
  });
};
