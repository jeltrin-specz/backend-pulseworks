// Centralized error handling.
import logger from "../config/logger.js";

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Server error";

  // Translate common library errors into friendly messages
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid ID format";
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "That value already exists (duplicate)";
  } else if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 400;
    message = "File is too large. Maximum size is 5 MB.";
  }

  // Log API errors with context
  logger.error(message, {
    action: "api-error",
    statusCode,
    user: req.user?._id?.toString(),
    endpoint: `${req.method} ${req.originalUrl}`,
    stack: statusCode >= 500 ? err.stack : undefined,
  });

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && process.env.NODE_ENV === "production" ? "Server error" : message,
  });
};
