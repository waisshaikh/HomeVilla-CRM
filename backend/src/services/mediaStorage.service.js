const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const env = require('../config/env');
const { PUBLIC_UPLOAD_DIR } = require('../config/upload');

/**
 * Property image upload service supporting Cloudinary when configured,
 * with local disk fallback (/uploads/public) when Cloudinary env vars are not set.
 */
class MediaStorageService {
  isCloudinaryConfigured() {
    return Boolean(
      env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret
    );
  }

  configureCloudinary() {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
  }

  async uploadPropertyImage(file, propertyCode = '') {
    if (this.isCloudinaryConfigured()) {
      this.configureCloudinary();
      const folder = propertyCode
        ? `${env.cloudinary.folder}/${propertyCode}`
        : env.cloudinary.folder;

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            transformation: [{ quality: 'auto', fetch_format: 'auto' }],
          },
          (error, uploadResult) => {
            if (error) return reject(error);
            return resolve(uploadResult);
          }
        );
        stream.end(file.buffer);
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        storageProvider: 'CLOUDINARY',
      };
    }

    // Local disk fallback when CLOUDINARY_* credentials are not yet configured
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    fs.writeFileSync(path.join(PUBLIC_UPLOAD_DIR, filename), file.buffer);

    return {
      url: `/uploads/public/${filename}`,
      publicId: filename,
      storageProvider: 'LOCAL',
    };
  }
}

module.exports = new MediaStorageService();
