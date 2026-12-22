export function errorHandler(err, req, res, _next) {
  console.error(`[Error] ${req?.method || '?'} ${req?.originalUrl || req?.url || ''}:`, err);

  if (res.headersSent) return;

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record already exists' });
  }

  const status = Number(err?.status) || 500;
  const message = status < 500 ? err.message : 'Internal server error';
  return res.status(status).json({ error: message });
}
