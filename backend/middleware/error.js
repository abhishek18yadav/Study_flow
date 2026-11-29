import multer from 'multer';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large. The maximum size is 15 MB.' : err.message;
    return res.status(400).json({ message });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[error]', err);

  return res.status(status).json({
    message: status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message,
  });
}

/** Small helper to create errors that carry an HTTP status. */
export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
