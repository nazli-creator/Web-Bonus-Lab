import HttpError from './HttpError.js';

// Registered after all routers: any request that reaches it matched nothing.
export default function notFound(req, res, next) {
  next(new HttpError(404, `Cannot ${req.method} ${req.originalUrl}`));
}
