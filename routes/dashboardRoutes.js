import { Router } from "express";
import { getDashboard, getActivityFeed } from "../controllers/dashboardController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.get("/dashboard", getDashboard);
router.get("/activity", getActivityFeed);

export default router;
