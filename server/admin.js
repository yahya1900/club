import { json, Router } from 'express'
import { adminPassword, memberPhoto, rules, validateSubmission } from '../shared/form-rules.js'
import { sendMemberPhoto } from './member-photo.js'
import { isLoopback, logServiceError, uuid } from './security.js'

const sessionCookie = 'bde_admin'
const memberColumns = 'id,name,email,committee,status,created_at,accepted_at,description,photo_type'
const memberDetails = `${memberColumns},age,phone,study_year,bde_role,updated_at`
const parseJson = json({ limit: '32kb', inflate: false })
const maxEncodedPhotoLength = Math.ceil(memberPhoto.maxBytes / 3) * 4
const parseMember = json({ limit: maxEncodedPhotoLength + 32 * 1024, inflate: false })
const jpegSignature = Buffer.from('ffd8ff', 'hex')
const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex')
const photoSignatures = {
  'image/jpeg': (bytes) => bytes.subarray(0, 3).equals(jpegSignature),
  'image/png': (bytes) => bytes.subarray(0, 8).equals(pngSignature),
  'image/webp': (bytes) => bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
}
const pageSize = 40
const invalidLogin = 'Adresse e-mail ou mot de passe incorrect.'
const unavailable = 'L’espace d’administration est temporairement indisponible.'
const invalidFields = 'Vérifiez les champs du formulaire.'

function passwordIssue(password) {
  if (typeof password !== 'string' || password.length < adminPassword.min) {
    return `Saisissez un mot de passe d’au moins ${adminPassword.min} caractères.`
  }
  if (Buffer.byteLength(password, 'utf8') > adminPassword.maxBytes) {
    return `Le mot de passe doit faire au maximum ${adminPassword.maxBytes} octets.`
  }
}

function cookieOptions(req) {
  return {
    path: '/api/admin',
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.VERCEL === '1' || req.secure || !isLoopback(req.hostname),
  }
}

