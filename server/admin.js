import { Router } from 'express'
import { adminPassword, rules, validateSubmission } from '../shared/form-rules.js'

const sessionCookie = 'bde_admin'
const memberColumns = 'id,name,email,committee,status,created_at,accepted_at'
const pageSize = 40
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const invalidLogin = 'Adresse e-mail ou mot de passe incorrect.'
const unavailable = 'L’espace d’administration est temporairement indisponible.'

function cookieOptions(req) {
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(req.hostname)
  return { path: '/api/admin', httpOnly: true, sameSite: 'strict', secure: req.secure || !local }
}

function apiUnavailable(res, operation, error) {
  if (error) console.error(`Admin ${operation} failed (${error.code || error.name || 'unknown'})`)
  return res.status(503).json({ message: unavailable })
}

export function createAdminRouter({ supabase, createAuthClient, authorizedIds = '' }) {
  const router = Router()
  const allowed = new Set(authorizedIds.split(',').map((id) => id.trim().toLowerCase()).filter((id) => uuid.test(id)))
  const isAdmin = (user) => user?.app_metadata?.bde_portal_admin === true || allowed.has(user?.id?.toLowerCase())

  router.use((req, res, next) => {
    if (req.method === 'POST' && !req.is('application/json')) {
      return res.status(415).json({ message: 'Le formulaire doit être envoyé au format JSON.' })
    }
    next()
  })

  router.post('/logout', (req, res) => {
    res.clearCookie(sessionCookie, cookieOptions(req)).json({ ok: true })
  })

  router.use((req, res, next) => {
    if (!supabase) return apiUnavailable(res)
    next()
  })

  router.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {}
    if (typeof email !== 'string' || typeof password !== 'string' || !password || email.length > 254 || password.length > 1024) {
      return res.status(401).json({ message: invalidLogin })
    }

    const { data, error } = await createAuthClient().auth.signInWithPassword({ email: email.trim(), password })
    if (error && (!error.status || error.status >= 500)) return apiUnavailable(res, 'login', error)
    if (error?.status === 429) return res.status(429).json({ message: 'Trop de tentatives. Réessayez dans quelques instants.' })
    if (error || !data.session || !isAdmin(data.user)) return res.status(401).json({ message: invalidLogin })

    const { access_token, expires_in } = data.session
    res.cookie(sessionCookie, access_token, { ...cookieOptions(req), maxAge: Math.min(expires_in, 3600) * 1000 })
    return res.json({ email: data.user.email })
  })

  router.use(async (req, res, next) => {
    const entry = req.headers.cookie?.split(';').map((part) => part.trim())
      .find((part) => part.startsWith(`${sessionCookie}=`))
    const token = entry?.slice(sessionCookie.length + 1)
    if (!token || !/^[A-Za-z0-9_.-]+$/.test(token)) return res.status(401).json({ message: 'Veuillez vous connecter.' })

    const { data, error } = await supabase.auth.getUser(token)
    if (error && (!error.status || error.status >= 500)) return apiUnavailable(res, 'session', error)
    if (error || !isAdmin(data.user)) {
      return res.clearCookie(sessionCookie, cookieOptions(req)).status(401).json({ message: 'Veuillez vous reconnecter.' })
    }
    res.locals.admin = data.user
    next()
  })

  router.get('/session', (req, res) => res.json({ email: res.locals.admin.email }))

  router.post('/accounts', async (req, res) => {
    const { data, errors } = validateSubmission('adminAccount', req.body)
    const { password } = req.body ?? {}
    if (typeof password !== 'string' || password.length < adminPassword.min) {
      errors.password = `Saisissez un mot de passe d’au moins ${adminPassword.min} caractères.`
    } else if (Buffer.byteLength(password, 'utf8') > adminPassword.maxBytes) {
      errors.password = `Le mot de passe doit faire au maximum ${adminPassword.maxBytes} octets.`
    }
    if (Object.keys(errors).length) return res.status(422).json({ message: 'Vérifiez les champs du formulaire.', errors })

    const { error } = await supabase.auth.admin.createUser({
      email: data.email.toLowerCase(),
      password,
      email_confirm: true,
      app_metadata: { bde_portal_admin: true },
    })
    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') {
      const message = 'Un compte utilise déjà cette adresse e-mail.'
      return res.status(409).json({ message, errors: { email: message } })
    }
    if (error?.code === 'weak_password') {
      const message = 'Choisissez un mot de passe plus robuste.'
      return res.status(422).json({ message, errors: { password: message } })
    }
    if (error?.code === 'email_address_invalid') {
      const message = rules.adminAccount.email.required
      return res.status(422).json({ message, errors: { email: message } })
    }
    if (error?.status === 429) return res.status(429).json({ message: 'Trop de tentatives. Réessayez dans quelques instants.' })
    if (error) return apiUnavailable(res, 'create account', error)
    return res.status(201).json({ ok: true })
  })

  router.get('/members', async (req, res) => {
    const status = req.query.status ?? 'all'
    const page = Number(req.query.page ?? 1)
    const start = (page - 1) * pageSize
    if (!['all', ...rules.member.status.options].includes(status) || !Number.isInteger(page) || !Number.isSafeInteger(start) || page < 1) {
      return res.status(400).json({ message: 'Filtre ou page invalide.' })
    }

    let query = supabase.from('bde_members').select(memberColumns, { count: 'exact' })
    if (status !== 'all') query = query.eq('status', status)
    const { data, count, error } = await query.order('created_at', { ascending: false })
      .order('id', { ascending: false }).range(start, start + pageSize - 1).abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'list members', error)
    return res.json({ members: data, total: count, pageSize })
  })

  router.post('/members', async (req, res) => {
    const { data, errors } = validateSubmission('member', req.body)
    if (Object.keys(errors).length) return res.status(422).json({ message: 'Vérifiez les champs du formulaire.', errors })

    const { error } = await supabase.from('bde_members').insert({
      ...data,
      email: data.email.toLowerCase(),
      accepted_at: data.status === 'accepted' ? new Date().toISOString() : null,
    }).abortSignal(AbortSignal.timeout(12_000))
    if (error?.code === '23505') {
      const message = 'Un membre utilise déjà cette adresse e-mail.'
      return res.status(409).json({ message, errors: { email: message } })
    }
    if (error) return apiUnavailable(res, 'create member', error)
    return res.status(201).json({ ok: true })
  })

  router.post('/members/:id/accept', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).json({ message: 'Membre introuvable.' })

    const { data, error } = await supabase.from('bde_members')
      .update({ status: 'accepted', accepted_at: new Date().toISOString() })
      .eq('id', id).eq('status', 'pending').select('id').abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'accept member', error)
    if (!data?.length) {
      const existing = await supabase.from('bde_members').select('id').eq('id', id)
        .maybeSingle().abortSignal(AbortSignal.timeout(12_000))
      if (existing.error) return apiUnavailable(res, 'find member', existing.error)
      if (!existing.data) return res.status(404).json({ message: 'Membre introuvable.' })
    }
    return res.json({ ok: true })
  })

  return router
}
