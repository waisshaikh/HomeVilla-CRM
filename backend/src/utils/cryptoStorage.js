const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const { PRIVATE_RECORDINGS_DIR } = require('../config/upload');

function getEncryptionKey() {
  const secret = process.env.RECORDING_ENCRYPTION_KEY || env.jwtSecret;
  return crypto.createHash('sha256').update(String(secret)).digest();
}

/**
 * Encrypts an audio buffer using AES-256-GCM and stores it inside PRIVATE_RECORDINGS_DIR.
 * Never exposed via static public routes.
 */
function saveEncryptedRecording(buffer, originalExt = '.mp3') {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, encrypted]);
  const storageKey = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${originalExt}.enc`;
  fs.writeFileSync(path.join(PRIVATE_RECORDINGS_DIR, storageKey), payload);
  return storageKey;
}

function readDecryptedRecording(storageKey) {
  const safeName = path.basename(storageKey);
  const filePath = path.join(PRIVATE_RECORDINGS_DIR, safeName);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath);
  const iv = raw.subarray(0, 12);
  const authTag = raw.subarray(12, 28);
  const ciphertext = raw.subarray(28);

  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

module.exports = {
  saveEncryptedRecording,
  readDecryptedRecording,
};
