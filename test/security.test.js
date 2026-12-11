import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { after, before, test } from 'node:test'
import { createClient } from '@supabase/supabase-js'
import { createApp } from '../server/app.js'
import { responseHeaders } from '../server/security.js'

const admin = { id: randomUUID(), email: 'admin@example.test', app_metadata: {} }
const staff = { id: randomUUID(), email: 'bureau@example.test', app_metadata: { bde_portal_admin: true } }
const visitor = { id: randomUUID(), email: 'visiteur@example.test', app_metadata: {}, user_metadata: { bde_portal_admin: true } }
const memberId = randomUUID()
const member = { id: memberId, name: 'Élise d’Aït', email: 'membre@example.test', status: 'pending', committee: 'DentAid' }
const teamMember = {
  id: randomUUID(), name: 'Aïcha', committee: 'DentAid', bde_role: 'Coordination', description: 'Caravanes dentaires.',
  photo_type: 'image/jpeg', photo_data: '\\xffd8ff', email: 'private@example.test', phone: '+212000000000',
  status: 'accepted', is_public: true, updated_at: '2026-12-11T09:00:00Z',
}
const privateMember = { ...teamMember, id: randomUUID(), is_public: false }
const pendingMember = { ...teamMember, id: randomUUID(), status: 'pending' }
const contact = { name: '  Élodie O’Connor  ', email: 'contact@example.test', subject: ' Une question ', message: ' Bonjour à l’équipe ! ' }
const partnership = {
  name: 'Yasmine Aït', email: 'asso@example.test', organization: 'L’Association Santé', committee: 'DentAid', proposal: 'Une action commune.',
}

function issueTestToken(user, age = 0) {
  const now = Math.floor(Date.now() / 1000)
  const claims = Buffer.from(JSON.stringify({ exp: now + 7200 - age, iat: now - age })).toString('base64url')
  return `test.${claims}.${user.id}`
}

const tokens = new Map([
  [issueTestToken(admin), admin],
  [issueTestToken(staff), staff],
  [issueTestToken(visitor), visitor],
  [issueTestToken(admin, 3700), admin],
])
const tokenFor = (user) => [...tokens].find(([, account]) => user === account)[0]
const writes = new Map()
const calls = []

function json(body, status = 200, headers) {
  return Response.json(body, { status, headers })
}

// Run Express and the real Supabase SDK against an in-process upstream. No credentials or live rows are used.
async function upstream(input, options) {
  const request = new Request(input, options)
  const url = new URL(request.url)
  const body = request.body ? await request.json() : null
  calls.push({ path: url.pathname, search: url.search, method: request.method, body })
  if (url.pathname === '/auth/v1/user') {
    const user = tokens.get(request.headers.get('authorization')?.slice('Bearer '.length))
    return user ? json(user) : json({ code: 'bad_jwt', message: 'Invalid session' }, 401, { 'x-sb-error-code': 'bad_jwt' })
  }
  if (url.pathname === '/auth/v1/token') {
    const user = [admin, staff, visitor].find((account) => account.email === body.email)
    return json({ user, access_token: tokenFor(user), refresh_token: 'test-refresh', expires_in: 7200 })
  }
  if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 })
  if (url.pathname === '/rest/v1/bde_members' && request.method === 'PATCH' && 'is_public' in body) {
    const record = [teamMember, privateMember, pendingMember].find((entry) => url.searchParams.get('id') === `eq.${entry.id}`)
    if (!record || url.searchParams.get('updated_at') !== `eq.${record.updated_at}` ||
      (url.searchParams.has('status') && url.searchParams.get('status') !== `eq.${record.status}`)) return json([])
    record.is_public = body.is_public
    record.updated_at = new Date(Date.parse(record.updated_at) + 1000).toISOString()
    return json([{ is_public: record.is_public, updated_at: record.updated_at }])
  }
  if (url.pathname === '/rest/v1/bde_members' && request.method === 'GET') {
    if (url.searchParams.has('is_public')) {
      const filters = ['id', 'is_public', 'status']
      const members = [teamMember, privateMember, pendingMember].filter((entry) =>
        filters.every((field) => !url.searchParams.has(field) || url.searchParams.get(field) === `eq.${entry[field]}`))
      const rows = members.map((entry) => Object.fromEntries(url.searchParams.get('select').split(',').map((key) => [key, entry[key]])))
      return json(rows)
    }
    return json(url.searchParams.has('id') ? member : [member], 200, { 'content-range': '0-0/1' })
  }
  if (url.pathname === '/rest/v1/rpc/search_bde_members') {
    return json([member], 200, { 'content-range': '0-0/1' })
  }
  const table = url.pathname.split('/').at(-1)
  assert.ok(['contact_messages', 'partnership_proposals'].includes(table))
  assert.equal(request.method, 'POST')
  assert.equal(url.search, '')
  if (body.subject === 'Défaillance de stockage') {
    return json({ code: '42501', message: body.message, details: body.email }, 403)
  }
  const key = body.id ?? randomUUID()
  if (writes.has(key)) {
    return json({ code: '23505', message: `duplicate key value violates unique constraint "${table}_pkey"` }, 409)
  }
  writes.set(key, { table, body })
  return new Response(null, { status: 201 })
}

