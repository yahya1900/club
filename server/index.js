import { existsSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import app from './app.js'

const { SUPABASE_URL, SUPABASE_SECRET_KEY, PORT = '3001', HOST = '127.0.0.1' } = process.env
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const index = fileURLToPath(new URL('../dist/index.html', import.meta.url))

if (existsSync(index)) {
  app.use(express.static(dist))
  app.get(/.*/, (req, res, next) => {
    if (extname(req.path) || !req.accepts('html')) return next()
    res.sendFile(index)
  })
}

app.listen(Number(PORT), HOST, () => {
  console.log(`BDE FMDR available on http://${HOST}:${PORT}`)
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) console.log('Set SUPABASE_URL and SUPABASE_SECRET_KEY to enable form submissions.')
})
