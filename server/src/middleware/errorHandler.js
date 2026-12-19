const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

// Maps known error types to { status, message, details }; anything unrecognised is a 500.
function classify(err) {
  if (err instanceof ApiError) {
    return { status: err.status, message: err.message, details: err.details };
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return { status: 400, message: 'Validation failed', details };
  }
  if (err instanceof mongoose.Error.CastError) {
    return {
      status: 400,
      message: `Invalid ${err.path}`,
      details: [{ field: err.path, message: `Invalid value for ${err.path}` }],
    };
  }
  if (err.type === 'entity.parse.failed') {
    return { status: 400, message: 'Request body is not valid JSON' };
  }
  if (err.type === 'entity.too.large') {
    return { status: 413, message: 'Request body is too large' };
  }
  return { status: 500, message: 'Internal server error' };
}

// eslint-disable-next-line no-unused-vars -- Express needs all four args to treat this as an error handler
function errorHandler(err, req, res, next) {
  const { status, message, details } = classify(err);
  const body = { error: { message } };
  if (details && details.length) body.error.details = details;

  if (status === 500) {
    if (process.env.NODE_ENV !== 'test') console.error(err);
    // Stack traces help locally but must never leak in production.
    if (process.env.NODE_ENV === 'development') body.error.stack = err.stack;
  }

  res.status(status).json(body);
}

module.exports = errorHandler;
