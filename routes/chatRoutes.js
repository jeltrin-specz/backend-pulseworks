import { Router } from "express";
import {
  getHistory,
  getOnlineUsers,
  getUnreadCounts,
  markConversationRead,
} from "../controllers/chatController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.get("/online", getOnlineUsers);
router.get("/unread", getUnreadCounts);
router.put("/:userId/read", markConversationRead);
router.get("/:userId", getHistory);

export default router;
