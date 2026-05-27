const crypto = require('crypto');

const { config } = require('../config/env');

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const base64UrlEncode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const base64UrlDecode = (value) =>
  JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));

const sign = (value) =>
  crypto.createHmac('sha256', config.authTokenSecret).update(value).digest('base64url');

const createAuthToken = (user) => {
  const payload = {
    sub: String(user._id),
    email: user.email,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = base64UrlEncode(payload);
  return `${encodedPayload}.${sign(encodedPayload)}`;
};

const verifyAuthToken = (token) => {
  const [encodedPayload, signature] = String(token || '').split('.');

  if (!encodedPayload || !signature || sign(encodedPayload) !== signature) {
    return null;
  }

  const payload = base64UrlDecode(encodedPayload);
  if (!payload.exp || payload.exp < Date.now()) {
    return null;
  }

  return payload;
};

module.exports = { createAuthToken, verifyAuthToken };
