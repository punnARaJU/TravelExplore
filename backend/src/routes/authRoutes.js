const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const { config } = require('../config/env');
const { sendPasswordResetEmail } = require('../utils/email');
const { hashPassword, verifyPassword } = require('../utils/passwords');
const { createPasswordResetToken, hashPasswordResetToken } = require('../utils/passwordReset');
const { createAuthToken, verifyAuthToken } = require('../utils/tokens');

const router = express.Router();

router.use((_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is not connected. Please configure MONGO_URI.',
      },
    });
  }

  return next();
});

router.post('/register', asyncHandler(async (req, res) => {
  const { full_name: fullName, name, email, password } = req.body;

  if (!fullName && !name) {
    return res.status(400).json({
      error: {
        code: 'NAME_REQUIRED',
        message: 'Please enter your full name.',
      },
    });
  }

  if (!email || !password) {
    return res.status(400).json({
      error: {
        code: 'CREDENTIALS_REQUIRED',
        message: 'Email and password are required.',
      },
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      error: {
        code: 'PASSWORD_TOO_SHORT',
        message: 'Password must be at least 6 characters.',
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    return res.status(409).json({
      error: {
        code: 'ACCOUNT_EXISTS',
        message: 'An account already exists. Please sign in.',
      },
    });
  }

  const displayName = fullName || name;
  const user = await User.create({
    name: displayName,
    full_name: displayName,
    email: normalizedEmail,
    passwordHash: await hashPassword(password),
  });

  return res.status(201).json(createAuthResponse(user));
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: {
        code: 'CREDENTIALS_REQUIRED',
        message: 'Email and password are required.',
      },
    });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');

  if (!user) {
    return res.status(404).json({
      error: {
        code: 'ACCOUNT_NOT_FOUND',
        message: 'Account not found. Please create an account.',
      },
    });
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash);

  if (!passwordMatches) {
    return res.status(401).json({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Incorrect password. Please try again.',
      },
    });
  }

  return res.json(createAuthResponse(user));
}));

router.post('/password-reset/request', asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      error: {
        code: 'EMAIL_REQUIRED',
        message: 'Email is required.',
      },
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (user) {
    const { token, tokenHash } = createPasswordResetToken();
    const expiresAt = new Date(Date.now() + config.passwordResetTokenMinutes * 60 * 1000);
    const resetUrl = createPasswordResetUrl(normalizedEmail, token);

    user.passwordResetTokenHash = tokenHash;
    user.passwordResetExpiresAt = expiresAt;
    await user.save();
    await sendPasswordResetEmail({ to: normalizedEmail, resetUrl });
  }

  return res.json({
    ok: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
}));

router.post('/password-reset/confirm', asyncHandler(async (req, res) => {
  const { email, token, password } = req.body;

  if (!email || !token || !password) {
    return res.status(400).json({
      error: {
        code: 'RESET_FIELDS_REQUIRED',
        message: 'Email, reset token, and new password are required.',
      },
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      error: {
        code: 'PASSWORD_TOO_SHORT',
        message: 'Password must be at least 6 characters.',
      },
    });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt');
  const tokenHash = hashPasswordResetToken(token);
  const resetIsValid = user?.passwordResetTokenHash === tokenHash
    && user?.passwordResetExpiresAt
    && user.passwordResetExpiresAt.getTime() > Date.now();

  if (!resetIsValid) {
    return res.status(400).json({
      error: {
        code: 'RESET_TOKEN_INVALID',
        message: 'This password reset link is invalid or has expired.',
      },
    });
  }

  user.passwordHash = await hashPassword(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();

  return res.json({ ok: true, message: 'Password has been reset. You can now sign in.' });
}));

router.get('/me', asyncHandler(async (req, res) => {
  const payload = getAuthPayload(req);

  if (!payload) {
    return res.status(401).json({
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Please sign in.',
      },
    });
  }

  const user = await User.findById(payload.sub);

  if (!user) {
    return res.status(401).json({
      error: {
        code: 'AUTH_REQUIRED',
        message: 'Please sign in.',
      },
    });
  }

  return res.json({ user: serializeUser(user) });
}));

function getAuthPayload(req) {
  const header = req.get('authorization') || '';
  const [, token] = header.match(/^Bearer\s+(.+)$/i) || [];
  return verifyAuthToken(token);
}

function createAuthResponse(user) {
  return {
    token: createAuthToken(user),
    user: serializeUser(user),
  };
}

function createPasswordResetUrl(email, token) {
  const resetUrl = new URL('/ResetPassword', config.frontendUrl);
  resetUrl.searchParams.set('email', email);
  resetUrl.searchParams.set('token', token);
  return resetUrl.toString();
}

function serializeUser(user) {
  return {
    id: String(user._id),
    uid: String(user._id),
    email: user.email,
    full_name: user.full_name || user.name,
    displayName: user.full_name || user.name,
    role: user.role || 'user',
  };
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = { authRouter: router };