function client() {
  return createClient('https://supabase.example.test', 'test-server-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: upstream },
  })
}

let server
let origin

before(async () => {
  const app = createApp({ supabase: client(), createAuthClient: client, authorizedIds: admin.id })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  origin = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  if (!server) return
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
})

function request(path, { method = 'GET', body, rawBody, token, headers = {} } = {}) {
  return fetch(origin + path, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Cookie: `bde_admin=${token}` }),
      ...headers,
    },
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  })
}

test('public forms accept validated French content and persist the intended fields', async () => {
  const first = await request('/api/contact', { method: 'POST', body: { ...contact, id: randomUUID() }, headers: { Origin: origin } })
  assert.equal(first.status, 201)
  assert.deepEqual(await first.json(), { ok: true })
  const second = await request('/api/partnerships', { method: 'POST', body: partnership })
  assert.equal(second.status, 201)
  const saved = [...writes.values()]
  assert.deepEqual(saved.at(-2), {
    table: 'contact_messages',
    body: { name: 'Élodie O’Connor', email: contact.email, subject: 'Une question', message: 'Bonjour à l’équipe !' },
  })
  assert.deepEqual(saved.at(-1), { table: 'partnership_proposals', body: partnership })
})

test('public team exposes only the published profile fields of accepted members', async () => {
  const response = await request('/api/team')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { members: [{
    id: teamMember.id, name: teamMember.name, committee: teamMember.committee, role: teamMember.bde_role,
    description: teamMember.description, photo: `/api/team/${teamMember.id}/photo`,
  }] })
  const query = new URLSearchParams(calls.at(-1).search)
  assert.equal(query.get('status'), 'eq.accepted')
  assert.equal(query.get('is_public'), 'eq.true')
  assert.equal(query.get('select'), 'id,name,committee,bde_role,description,photo_type')
})

