// IMPORTANT: this must be the first import so .env is loaded before anything else.
import "dotenv/config";

import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { Server } from "socket.io";

import connectDB from "./config/db.js";
import logger from "./config/logger.js";
import { configureCloudinary } from "./config/cloudinary.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { setIO } from "./utils/socketStore.js";
import { setupSockets } from "./sockets/socketHandler.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

// Stop early with a clear message if a required setting is missing
for (const name of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[name]) {
    console.error(`Missing ${name} in .env. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const app = express();
const server = http.createServer(app);
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

// ---------- Security middleware ----------
app.use(helmet());
app.use(cors({ origin: clientUrl, credentials: true })); // only our frontend may call the API
app.use("/api", apiLimiter);

// ---------- Body + cookie parsing ----------
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// ---------- Routes ----------
app.get("/api/health", (req, res) => res.json({ success: true, message: "PulseWorks API is running" }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api", dashboardRoutes); // /api/dashboard and /api/activity

// ---------- Errors (must be last) ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Socket.IO ----------
const io = new Server(server, {
  cors: { origin: process.env.SOCKET_CORS_ORIGIN || clientUrl, credentials: true },
});
setIO(io);
setupSockets(io);

// ---------- Start ----------
const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  configureCloudinary();
  server.listen(PORT, () => logger.info(`Server running on port ${PORT} (${process.env.NODE_ENV || "development"})`));
};

start();
