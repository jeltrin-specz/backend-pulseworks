// Helpers to create a JWT and store it in an HttpOnly cookie.
import jwt from "jsonwebtoken";

export const cookieName = () => process.env.JWT_COOKIE_NAME || "pulseworks_token";

export const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const cookieOptions = () => {
  const options = {
    httpOnly: process.env.COOKIE_HTTP_ONLY !== "false", // JavaScript cannot read it
    secure: process.env.COOKIE_SECURE === "true", // https only in production
    sameSite: process.env.COOKIE_SAME_SITE || "lax",
  };
  if (process.env.COOKIE_DOMAIN) options.domain = process.env.COOKIE_DOMAIN;
  return options;
};

export const sendTokenCookie = (res, userId) => {
  const token = generateToken(userId);
  res.cookie(cookieName(), token, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

export const clearTokenCookie = (res) => {
  res.clearCookie(cookieName(), cookieOptions());
};
