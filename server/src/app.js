const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const applicationRoutes = require('./routes/applications');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// Builds the Express app without listening, so tests can drive it with Supertest.
function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ data: { status: 'ok' } }));
  app.use('/api/applications', applicationRoutes);

  // Order matters: unknown routes become 404s, then every error gets the same JSON shape.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp();
