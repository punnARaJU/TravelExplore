const path = require('path');

[
  path.resolve(__dirname, '..', '..', '..', '.env.local'),
  path.resolve(__dirname, '..', '..', '..', '.env'),
  path.resolve(__dirname, '..', '..', '.env.local'),
  path.resolve(__dirname, '..', '..', '.env'),
].forEach((envPath) => {
  require('dotenv').config({ path: envPath, quiet: true });
});

const parseList = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || 'development';
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: Number(process.env.PORT || 5000),
  frontendUrl,
  corsOrigins: parseList(process.env.CORS_ORIGINS || frontendUrl),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 300),
  mongoUri: process.env.MONGO_URI || '',
  mongoServerSelectionTimeoutMs: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS || 5000),
  authTokenSecret: process.env.AUTH_TOKEN_SECRET || 'travel-explore-dev-secret',
  resendApiKey: process.env.RESEND_API_KEY || '',
  resetEmailFrom: process.env.RESET_EMAIL_FROM || 'TravelExplore <onboarding@resend.dev>',
  passwordResetTokenMinutes: Number(process.env.PASSWORD_RESET_TOKEN_MINUTES || 30),
};

module.exports = { config };
