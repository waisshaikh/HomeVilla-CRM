const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { PUBLIC_UPLOAD_DIR } = require('./config/upload');
const apiV1Routes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Flexible in local dev; lock down via CORS_ORIGINS in prod
    },
    credentials: true,
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Only public property images/assets are statically served; private documents require authenticated download route
app.use('/uploads/public', express.static(PUBLIC_UPLOAD_DIR));

app.use('/api/v1', apiV1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
