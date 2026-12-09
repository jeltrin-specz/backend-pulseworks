import { Router } from "express";
import {
  createTask,
  getTasks,
  getMyAssignedTasks,
  getTask,
  updateTask,
  assignTask,
  deleteTask,
} from "../controllers/taskController.js";
import { uploadAttachment, removeAttachment } from "../controllers/uploadController.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import upload from "../middleware/upload.js";
import { createTaskSchema, updateTaskSchema, assignTaskSchema } from "../utils/schemas.js";

const router = Router();

router.use(protect); // every task route needs login

router.post("/", validate(createTaskSchema), createTask);
router.get("/", getTasks);
router.get("/assigned/me", getMyAssignedTasks); // must stay above "/:id"
router.get("/:id", getTask);
router.put("/:id", validate(updateTaskSchema), updateTask);

// Admin only
router.put("/:id/assign", authorize("admin"), validate(assignTaskSchema), assignTask);
router.delete("/:id", authorize("admin"), deleteTask);

// Attachments (Multer reads the "file" field, then the controller sends it to Cloudinary)
router.post("/:id/attachment", upload.single("file"), uploadAttachment);
router.delete("/:id/attachment", removeAttachment);

export default router;
