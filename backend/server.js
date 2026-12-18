const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/database');
const app = require('./src/app');
const { seedDatabaseIfEmpty } = require('./src/database/seed');

async function bootstrap() {
  try {
    await connectDatabase();
    console.log(`[Homevilla CRM] Connected to MongoDB: ${env.mongoUri}`);

    await seedDatabaseIfEmpty();

    app.listen(env.port, () => {
      console.log(`[Homevilla CRM] Central API server running at http://localhost:${env.port}/api/v1`);
    });
  } catch (error) {
    console.error('[Homevilla CRM] Failed to start server:', error);
    process.exit(1);
  }
}

bootstrap();
