// Centralized error handler — never leaks stack traces to the client.
export function errorHandler(err, req, res, _next) {
  // eslint-disable-next-line no-console
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    message: status === 500 ? 'Something went wrong. Please try again.' : err.message
  });
}

export function notFound(req, res) {
  res.status(404).json({ message: 'Not found.' });
}