function readSessionCookie(req) {
  const entry = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`))
  const token = entry?.slice(sessionCookie.length + 1)
  return token && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) ? token : null
}

function sessionDeadline(verifiedToken) {
  // Identity and role come from Auth. Read only the lifetime from an already verified token.
  try {
    const { exp, iat } = JSON.parse(Buffer.from(verifiedToken.split('.')[1], 'base64url'))
    if (Number.isSafeInteger(exp) && Number.isSafeInteger(iat)) return Math.min(exp, iat + 3600) * 1000
  } catch { /* Missing or invalid lifetime. */ }
  return 0
}

function sendSession(req, res, user, session, extra) {
  const expiresAt = sessionDeadline(session.access_token)
  const maxAge = expiresAt - Date.now()
  if (maxAge <= 0) return apiUnavailable(res)
  res.cookie(sessionCookie, session.access_token, { ...cookieOptions(req), maxAge })
  return res.json({ email: user.email, expiresAt, ...extra })
}

function memberEmailConflict(res) {
  const message = 'Un membre utilise déjà cette adresse e-mail.'
  return res.status(409).json({ message, errors: { email: message } })
}

function apiUnavailable(res, operation, error) {
  if (error) logServiceError(`admin ${operation}`, error)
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
    if (['POST', 'PUT'].includes(req.method) && !req.is('application/json')) {
      return res.status(415).json({ message: 'Le formulaire doit être envoyé au format JSON.' })
    }
    next()
  })

  router.post('/logout', parseJson, async (req, res) => {
    const token = readSessionCookie(req)
    if (supabase && token) {
      try {
        const { error } = await supabase.auth.admin.signOut(token, 'local')
        if (error && (!error.status || error.status >= 500)) logServiceError('admin logout', error)
      } catch (error) {
        logServiceError('admin logout', error)
      }
    }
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

    return sendSession(req, res, data.user, data.session)
  })

  router.use(async (req, res, next) => {
    const token = readSessionCookie(req)
    if (!token) return res.status(401).json({ message: 'Veuillez vous connecter.' })

    const { data, error } = await supabase.auth.getUser(token)
    if (error && (!error.status || error.status >= 500)) return apiUnavailable(res, 'session', error)
    const expiresAt = !error && sessionDeadline(token)
    if (!expiresAt || expiresAt <= Date.now() || !isAdmin(data.user)) {
      return res.clearCookie(sessionCookie, cookieOptions(req)).status(401).json({ message: 'Veuillez vous reconnecter.' })
    }
    res.locals.admin = data.user
    res.locals.expiresAt = expiresAt
    next()
  })

  router.get('/session', (req, res) => res.json({ email: res.locals.admin.email, expiresAt: res.locals.expiresAt }))

  router.put('/account', parseJson, async (req, res) => {
    const admin = res.locals.admin
    const { kind, currentPassword, password } = req.body ?? {}
    const errors = {}
    if (typeof currentPassword !== 'string' || !currentPassword || currentPassword.length > 1024) {
      errors.currentPassword = 'Saisissez votre mot de passe actuel.'
    }
    let attributes
    if (kind === 'email') {
      const { data, errors: emailErrors } = validateSubmission('adminAccount', req.body)
      if (emailErrors.email) errors.email = emailErrors.email
      else if (data.email.toLowerCase() === admin.email?.toLowerCase()) errors.email = 'Saisissez une nouvelle adresse e-mail.'
      else attributes = { email: data.email.toLowerCase() }
    } else if (kind === 'password') {
      const issue = passwordIssue(password)
      if (issue) errors.password = issue
      else if (password === currentPassword) errors.password = 'Choisissez un mot de passe différent du mot de passe actuel.'
      else attributes = { password, current_password: currentPassword }
    } else return res.status(422).json({ message: invalidFields })
    if (Object.keys(errors).length) return res.status(422).json({ message: invalidFields, errors })

    const client = createAuthClient()
    const verification = await client.auth.signInWithPassword({ email: admin.email, password: currentPassword })
    if (verification.error?.status === 429) return res.status(429).json({ message: 'Trop de tentatives. Réessayez dans quelques instants.' })
    if (verification.error && (!verification.error.status || verification.error.status >= 500)) {
      return apiUnavailable(res, 'verify account password', verification.error)
    }
    if (verification.error || verification.data.user?.id !== admin.id || !verification.data.session) {
      const message = 'Le mot de passe actuel est incorrect.'
      return res.status(422).json({ message, errors: { currentPassword: message } })
    }

    const { data, error } = await client.auth.updateUser(attributes)
    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') {
      const message = 'Un compte utilise déjà cette adresse e-mail.'
      return res.status(409).json({ message, errors: { email: message } })
    }
    if (error?.code === 'weak_password' || error?.code === 'same_password') {
      const message = 'Choisissez un mot de passe plus robuste.'
      return res.status(422).json({ message, errors: { password: message } })
    }
    if (error?.status === 429) return res.status(429).json({ message: 'Trop de tentatives. Réessayez dans quelques instants.' })
    if (error) return apiUnavailable(res, 'update own account', error)
    return sendSession(req, res, data.user, verification.data.session, {
      emailPending: kind === 'email' && data.user.email !== attributes.email,
    })
  })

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
    const issue = passwordIssue(password)
    if (issue) errors.password = issue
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

  async function listMembers(req, res) {
    const { status = 'all', page: requestedPage = 1, q = '' } = req.method === 'POST' ? (req.body ?? {}) : req.query
    const page = typeof requestedPage === 'string' || typeof requestedPage === 'number' ? Number(requestedPage) : NaN
    const start = (page - 1) * pageSize
    if (!['all', ...rules.member.status.options].includes(status) || !Number.isInteger(page) || !Number.isSafeInteger(start + pageSize - 1) || page < 1 ||
        typeof q !== 'string' || q.length > rules.member.email.max || /[\u0000\uD800-\uDFFF]/u.test(q) || (req.method !== 'POST' && q)) {
      return res.status(400).json({ message: 'Filtre ou page invalide.' })
    }

    const search = q.trim()
    let query = search
      ? supabase.rpc('search_bde_members', { search_term: search }, { count: 'exact' }).select(memberColumns)
      : supabase.from('bde_members').select(memberColumns, { count: 'exact' })
    if (status !== 'all') query = query.eq('status', status)
    const sorted = query.order('created_at', { ascending: false }).order('id', { ascending: false })
    const { data, count, error } = await sorted.range(start, start + pageSize - 1).abortSignal(AbortSignal.timeout(12_000))
    if (start > 0 && error?.code === 'PGRST103') {
      const first = await sorted.range(0, 0).abortSignal(AbortSignal.timeout(12_000))
      if (first.error) return apiUnavailable(res, 'count members after page change', first.error)
      return res.json({ members: [], total: first.count, pageSize })
    }
    if (error) return apiUnavailable(res, 'list members', error)
    return res.json({ members: data, total: count, pageSize })
  }

  router.get('/members', listMembers)
  router.post('/members/search', parseJson, listMembers)

  router.get('/members/:id/photo', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).end()

    const { data, error } = await supabase.from('bde_members').select('photo_type,photo_data')
      .eq('id', id).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'load member photo', error)
    return sendMemberPhoto(res, data)
  })

  router.get('/members/:id/publication', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).json({ message: 'Membre introuvable.' })
    const { data, error } = await supabase.from('bde_members').select('is_public')
      .eq('id', id).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'read member publication', error)
    if (!data) return res.status(404).json({ message: 'Membre introuvable.' })
    return res.json(data)
  })

  router.put('/members/:id/publication', parseJson, async (req, res) => {
    const { id } = req.params
    const { is_public, updated_at } = req.body ?? {}
    if (!uuid.test(id)) return res.status(404).json({ message: 'Membre introuvable.' })
    if (typeof is_public !== 'boolean' || typeof updated_at !== 'string' || !Number.isFinite(Date.parse(updated_at))) {
      return res.status(422).json({ message: invalidFields })
    }
    let update = supabase.from('bde_members').update({ is_public }).eq('id', id).eq('updated_at', updated_at)
    if (is_public) update = update.eq('status', 'accepted')
    const { data, error } = await update.select('is_public,updated_at').maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'update member publication', error)
    if (!data) return res.status(409).json({ message: 'Ce dossier a changé. Rouvrez la fiche pour charger la dernière version.' })
    return res.json(data)
  })

  router.get('/members/:id', async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).json({ message: 'Membre introuvable.' })
    const { data, error } = await supabase.from('bde_members').select(memberDetails)
      .eq('id', id).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error) return apiUnavailable(res, 'load member', error)
    if (!data) return res.status(404).json({ message: 'Membre introuvable.' })
    return res.json(data)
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
    if (error?.code === '23505') return memberEmailConflict(res)
    if (error) return apiUnavailable(res, 'create member', error)
    return res.status(201).json({ ok: true })
  })

  router.put('/members/:id', parseMember, async (req, res) => {
    const { id } = req.params
    if (!uuid.test(id)) return res.status(404).json({ message: 'Membre introuvable.' })
    const { data, errors } = validateSubmission('member', req.body)
    const photo = parsePhoto(req.body?.photo, errors)
    const { updated_at, removePhoto } = req.body ?? {}
    if (typeof updated_at !== 'string' || !Number.isFinite(Date.parse(updated_at))) return res.status(422).json({ message: invalidFields })
    if (Object.keys(errors).length) return res.status(422).json({ message: invalidFields, errors })

    const { data: updated, error } = await supabase.from('bde_members').update({
      ...data,
      email: data.email.toLowerCase(),
      description: data.description ?? null,
      age: data.age ?? null,
      phone: data.phone ?? null,
      study_year: data.study_year ?? null,
      bde_role: data.bde_role ?? null,
      ...(removePhoto === true && { photo_type: null, photo_data: null }),
      ...photo,
    }).eq('id', id).eq('updated_at', updated_at).select(memberDetails).maybeSingle().abortSignal(AbortSignal.timeout(12_000))
    if (error?.code === '23505') return memberEmailConflict(res)
    if (error) return apiUnavailable(res, 'update member', error)
    if (!updated) return res.status(409).json({ message: 'Ce dossier a changé. Rouvrez la fiche pour charger la dernière version.' })
    return res.json(updated)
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
