/**
 * Global Express error handler (4-param middleware)
 */
const logger = require('../utils/logger');

function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';

  logger.error(err.message, {
    status,
    method: req.method,
    url: req.originalUrl,
    userId: req.user?.id,
    stack: err.stack
  });

  const body = { success: false, message };
  if (process.env.NODE_ENV === 'development') {
    body.stack = err.stack;
  }
  res.status(status).json(body);
}

module.exports = errorHandler;
