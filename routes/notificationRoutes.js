import { Router } from "express";
import { getNotifications, markRead, markAllRead } from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.get("/", getNotifications);
router.put("/read-all", markAllRead); // above "/:id/read"
router.put("/:id/read", markRead);

export default router;
