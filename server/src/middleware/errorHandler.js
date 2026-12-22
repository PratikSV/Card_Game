export function errorHandler(err, _req, res, _next) {
  console.error(err);

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record already exists' });
  }

  const status = err.status || 500;
  const message = status < 500 ? err.message : 'Internal server error';
  return res.status(status).json({ error: message });
}
