// Validates req.body with a Zod schema. Replaces the body with the cleaned data.
import AppError from "../utils/AppError.js";

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join(", ");
    return next(new AppError(message, 400));
  }
  req.body = result.data;
  next();
};
