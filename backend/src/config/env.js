const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/homevilla_crm',
  jwtSecret: process.env.JWT_SECRET || 'homevilla_fallback_dev_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  publicSiteUrl: process.env.PUBLIC_SITE_URL || 'http://localhost:5173',
  backendPublicUrl: process.env.BACKEND_PUBLIC_URL || 'http://localhost:5000',
  enableDemoReset: process.env.ENABLE_DEMO_RESET === 'true',
  integrations: {
    wordpressMode: process.env.WORDPRESS_ADAPTER_MODE || 'SIMULATED',
    wordpressUrl: process.env.WORDPRESS_URL || '',
    whatsappMode: process.env.WHATSAPP_ADAPTER_MODE || 'MOCK',
    aiMode: process.env.AI_ADAPTER_MODE || 'STUB',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'homevilla_crm/properties',
  },
};

module.exports = env;
