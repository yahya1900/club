import { useCallback, useEffect, useState } from 'react'
import { adminPassword, rules } from '../shared/form-rules.js'
import { Arrow, PageIntro } from './PortalPages.jsx'

const statusLabels = { all: 'Tous', pending: 'En attente', accepted: 'Acceptés' }
const requestError = 'Connexion au serveur impossible. Réessayez dans quelques instants.'

async function request(path, { body, signal } = {}) {
  const response = await fetch(`/api/admin${path}`, {
    signal,
    ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.message ?? requestError), { status: response.status, fields: data?.errors })
  }
  return data
}

function AdminLogin({ onLogin, startupError }) {
  const [error, setError] = useState(startupError)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      onLogin(await request('/login', { body: data }))
    } catch (error) {
      setError(error.status ? error.message : requestError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="shell section form-page">
      <PageIntro title="Espace administration">Connectez-vous pour gérer les membres du BDE.</PageIntro>
      <form className="card submission-card submission-form" aria-busy={busy} onSubmit={submit}>
        {error && <p className="form-status form-error" role="alert">{error}</p>}
        <label className="field">Adresse e-mail
          <input name="email" type="email" autoComplete="username" maxLength={254} required />
        </label>
        <label className="field">Mot de passe
          <input name="password" type="password" autoComplete="current-password" maxLength={1024} required />
        </label>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Connexion en cours…' : 'Se connecter'} <Arrow /></button>
      </form>
    </section>
  )
}