test('team photo reads apply publication gates on every request', async () => {
  const response = await request(`/api/team/${teamMember.id}/photo`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/jpeg')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from('ffd8ff', 'hex'))
  for (const id of [privateMember.id, pendingMember.id, 'invalid']) {
    assert.equal((await request(`/api/team/${id}/photo`)).status, 404)
  }
  assert.equal((await request(`/api/admin/members/${teamMember.id}/publication`)).status, 401)
  assert.equal((await request(`/api/admin/members/${teamMember.id}/publication`, {
    method: 'PUT', body: { is_public: false }, token: tokenFor(admin),
  })).status, 422)
})

test('admin publication is versioned, accepted-only, and revokes public photo access', async () => {
  const change = (record, published, version = record.updated_at) => request(`/api/admin/members/${record.id}/publication`, {
    method: 'PUT', body: { is_public: published, updated_at: version }, token: tokenFor(admin),
  })
  assert.equal((await change(pendingMember, true)).status, 409)

  const oldVersion = teamMember.updated_at
  try {
    assert.equal((await change(teamMember, false)).status, 200)
    assert.equal((await change(teamMember, true, oldVersion)).status, 409)
    const publicResponse = await request('/api/team')
    assert.deepEqual(await publicResponse.json(), { members: [] })
    assert.equal((await request(`/api/team/${teamMember.id}/photo`)).status, 404)
    assert.equal((await change(teamMember, true)).status, 200)
    assert.equal((await request(`/api/team/${teamMember.id}/photo`)).status, 200)
  } finally {
    Object.assign(teamMember, { is_public: true, updated_at: oldVersion })
  }
})

test('identical retries are successful and stored once, including concurrent requests', async () => {
  const before = writes.size
  const options = { method: 'POST', headers: { 'Idempotency-Key': randomUUID() }, body: contact }
  const results = await Promise.all([request('/api/contact', options), request('/api/contact', options)])
  assert.deepEqual(results.map(({ status }) => status), [201, 201])
  assert.equal(writes.size, before + 1)
  const edited = await request('/api/contact', { ...options, body: { ...contact, message: 'Autre question.' } })
  assert.equal(edited.status, 201)
  assert.equal(writes.size, before + 2)
})

test('invalid fields, malformed bodies, and unsupported encodings are rejected before storage', async () => {
  const before = writes.size
  const invalid = await request('/api/contact', {
    method: 'POST', body: { name: 12, email: 'invalide', subject: '  ', message: 'é'.repeat(5001) },
  })
  assert.equal(invalid.status, 422)
  assert.deepEqual(Object.keys((await invalid.json()).errors), ['name', 'email', 'subject', 'message'])
  for (const name of ['a\u0000b', '\ud800']) {
    assert.equal((await request('/api/contact', { method: 'POST', body: { ...contact, name } })).status, 422)
  }
  assert.equal((await request('/api/partnerships', { method: 'POST', body: { ...partnership, committee: 'Autre' } })).status, 422)
  assert.equal((await request('/api/contact', { method: 'POST', body: contact, headers: { 'Idempotency-Key': 'invalid' } })).status, 400)
  assert.equal((await request('/api/contact', { method: 'POST', rawBody: '{', headers: { 'Content-Type': 'application/json' } })).status, 400)
  assert.equal((await request('/api/contact', { method: 'POST', body: { ...contact, message: 'a'.repeat(33000) } })).status, 413)
  assert.equal((await request('/api/contact', { method: 'POST', rawBody: 'text' })).status, 415)
  assert.equal((await request('/api/contact', {
    method: 'POST', rawBody: gzipSync(JSON.stringify(contact)), headers: { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' },
  })).status, 415)
  assert.equal(writes.size, before)
  assert.equal((await request('/api/contact', { method: 'POST', body: { ...contact, message: '🌿'.repeat(5000) } })).status, 201)
})

test('privileged endpoints reject anonymous or non-admin sessions before database access', async () => {
  const denied = [
    ['GET', '/session'], ['GET', '/overview'], ['GET', '/members'], ['POST', '/members/search'],
    ['GET', `/members/${memberId}`], ['GET', `/members/${memberId}/photo`], ['POST', '/members'],
    ['PUT', `/members/${memberId}`], ['POST', `/members/${memberId}/accept`], ['PUT', '/account'], ['POST', '/accounts'],
  ]
  const before = calls.length
  for (const token of [undefined, tokenFor(visitor)]) {
    for (const [method, path] of denied) {
      const response = await request(`/api/admin${path}`, { method, token, ...(method !== 'GET' && { body: {} }) })
      assert.equal(response.status, 401, `${method} ${path}`)
      assert.equal(response.headers.get('cache-control'), 'no-store')
    }
  }
  assert.ok(calls.slice(before).every(({ path }) => path === '/auth/v1/user'))
})

test('admin allowlist and protected metadata work; a user-editable role does not', async () => {
  for (const user of [admin, staff, visitor]) {
    const login = await request('/api/admin/login', { method: 'POST', body: { email: user.email, password: 'synthetic-password' } })
    assert.equal(login.status, user === visitor ? 401 : 200)
    if (user === visitor) {
      assert.equal(login.headers.has('set-cookie'), false)
      continue
    }
    const cookie = login.headers.get('set-cookie')
    assert.match(cookie, /Path=\/api\/admin;/)
    assert.match(cookie, /HttpOnly; SameSite=Strict/)
    const session = await login.json()
    assert.deepEqual(Object.keys(session), ['email', 'expiresAt'])
    assert.ok(session.expiresAt - Date.now() <= 3_600_000)
  }
  const read = await request(`/api/admin/members/${memberId}`, { token: tokenFor(staff) })
  assert.equal(read.status, 200)
  assert.deepEqual(await read.json(), member)
  assert.equal(read.headers.get('cache-control'), 'no-store')
  const expiredToken = [...tokens.keys()].at(-1)
  const expired = await request('/api/admin/session', { token: expiredToken })
  assert.equal(expired.status, 401)
  assert.match(expired.headers.get('set-cookie'), /bde_admin=;/)
  const logout = await request('/api/admin/logout', { method: 'POST', token: tokenFor(admin), body: {} })
  assert.equal(logout.status, 200)
  assert.match(logout.headers.get('set-cookie'), /bde_admin=;/)
  assert.deepEqual(calls.at(-1), { path: '/auth/v1/logout', search: '?scope=local', method: 'POST', body: null })
})

test('admin search sends names only in JSON bodies, retaining count and status filtering', async () => {
  const query = 'Élise d’Aït'
  const response = await request('/api/admin/members/search', {
    method: 'POST', token: tokenFor(admin), body: { q: query, status: 'pending', page: 1 },
  })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { members: [member], total: 1, pageSize: 40 })
  const upstreamSearch = calls.at(-1)
  assert.equal(upstreamSearch.path, '/rest/v1/rpc/search_bde_members')
  assert.equal(upstreamSearch.method, 'POST')
  assert.equal(new URLSearchParams(upstreamSearch.search).get('status'), 'eq.pending')
  assert.deepEqual(upstreamSearch.body, { search_term: query })
  assert.equal(upstreamSearch.search.includes(encodeURIComponent(query)), false)
})

test('browser mutations require a same-origin context and security headers match both deployments', async () => {
  const before = calls.length
  for (const headers of [
    { Origin: 'https://example.test' },
    { Origin: 'null' },
    { 'Sec-Fetch-Site': 'same-site' },
  ]) {
    const response = await request('/api/admin/accounts', { method: 'POST', token: tokenFor(admin), body: {}, headers })
    assert.equal(response.status, 403)
    assert.equal(response.headers.has('access-control-allow-origin'), false)
    for (const [name, value] of Object.entries(responseHeaders)) assert.equal(response.headers.get(name), value)
  }
  assert.equal(calls.length, before)
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.deepEqual(config.routes[0].headers, responseHeaders)
  const [direct, reserved, rewrite] = config.routes.slice(1, 4)
  assert.equal(direct.status, 404)
  assert.match('/api/gateway', new RegExp(direct.src))
  assert.equal(reserved.status, 404)
  assert.deepEqual(reserved.has, [{ type: 'query', key: '__bde_route' }])
  assert.match('/api/contact', new RegExp(rewrite.src))
})

test('storage errors produce generic French feedback and redacted diagnostics', async (context) => {
  const log = context.mock.method(console, 'error', () => {})
  const response = await request('/api/contact', {
    method: 'POST', body: { ...contact, subject: 'Défaillance de stockage' },
  })
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { message: 'L’envoi est temporairement indisponible. Veuillez réessayer plus tard.' })
  assert.deepEqual(log.mock.calls.map(({ arguments: args }) => args), [
    ['[BDE] insert contact_messages failed 42501'],
  ])
})
