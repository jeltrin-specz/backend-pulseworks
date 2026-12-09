import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 5000 },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    status: { type: String, enum: ["pending", "in-progress", "completed"], default: "pending" },
    dueDate: { type: Date },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Only the Cloudinary HTTPS URL (and info needed to delete it later) is stored,
    // never the file itself.
    attachment: {
      url: { type: String },
      publicId: { type: String },
      resourceType: { type: String },
      originalName: { type: String },
    },
  },
  { timestamps: true }
);

export default mongoose.model("Task", taskSchema);
