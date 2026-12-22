/**
 * Build CORS options shared by Express and Socket.IO.
 *
 * - Same-origin requests (the normal single-service Render deployment) do not
 *   need CORS headers, but browsers still send an Origin header on some POSTs.
 * - When CLIENT_ORIGIN is configured (comma-separated list), allow those
 *   origins as well as the Render public URL so a stale localhost value in the
 *   environment cannot break the production site.
 * - If CLIENT_ORIGIN is not configured, reflect the request origin.
 */
export function getCorsOptions() {
  const configured = String(process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configured.includes('*')) {
    return { origin: true, credentials: true };
  }

  for (const envUrl of [process.env.RENDER_EXTERNAL_URL, process.env.RENDER_EXTERNAL_HOSTNAME]) {
    if (!envUrl) continue;
    const normalized = /^https?:\/\//i.test(envUrl)
      ? envUrl.trim().replace(/\/+$/, '')
      : `https://${envUrl.trim().replace(/\/+$/, '')}`;
    if (!configured.includes(normalized)) configured.push(normalized);
  }

  if (configured.length === 0) {
    return { origin: true, credentials: true };
  }

  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = String(origin).trim().replace(/\/+$/, '');
      if (configured.includes(normalized)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  };
}
