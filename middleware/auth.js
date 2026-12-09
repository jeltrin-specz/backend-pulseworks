// Authentication + role authorization middleware.
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { cookieName } from "../utils/token.js";

// protect: the user must be logged in (valid JWT in the cookie)
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[cookieName()];
  if (!token) throw new AppError("Not logged in. Please log in.", 401);

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new AppError("Session expired. Please log in again.", 401);
    }
    throw new AppError("Invalid token. Please log in again.", 401);
  }

  const user = await User.findById(decoded.id);
  if (!user) throw new AppError("User no longer exists.", 401);
  if (!user.isActive) throw new AppError("Your account has been deactivated.", 403);

  req.user = user;
  next();
});

// authorize("admin"): only the listed roles may continue
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to do this.", 403));
    }
    next();
  };
