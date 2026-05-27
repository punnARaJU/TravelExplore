const path = require('path');
const express = require('express');

const { config } = require('./config/env');
const { configureSecurity } = require('./middleware/security');
const { notFoundHandler, errorHandler } = require('./middleware/errors');
const { apiRouter } = require('./routes');

const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  configureSecurity(app);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'travel-explore-api',
      environment: config.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiRouter);

  if (config.isProduction) {
    const staticPath = path.join(__dirname, '..', '..', 'dist');
    app.use(express.static(staticPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(staticPath, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.redirect(config.frontendUrl);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

module.exports = { createApp };
