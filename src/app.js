const express = require('express');
const session = require('express-session');
const { createApiRouter } = require('./routes/api');

function createApp(db, modelClient) {
  const app = express();

  app.use(express.json());
  app.use(session({
    secret: process.env.SESSION_SECRET || 'development-only-session-secret',
    resave: false,
    saveUninitialized: false,
  }));

  app.get('/signin', (req, res) => {
    res.status(200).json({ signInRequired: true });
  });

  app.use('/api', createApiRouter(db, modelClient));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(error.status || 500).json({ error: error.message || 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
