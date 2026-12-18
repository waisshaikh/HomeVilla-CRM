const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const {
  PRIVATE_UPLOAD_DIR,
  ALLOWED_IMAGE_MIMES,
  ALLOWED_DOCUMENT_MIMES,
  ALLOWED_AUDIO_MIMES,
  MAX_PROPERTY_IMAGES,
  MAX_FILE_SIZE_BYTES,
  MAX_AUDIO_SIZE_BYTES,
} = require('../config/upload');

function createStorage(targetDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.bin';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });
}

const uploadPublicImages = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_PROPERTY_IMAGES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, and WebP property images are allowed'));
    }
    return cb(null, true);
  },
});

const uploadPrivateDocument = multer({
  storage: createStorage(PRIVATE_UPLOAD_DIR),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 5,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only PDF, JPEG, PNG, and WebP documents are allowed'));
    }
    return cb(null, true);
  },
});

const uploadPrivateAudio = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AUDIO_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_AUDIO_MIMES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Unsupported audio format for call recording sync'));
    }
    return cb(null, true);
  },
});

module.exports = {
  uploadPublicImages,
  uploadPrivateDocument,
  uploadPrivateAudio,
};
