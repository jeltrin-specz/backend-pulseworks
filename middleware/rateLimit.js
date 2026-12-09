// Rate limiters to prevent abuse.
import rateLimit from "express-rate-limit";

const makeLimiter = (max, message) =>
  rateLimit({
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

// General limiter for the whole API
export const apiLimiter = makeLimiter(
  Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 300,
  "Too many requests. Please try again later."
);

// Stricter limiter for login/register (stops password guessing)
export const authLimiter = makeLimiter(
  Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  "Too many login attempts. Please try again later."
);

// Strict limiter for the AI endpoint (it costs money / quota)
export const aiLimiter = makeLimiter(
  Number(process.env.AI_RATE_LIMIT_MAX) || 10,
  "Too many AI requests. Please wait a few minutes."
);
