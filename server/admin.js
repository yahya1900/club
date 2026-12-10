import { json, Router } from 'express'
import { adminPassword, memberPhoto, rules, validateSubmission } from '../shared/form-rules.js'

const sessionCookie = 'bde_admin'
const memberColumns = 'id,name,email,committee,status,created_at,accepted_at,description,photo_type'
const parseJson = json({ limit: '32kb' })
const maxEncodedPhotoLength = Math.ceil(memberPhoto.maxBytes / 3) * 4
const parseMember = json({ limit: maxEncodedPhotoLength + 32 * 1024 })
const jpegSignature = Buffer.from('ffd8ff', 'hex')
const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex')
const photoSignatures = {
  'image/jpeg': (bytes) => bytes.subarray(0, 3).equals(jpegSignature),
  'image/png': (bytes) => bytes.subarray(0, 8).equals(pngSignature),
  'image/webp': (bytes) => bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
}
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

function parsePhoto(value, errors) {
  if (value == null || value === '') return

  const header = typeof value === 'string' && /^data:(image\/(?:jpeg|png|webp));base64,/.exec(value)
  if (!header) {
    errors.photo = 'Choisissez une image JPEG, PNG ou WebP.'
    return
  }

  const encoded = value.slice(header[0].length)
  if (encoded.length > maxEncodedPhotoLength) {
    errors.photo = 'La photo doit faire 2 Mo maximum.'
    return
  }

  const bytes = Buffer.from(encoded, 'base64')
  if (bytes.length > memberPhoto.maxBytes) {
    errors.photo = 'La photo doit faire 2 Mo maximum.'
    return
  }
  const type = header[1]
  if (bytes.toString('base64') !== encoded || !photoSignatures[type](bytes)) {
    errors.photo = 'Le fichier image est invalide.'
    return
  }

  return { photo_type: type, photo_data: `\\x${bytes.toString('hex')}` }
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

  router.post('/logout', parseJson, (req, res) => {
    res.clearCookie(sessionCookie, cookieOptions(req)).json({ ok: true })
  })

  router.use((req, res, next) => {
    if (!supabase) return apiUnavailable(res)
    next()
  })

  router.post('/login', parseJson, async (req, res) => {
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

  router.get('/overview', async (req, res) => {
    const [recent, pending] = await Promise.all([
      supabase.from('bde_members').select(memberColumns, { count: 'exact' })
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .limit(5).abortSignal(AbortSignal.timeout(12_000)),
      supabase.from('bde_members').select('id', { count: 'exact', head: true })
        .eq('status', 'pending').abortSignal(AbortSignal.timeout(12_000)),
    ])
    if (recent.error || pending.error) return apiUnavailable(res, 'load overview', recent.error || pending.error)

    return res.json({ total: recent.count, pending: pending.count, recent: recent.data })
  })

  router.post('/accounts', parseJson, async (req, res) => {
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
    const search = req.query.q ?? ''
    const start = (page - 1) * pageSize
    if (!['all', ...rules.member.status.options].includes(status) || !Number.isInteger(page) || !Number.isSafeInteger(start + pageSize - 1) || page < 1 ||
        typeof search !== 'string' || search.length > rules.member.email.max) {
      return res.status(400).json({ message: 'Filtre ou page invalide.' })
    }

    let query = supabase.from('bde_members').select(memberColumns, { count: 'exact' })
    if (status !== 'all') query = query.eq('status', status)
    if (search.trim()) {
      const literal = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const pattern = `"${literal.replace(/["\\]/g, '\\$&')}"`
      query = query.or(`name.imatch.${pattern},email.imatch.${pattern}`)
    }
    const sorted = query.order('created_at', { ascending: false }).order('id', { ascending: false })
    const { data, count, error } = await sorted.range(start, start + pageSize - 1).abortSignal(AbortSignal.timeout(12_000))
    if (start > 0 && error?.code === 'PGRST103') {
      const first = await sorted.range(0, 0).abortSignal(AbortSignal.timeout(12_000))
      if (first.error) return apiUnavailable(res, 'count members after page change', first.error)
      return res.json({ members: [], total: first.count, pageSize })
    }
    if (error) return apiUnavailable(res, 'list members', error)
    return res.json({ members: data, total: count, pageSize })
  })

  router.get('/members/:id/photo', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).end()

    const { data, error } = await supabase.from('bde_members').select('photo_type,photo_data')
      .eq('id', id).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'load member photo', error)
    if (!memberPhoto.types.includes(data?.photo_type) || !data?.photo_data?.startsWith('\\x')) return res.status(404).end()

    res.set('X-Content-Type-Options', 'nosniff')
    return res.type(data.photo_type).send(Buffer.from(data.photo_data.slice(2), 'hex'))
  })

  router.post('/members', parseMember, async (req, res) => {
    const { data, errors } = validateSubmission('member', req.body)
    const photo = parsePhoto(req.body?.photo, errors)
    if (Object.keys(errors).length) return res.status(422).json({ message: 'Vérifiez les champs du formulaire.', errors })

    const { error } = await supabase.from('bde_members').insert({
      ...data,
      ...photo,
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

  router.post('/members/:id/accept', parseJson, async (req, res) => {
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
