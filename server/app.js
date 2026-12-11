import express from 'express'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { validateSubmission } from '../shared/form-rules.js'
import { createAdminRouter } from './admin.js'
import { logServiceError, responseHeaders, verifyBrowserOrigin } from './security.js'
import { createTeamRouter } from './team.js'

const { SUPABASE_URL, SUPABASE_SECRET_KEY, BDE_ADMIN_USER_IDS } = process.env

function createSupabaseClient() {
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch(input, init) {
        const deadline = AbortSignal.timeout(12_000)
        const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline
        return fetch(input, { ...init, signal })
      },
    },
  })
}

const unavailableMessage = 'L’envoi est temporairement indisponible. Veuillez réessayer plus tard.'
const requestId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i

function submissionId(table, key, data) {
  // A retry of the same validated submission has the same ID. Edited data gets a new ID.
  const bytes = createHash('sha256').update(JSON.stringify([table, key.toLowerCase(), data])).digest()
  bytes[6] = (bytes[6] & 0x0f) | 0x80
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = bytes.toString('hex', 0, 16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({ message: 'Le formulaire doit être envoyé au format JSON.' })
  }
  next()
}

function saveSubmission(type, table, supabase) {
  return async (req, res) => {
    const { data, errors } = validateSubmission(type, req.body)
    if (Object.keys(errors).length) return res.status(422).json({ errors })
    const key = req.get('Idempotency-Key')
    if (key !== undefined && !requestId.test(key)) return res.status(400).json({ message: 'Le formulaire reçu est invalide.' })
    if (!supabase) return res.status(503).json({ message: unavailableMessage })

    if (key) data.id = submissionId(table, key, data)
    const { error } = await supabase.from(table).insert(data).abortSignal(AbortSignal.timeout(12_000))
    if (error && !(key && error.code === '23505' && error.message?.includes(`"${table}_pkey"`))) {
      logServiceError(`insert ${table}`, error)
      return res.status(503).json({ message: unavailableMessage })
    }

    return res.status(201).json({ ok: true })
  }
}

export function createApp({ supabase, createAuthClient, authorizedIds, publicTeamMemberIds } = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set(responseHeaders)
    next()
  })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  }, verifyBrowserOrigin)
  app.use('/api/admin', createAdminRouter({ supabase, createAuthClient, authorizedIds }))
  app.use('/api/team', createTeamRouter(supabase, publicTeamMemberIds))

  const parseSubmission = express.json({ limit: '32kb', inflate: false })
  app.post('/api/contact', requireJson, parseSubmission, saveSubmission('contact', 'contact_messages', supabase))
  app.post('/api/partnerships', requireJson, parseSubmission, saveSubmission('partnership', 'partnership_proposals', supabase))
  app.use('/api', (req, res) => res.status(404).json({ message: 'Cette adresse est introuvable.' }))

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (['entity.parse.failed', 'request.size.invalid', 'request.aborted'].includes(error.type)) {
      return res.status(400).json({ message: 'Le formulaire reçu est invalide.' })
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ message: 'Le contenu du formulaire est trop long.' })
    }
    if (['encoding.unsupported', 'charset.unsupported'].includes(error.type)) {
      return res.status(415).json({ message: 'Le format du formulaire reçu n’est pas pris en charge.' })
    }
    logServiceError('process API request', error)
    return res.status(500).json({ message: unavailableMessage })
  })
  return app
}

const supabase = SUPABASE_URL && SUPABASE_SECRET_KEY ? createSupabaseClient() : null
export default createApp({ supabase, createAuthClient: createSupabaseClient, authorizedIds: BDE_ADMIN_USER_IDS })
