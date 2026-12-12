import mongoose from 'mongoose';
import HttpError from './HttpError.js';

// Turns any error into { error: { status, message, details } }.
// It has four parameters, so Express recognises it as an error handler.
function toHttpError(err) {
  if (err instanceof HttpError) {
    return err;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return new HttpError(400, 'Validation failed', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    if (err.path === '_id' || err.path === 'course') {
      return new HttpError(400, 'Invalid id', [{ field: err.path, message: 'Invalid id' }]);
    }
    return new HttpError(400, 'Validation failed', [
      { field: err.path, message: `Invalid value for ${err.path}` },
    ]);
  }

  if (err?.code === 11000) {
    const details = Object.keys(err.keyValue ?? {}).map((field) => ({
      field,
      message: `${field} already exists`,
    }));
    return new HttpError(409, 'Duplicate value', details);
  }

  if (err?.type === 'entity.parse.failed') {
    return new HttpError(400, 'Invalid JSON');
  }

  return null;
}

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const known = toHttpError(err);
  if (!known) {
    // Full error stays on the server; the client only gets a generic message.
    console.error(err);
    return res.status(500).json({
      error: { status: 500, message: 'Internal server error', details: [] },
    });
  }

  return res.status(known.status).json({
    error: { status: known.status, message: known.message, details: known.details },
  });
}
