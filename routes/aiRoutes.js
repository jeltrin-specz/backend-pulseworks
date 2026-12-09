import { Router } from "express";
import { generateSummary } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { aiSummarySchema } from "../utils/schemas.js";

const router = Router();

router.post("/summary", protect, aiLimiter, validate(aiSummarySchema), generateSummary);

export default router;
