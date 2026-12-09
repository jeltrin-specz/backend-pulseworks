// Multer: receives the file in memory (we send it to Cloudinary afterwards).
import multer from "multer";
import AppError from "../utils/AppError.js";

const maxMB = Number(process.env.MAX_FILE_SIZE_MB) || 5;

const allowedTypes = (
  process.env.ALLOWED_FILE_TYPES ||
  "image/jpeg,image/png,image/webp,application/pdf,text/plain"
)
  .split(",")
  .map((type) => type.trim());

const fileFilter = (req, file, cb) => {
  if (!allowedTypes.includes(file.mimetype)) {
    return cb(new AppError("File type not allowed. Use JPG, PNG, WEBP, PDF or TXT.", 400));
  }
  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxMB * 1024 * 1024 },
  fileFilter,
});

export default upload;
