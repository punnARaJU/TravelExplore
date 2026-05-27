const notFoundHandler = (req, res, next) => {
  if (req.path === '/' && req.method === 'GET') {
    next();
    return;
  }

  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} was not found`,
    },
  });
};

const errorHandler = (err, _req, res, _next) => {
  if (err.name === 'ValidationError') {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: Object.values(err.errors).map((error) => error.message).join(', '),
      },
    });
    return;
  }

  if (err.code === 11000) {
    res.status(409).json({
      error: {
        code: 'DUPLICATE_VALUE',
        message: 'A record with that unique value already exists',
      },
    });
    return;
  }

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: statusCode >= 500 ? 'Unexpected server error' : err.message,
    },
  });
};

module.exports = { notFoundHandler, errorHandler };
