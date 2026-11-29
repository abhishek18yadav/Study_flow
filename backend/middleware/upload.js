import multer from 'multer';

export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_MIME_TYPES = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
};

/** Files are kept in memory so we can parse them before pushing to Cloudinary. */
export const uploadSingle = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES[file.mimetype]) return cb(null, true);
    const error = new Error('Unsupported file type. Upload a PDF, DOCX, PNG, JPG or WEBP file.');
    error.status = 400;
    return cb(error);
  },
}).single('file');
