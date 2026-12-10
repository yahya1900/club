import app from '../server/app.js'

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost')
  const route = url.searchParams.get('__bde_route')
  if (url.pathname === '/api/gateway' && route !== null) {
    url.pathname = `/api/${route}`
  }
  url.searchParams.delete('__bde_route')
  req.url = url.pathname + url.search
  return app(req, res)
}
