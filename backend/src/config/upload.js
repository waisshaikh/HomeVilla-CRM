const path = require('path');
const fs = require('fs');

const UPLOAD_ROOT = path.resolve(__dirname, '../../uploads');
const PUBLIC_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'public');
const PRIVATE_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'private');
const PRIVATE_RECORDINGS_DIR = path.join(UPLOAD_ROOT, 'private_recordings');

[UPLOAD_ROOT, PUBLIC_UPLOAD_DIR, PRIVATE_UPLOAD_DIR, PRIVATE_RECORDINGS_DIR].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/wav',
  'audio/ogg',
  'audio/amr',
  'audio/aac',
]);

module.exports = {
  UPLOAD_ROOT,
  PUBLIC_UPLOAD_DIR,
  PRIVATE_UPLOAD_DIR,
  PRIVATE_RECORDINGS_DIR,
  ALLOWED_IMAGE_MIMES,
  ALLOWED_DOCUMENT_MIMES,
  ALLOWED_AUDIO_MIMES,
  MAX_PROPERTY_IMAGES: 7,
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10 MB
  MAX_AUDIO_SIZE_BYTES: 25 * 1024 * 1024, // 25 MB
};
