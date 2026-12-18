const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connect to MongoDB via Mongoose.
 * Isolated here so a future PostgreSQL/Knex/Prisma adapter can swap cleanly.
 */
async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
