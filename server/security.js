export const responseHeaders = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' blob:",
    "connect-src 'self'",
  ].join('; '),
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
}

const loopbackHosts = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])
export const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function isLoopback(hostname) {
  return loopbackHosts.has(hostname)
}

export function verifyBrowserOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()

  const site = req.get('Sec-Fetch-Site')
  const origin = req.get('Origin')
  const parsed = origin && URL.parse(origin)
  const sameOrigin = parsed && origin === parsed.origin &&
    (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && isLoopback(parsed.hostname))) &&
    URL.parse(`${parsed.protocol}//${req.get('Host')}`)?.origin === origin

  if ((site && !['same-origin', 'none'].includes(site)) || (origin && !sameOrigin)) {
    return res.status(403).json({ message: 'Cette requête doit provenir du portail.' })
  }
  next()
}

export function logServiceError(operation, error) {
  const status = Number.isInteger(error?.status) ? ` HTTP ${error.status}` : ''
  const code = typeof error?.code === 'string' && /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(error.code)
    ? ` ${error.code}` : ''
  console.error(`[BDE] ${operation} failed${status}${code}`)
}
