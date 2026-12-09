import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { cloudinary } from "../config/cloudinary.js";
import { recordActivity } from "../utils/activity.js";
import { getTaskOrFail, populateTask } from "../utils/taskAccess.js";

// Sends the file buffer (from Multer memory) to Cloudinary
const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "pulseworks-ai/attachments", resource_type: "auto" },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

// POST /api/tasks/:id/attachment   (form-data, field name: "file")
export const uploadAttachment = asyncHandler(async (req, res) => {
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY) {
    throw new AppError("File storage is not configured on the server", 503);
  }
  if (!req.file) throw new AppError("Please choose a file to upload", 400);

  // Same permission rule as editing the task
  const task = await getTaskOrFail(req.params.id, req.user);

  let result;
  try {
    result = await uploadToCloudinary(req.file.buffer);
  } catch (error) {
    throw new AppError("File upload failed. Please try again.", 502);
  }

  // Replace the old attachment (delete it from Cloudinary)
  if (task.attachment?.publicId) {
    try {
      await cloudinary.uploader.destroy(task.attachment.publicId, {
        resource_type: task.attachment.resourceType || "image",
      });
    } catch (error) {
      // ignore - the new file is already saved
    }
  }

  // Save only the HTTPS URL and a few details in MongoDB
  task.attachment = {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    originalName: req.file.originalname,
  };
  await task.save();

  await recordActivity(req, "task-attachment", `${req.user.name} attached a file to "${task.title}"`, task._id);

  await populateTask(task);
  res.json({ success: true, task });
});

// DELETE /api/tasks/:id/attachment
export const removeAttachment = asyncHandler(async (req, res) => {
  const task = await getTaskOrFail(req.params.id, req.user);
  if (!task.attachment?.url) throw new AppError("This task has no attachment", 404);

  try {
    await cloudinary.uploader.destroy(task.attachment.publicId, {
      resource_type: task.attachment.resourceType || "image",
    });
  } catch (error) {
    // ignore
  }

  task.attachment = undefined;
  await task.save();
  await populateTask(task);
  res.json({ success: true, task });
});