function AdminAccountForm({ onExpired }) {
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    setFeedback(null)
    try {
      await request('/accounts', { body: data })
      form.reset()
      setFeedback({ text: `Le compte de ${data.email.trim()} a été créé.` })
    } catch (error) {
      if (error.status === 401) return onExpired()
      setFeedback({ error: true, text: error.status ? error.message : requestError, fields: error.fields })
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="card submission-card admin-account">
      <summary>Créer un compte</summary>
      <form className="submission-form" aria-label="Créer un compte administrateur" aria-busy={busy} onSubmit={submit}>
        <p>Le nouveau compte aura accès à cet espace d’administration.</p>
        {feedback && <p className={`form-status ${feedback.error ? 'form-error' : 'form-success'}`}
          id="admin-account-feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
        <div className="form-row">
          <label className="field">Adresse e-mail
            <input name="email" type="email" autoComplete="off" maxLength={rules.adminAccount.email.max} required
              aria-invalid={feedback?.fields?.email ? true : undefined}
              aria-describedby={feedback?.fields?.email ? 'admin-account-feedback' : undefined} />
          </label>
          <label className="field">Mot de passe
            <input name="password" type="password" autoComplete="new-password" minLength={adminPassword.min}
              maxLength={adminPassword.maxBytes} required aria-invalid={feedback?.fields?.password ? true : undefined}
              aria-describedby={feedback?.fields?.password ? 'admin-account-feedback' : undefined} />
          </label>
        </div>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Création en cours…' : 'Créer le compte admin'} <Arrow /></button>
      </form>
    </details>
  )
}

function MemberForm({ onSaved, onExpired }) {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError(null)
    try {
      await request('/members', { body: data })
      form.reset()
      onSaved()
    } catch (error) {
      if (error.status === 401) return onExpired()
      setError(error)
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card submission-card submission-form member-form" aria-labelledby="member-add-title" aria-busy={busy} onSubmit={submit}>
      <h2 id="member-add-title">Ajouter un membre</h2>
      {error && <p className="form-status form-error" id="member-form-error" role="alert">{error.status ? error.message : requestError}</p>}
      <label className="field">Nom complet
        <input name="name" maxLength={rules.member.name.max} required aria-invalid={error?.fields?.name ? true : undefined} />
      </label>
      <label className="field">Adresse e-mail
        <input name="email" type="email" maxLength={rules.member.email.max} required
          aria-invalid={error?.fields?.email ? true : undefined}
          aria-describedby={error?.fields?.email ? 'member-form-error' : undefined} />
      </label>
      <label className="field">Comité
        <select name="committee" required>
          {rules.member.committee.options.map((committee) => <option key={committee}>{committee}</option>)}
        </select>
      </label>
      <label className="field">Statut
        <select name="status" required>
          <option value="pending">En attente</option>
          <option value="accepted">Accepté</option>
        </select>
      </label>
      <button className="button" type="submit" disabled={busy}>{busy ? 'Ajout en cours…' : 'Ajouter le membre'} <Arrow /></button>
    </form>
  )
}

function AdminDashboard({ onExpired }) {
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)
  const [listError, setListError] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [pendingId, setPendingId] = useState(null)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setResult(null)
    setListError('')
    request(`/members?status=${filter}&page=${page}`, { signal: controller.signal }).then((data) => {
      if (controller.signal.aborted) return
      const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize))
      if (page > lastPage) setPage(lastPage)
      else setResult(data)
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status === 401) return onExpired()
      setListError(error.status ? error.message : requestError)
    })
    return () => controller.abort()
  }, [filter, page, version, onExpired])

  function refresh() {
    setVersion((value) => value + 1)
  }

  async function accept(member) {
    if (pendingId) return
    setPendingId(member.id)
    setFeedback(null)
    try {
      await request(`/members/${member.id}/accept`, { body: {} })
      setFeedback({ text: `${member.name} figure dans la liste des membres acceptés.` })
      refresh()
    } catch (error) {
      if (error.status === 401) return onExpired()
      setFeedback({ error: true, text: error.status ? error.message : requestError })
    } finally {
      setPendingId(null)
    }
  }

  async function logout() {
    setSigningOut(true)
    try {
      await request('/logout', { body: {} })
      onExpired()
    } catch {
      setFeedback({ error: true, text: requestError })
      setSigningOut(false)
    }
  }

  return (
    <section className="shell section">
      <div className="admin-heading">
        <PageIntro title="Gestion des membres">Ajoutez les membres du BDE et validez les dossiers en attente.</PageIntro>
        <button className="hero-team-link" type="button" disabled={signingOut} onClick={logout}>Se déconnecter</button>
      </div>
      <AdminAccountForm onExpired={onExpired} />
      {feedback && <p className={`form-status admin-feedback ${feedback.error ? 'form-error' : 'form-success'}`}
        role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      <div className="admin-layout">
        <MemberForm onExpired={onExpired} onSaved={() => {
          setFilter('all')
          setPage(1)
          setFeedback({ text: 'Le membre a été ajouté.' })
          refresh()
        }} />
        <section className="card admin-members" aria-labelledby="member-list-title">
          <div className="admin-list-header">
            <h2 id="member-list-title">Membres</h2>
            <div className="filters" role="group" aria-label="Filtrer par statut">
              {Object.entries(statusLabels).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={filter === value} onClick={() => {
                  setFilter(value)
                  setPage(1)
                }}>{label}</button>
              ))}
            </div>
          </div>
          {listError ? (
            <div className="admin-list-message"><p role="alert">{listError}</p><button className="hero-team-link" type="button" onClick={refresh}>Réessayer</button></div>
          ) : !result ? (
            <p className="admin-list-message" role="status">Chargement des membres…</p>
          ) : result.members.length ? (
            <>
              <ul className="admin-member-list" aria-label="Liste des membres">
                {result.members.map((member) => (
                  <li className="admin-member" key={member.id}>
                    <div className="admin-member-identity"><strong>{member.name}</strong><p>{member.email}</p></div>
                    <p className="admin-member-committee">{member.committee}</p>
                    <span className="member-status" data-accepted={member.status === 'accepted'}>
                      {member.status === 'accepted' ? 'Accepté' : 'En attente'}
                    </span>
                    {member.status === 'pending' && <button type="button" className="hero-team-link" disabled={Boolean(pendingId)}
                      aria-label={`Accepter ${member.name}`} onClick={() => accept(member)}>{pendingId === member.id ? 'Validation…' : 'Accepter'}</button>}
                  </li>
                ))}
              </ul>
              <div className="admin-pagination">
                <p role="status">{result.total} {result.total === 1 ? 'membre' : 'membres'}</p>
                {result.total > result.pageSize && <div className="filters">
                  <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
                  <button type="button" disabled={page * result.pageSize >= result.total} onClick={() => setPage(page + 1)}>Suivant</button>
                </div>}
              </div>
            </>
          ) : <p className="admin-list-message" role="status">Aucun membre dans cette liste.</p>}
        </section>
      </div>
    </section>
  )
}

export default function AdminPage() {
  const [session, setSession] = useState(undefined)
  const [startupError, setStartupError] = useState('')
  const expired = useCallback(() => setSession(null), [])

  useEffect(() => {
    const controller = new AbortController()
    request('/session', { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setSession(data)
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status !== 401) setStartupError(error.status ? error.message : requestError)
      setSession(null)
    })
    return () => controller.abort()
  }, [])

  if (session === undefined) return <p className="shell section" role="status">Vérification de la connexion…</p>
  return session ? <AdminDashboard onExpired={expired} /> : <AdminLogin onLogin={setSession} startupError={startupError} />
}
