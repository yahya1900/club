import { existsSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createClient } from '@supabase/supabase-js'
import { validateSubmission } from '../shared/form-rules.js'

const { SUPABASE_URL, SUPABASE_SECRET_KEY, PORT = '3001', HOST = '127.0.0.1' } = process.env
const supabase = SUPABASE_URL && SUPABASE_SECRET_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
  : null

const app = express()
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const index = fileURLToPath(new URL('../dist/index.html', import.meta.url))
const unavailableMessage = 'L’envoi est temporairement indisponible. Veuillez réessayer plus tard.'

app.disable('x-powered-by')
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
}, express.json({ limit: '32kb' }))

function saveSubmission(type, table) {
  return async (req, res) => {
    if (!req.is('application/json')) {
      return res.status(415).json({ message: 'Le formulaire doit être envoyé au format JSON.' })
    }

    const { data, errors } = validateSubmission(type, req.body)
    if (Object.keys(errors).length) return res.status(422).json({ errors })
    if (!supabase) return res.status(503).json({ message: unavailableMessage })

    const { error } = await supabase.from(table).insert(data).abortSignal(AbortSignal.timeout(12_000))
    if (error) {
      console.error(`Supabase insert failed for ${table} (${error.code || 'unknown error'})`)
      return res.status(503).json({ message: unavailableMessage })
    }

    return res.status(201).json({ ok: true })
  }
}

app.post('/api/contact', saveSubmission('contact', 'contact_messages'))
app.post('/api/partnerships', saveSubmission('partnership', 'partnership_proposals'))
app.use('/api', (req, res) => res.status(404).json({ message: 'Cette adresse est introuvable.' }))

if (existsSync(index)) {
  app.use(express.static(dist))
  app.get(/.*/, (req, res, next) => {
    if (extname(req.path) || !req.accepts('html')) return next()
    res.sendFile(index)
  })
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Le formulaire reçu est invalide.' })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Le contenu du formulaire est trop long.' })
  }
  console.error(`Request failed (${error.code || error.name})`)
  return res.status(500).json({ message: unavailableMessage })
})

app.listen(Number(PORT), HOST, () => {
  console.log(`BDE FMDR available on http://${HOST}:${PORT}`)
  if (!supabase) console.log('Set SUPABASE_URL and SUPABASE_SECRET_KEY to enable form submissions.')
})
