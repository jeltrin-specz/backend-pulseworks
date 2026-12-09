import { Router } from "express";
import { listUsers, userDirectory, getUser, updateRole, updateStatus } from "../controllers/userController.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { updateRoleSchema, updateStatusSchema } from "../utils/schemas.js";

const router = Router();

router.use(protect); // every route below needs login

// Any logged-in user (needed for chat and the assignee dropdown)
router.get("/directory", userDirectory);

// Admin only
router.get("/", authorize("admin"), listUsers);
router.get("/:id", authorize("admin"), getUser);
router.put("/:id/role", authorize("admin"), validate(updateRoleSchema), updateRole);
router.put("/:id/status", authorize("admin"), validate(updateStatusSchema), updateStatus);

export default router;
