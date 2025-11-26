const API_BASE = ''

export async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) {
    // try to parse a JSON error body for a friendly message
    let body = null
    try { body = await res.json() } catch (e) { /* ignore parse errors */ }
    // Prefer known nested shapes used by NASA API: { error: { code, message } }
    let msg = res.statusText || `HTTP ${res.status}`
    if (body) {
      if (body.error && typeof body.error === 'object' && body.error.message) {
        msg = body.error.message
      } else if (typeof body.message === 'string') {
        msg = body.message
      } else if (typeof body.error === 'string') {
        msg = body.error
      }
    }

    // Provide a clearer message for rate limiting
    if (res.status === 429) {
      // Keep upstream message when available, otherwise use a friendly default
      msg = msg || 'Rate limit exceeded. Please try again later.'
    }

    const err = new Error(msg)
    // Attach Retry-After header (if present) so UI can show when to retry
    err.retryAfter = res.headers.get('Retry-After') || res.headers.get('retry-after') || null
    throw err
  }
  return res.json()
}

export async function fetchApod() {
  return apiGet('/api/apod')
}
