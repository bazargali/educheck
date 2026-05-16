const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads"));
const MAX_UPLOAD_MB = Number(process.env.MAX_UPLOAD_MB || 20);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXT = [
  ".pdf", ".doc", ".docx", ".txt", ".md", ".rtf",
  ".zip", ".rar", ".7z",
  ".png", ".jpg", ".jpeg", ".gif", ".webp",
  ".py", ".js", ".ts", ".java", ".c", ".cpp", ".h", ".cs", ".go", ".rs", ".rb", ".php",
  ".ipynb", ".csv", ".xlsx", ".pptx",
];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const id = crypto.randomBytes(8).toString("hex");
    cb(null, `${Date.now()}-${id}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) {
    return cb(new Error(`Недопустимый тип файла: ${ext}`));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024 },
});

module.exports = { upload, UPLOAD_DIR };
