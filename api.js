// Thin wrapper around the Flask API. All errors are normalised to Error(message) with .code set.

async function request(path, options) {
  let res
  try {
    res = await fetch(path, options)
  } catch {
    const err = new Error('Cannot reach the backend. Make sure the Flask server is running on port 5000.')
    err.code = 'network'
    throw err
  }
  let body = null
  try {
    body = await res.json()
  } catch {
    /* non-JSON response */
  }
  if (!res.ok) {
    const err = new Error(body?.error?.message || `Request failed (HTTP ${res.status}).`)
    err.code = body?.error?.code || 'http_error'
    throw err
  }
  return body
}

export const getHealth = () => request('/api/health')
export const getRules = () => request('/api/rules')

export function uploadFile(file) {
  const form = new FormData()
  form.append('file', file)
  return request('/api/upload', { method: 'POST', body: form })
}

export function analyzeText(text, filename) {
  return request('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, filename }),
  })
}
