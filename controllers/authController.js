import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import logger from "../config/logger.js";
import { sendTokenCookie, clearTokenCookie } from "../utils/token.js";

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

// POST /api/auth/register
// The very first user to register becomes the admin (so you can manage the workspace).
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new AppError("Email is already registered", 409);

  const isFirstUser = (await User.countDocuments()) === 0;
  const user = await User.create({ name, email, password, role: isFirstUser ? "admin" : "member" });

  sendTokenCookie(res, user._id);
  logger.info("User registered", {
    action: "register",
    user: user._id.toString(),
    endpoint: "POST /api/auth/register",
  });

  res.status(201).json({ success: true, user: userResponse(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // password is hidden by default, so ask for it explicitly
  const user = await User.findOne({ email }).select("+password");
  // Same message for both cases so attackers cannot tell which one failed
  if (!user || !(await user.matchPassword(password))) {
    logger.warn("Failed login attempt", { action: "login-failed", endpoint: "POST /api/auth/login", email });
    throw new AppError("Invalid email or password", 401);
  }
  if (!user.isActive) throw new AppError("Your account has been deactivated", 403);

  sendTokenCookie(res, user._id);
  logger.info("User logged in", {
    action: "login",
    user: user._id.toString(),
    endpoint: "POST /api/auth/login",
  });

  res.json({ success: true, user: userResponse(user) });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  logger.info("User logged out", {
    action: "logout",
    user: req.user?._id?.toString(),
    endpoint: "POST /api/auth/logout",
  });
  res.json({ success: true, message: "Logged out" });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: userResponse(req.user) });
});

// PUT /api/auth/me  (member can update their own name)
export const updateMe = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  await req.user.save();
  res.json({ success: true, user: userResponse(req.user) });
});
