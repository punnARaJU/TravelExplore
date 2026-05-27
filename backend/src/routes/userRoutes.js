const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');

const router = express.Router();

router.post('/', asyncHandler(async (req, res) => {
  const user = await User.create(req.body);
  res.status(201).json(user);
}));

router.get('/', asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
}));

router.get('/:id', validateObjectId, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User was not found',
      },
    });
  }

  return res.json(user);
}));

router.patch('/:id', validateObjectId, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    return res.status(404).json({
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User was not found',
      },
    });
  }

  return res.json(user);
}));

router.delete('/:id', validateObjectId, asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);

  if (!user) {
    return res.status(404).json({
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User was not found',
      },
    });
  }

  return res.status(204).send();
}));

function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({
      error: {
        code: 'INVALID_USER_ID',
        message: 'User id must be a valid MongoDB ObjectId',
      },
    });
    return;
  }

  next();
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = { userRouter: router };
