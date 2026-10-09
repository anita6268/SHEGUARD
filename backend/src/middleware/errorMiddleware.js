export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  console.error('[error]', err.message);
  if (err.name === 'ValidationError' || err.name === 'ZodError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.errors || err.issues || err.message,
    });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format.' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate value not allowed.' });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}
