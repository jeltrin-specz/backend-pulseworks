import { Router } from "express";
import { register, login, logout, getMe, updateMe } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { registerSchema, loginSchema, updateProfileSchema } from "../utils/schemas.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/me", protect, validate(updateProfileSchema), updateMe);

export default router;
