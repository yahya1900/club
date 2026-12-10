import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminPassword, memberPhoto, rules } from '../shared/form-rules.js'
import { adminError, adminPaths, adminRequest } from './admin-data.js'
import { Arrow } from './PortalPages.jsx'

export function AdminLogin({ onLogin, startupError }) {
  const [error, setError] = useState(startupError)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {
      onLogin(await adminRequest('/login', { body }))
    } catch (error) {
      setError(adminError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-login panel" aria-labelledby="admin-login-title">
      <div className="admin-login-content">
        <h1 id="admin-login-title">Espace administration</h1>
        <p>Connectez-vous pour gérer les adhésions et les comptes du BDE.</p>
        <form className="admin-fields" aria-busy={busy} onSubmit={submit}>
          {error && <p className="form-status form-error" role="alert">{error}</p>}
          <label className="field">Adresse e-mail
            <input name="email" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label className="field">Mot de passe
            <input name="password" type="password" autoComplete="current-password" maxLength={1024} required />
          </label>
          <button className="button" type="submit" disabled={busy}>{busy ? 'Connexion en cours…' : 'Se connecter'} <Arrow /></button>
        </form>
      </div>
      <img src="/images/vie-etudiante.jpg" className="admin-login-photo" alt="" width="1152" height="1536" />
    </section>
  )
}

function photoError(file) {
  if (!memberPhoto.types.includes(file.type)) return 'Choisissez une image JPEG, PNG ou WebP.'
  if (file.size > memberPhoto.maxBytes) return 'La photo doit faire 2 Mo maximum.'
  if (!file.size) return 'La photo est vide.'
}

function readMemberPhoto(file) {
  return new Promise((resolve, reject) => {
    const rejectPhoto = (message) => reject(Object.assign(new Error(message), { fields: { photo: message } }))
    const issue = photoError(file)
    if (issue) return rejectPhoto(issue)

    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => rejectPhoto('Impossible de lire la photo sélectionnée.')
    reader.readAsDataURL(file)
  })
}

export function MemberForm({ onExpired }) {
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const photoInput = useRef(null)

  useEffect(() => {
    if (!selectedPhoto || photoError(selectedPhoto)) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(selectedPhoto)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [selectedPhoto])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const { photo, ...body } = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError(null)
    setSaved(null)
    try {
      if (photo?.name) body.photo = await readMemberPhoto(photo)
      await adminRequest('/members', { body })
      form.reset()
      setSelectedPhoto(null)
      setSaved({ name: body.name.trim(), pending: body.status === 'pending' })
    } catch (error) {
      if (error.status === 401) return onExpired()
      setError(error)
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus()
    } finally {
      setBusy(false)
    }
  }

  function removePhoto() {
    photoInput.current.value = ''
    setSelectedPhoto(null)
    if (error?.fields?.photo) setError(null)
    photoInput.current.focus()
  }

  const fieldError = (field) => error?.fields?.[field] ? 'member-form-error' : undefined

  return (
    <form className="admin-member-form" aria-label="Ajouter un membre" aria-busy={busy} onSubmit={submit}>
      {error && <p className="form-status form-error" id="member-form-error" role="alert">{adminError(error)}</p>}
      {saved && <div className="form-status form-success" role="status">
        <p><strong>{saved.name}</strong> a été ajouté à l’annuaire.</p>
        <Link className="admin-inline-link" to={saved.pending ? adminPaths.pending : adminPaths.directory}>
          {saved.pending ? 'Voir les dossiers à valider' : 'Voir l’annuaire'} <Arrow />
        </Link>
      </div>}
      <div className="admin-member-form-grid">
        <section className="panel admin-form-panel admin-fields" aria-labelledby="member-details-title">
          <h2 id="member-details-title">Informations du membre</h2>
          <label className="field">Nom complet
            <input name="name" autoComplete="off" maxLength={rules.member.name.max} required
              aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name')} />
          </label>
          <label className="field">Adresse e-mail
            <input name="email" type="email" autoComplete="off" maxLength={rules.member.email.max} required
              aria-invalid={Boolean(fieldError('email'))} aria-describedby={fieldError('email')} />
          </label>
          <div className="form-row">
            <label className="field">Comité
              <select name="committee" required>
                {rules.member.committee.options.map((committee) => <option key={committee}>{committee}</option>)}
              </select>
            </label>
            <label className="field">Statut initial
              <select name="status" required>
                <option value="pending">En attente</option>
                <option value="accepted">Accepté</option>
              </select>
            </label>
          </div>
        </section>
        <section className="panel admin-form-panel admin-fields" aria-labelledby="member-profile-title">
          <h2 id="member-profile-title">Profil</h2>
          <div className="admin-upload">
            {preview ? <img className="admin-upload-preview" src={preview} width="64" height="64" alt="Aperçu de la photo" /> :
              <span className="admin-upload-preview admin-upload-placeholder" aria-hidden="true">＋</span>}
            <div className="admin-upload-fields">
              <label className="field" htmlFor="member-photo">Photo <small>facultative</small></label>
              <input ref={photoInput} id="member-photo" name="photo" type="file" accept={memberPhoto.types.join(',')}
                onChange={(event) => setSelectedPhoto(event.target.files[0] ?? null)} aria-invalid={Boolean(fieldError('photo'))}
                aria-describedby={fieldError('photo') ? 'member-photo-hint member-form-error' : 'member-photo-hint'} />
              {selectedPhoto && <button className="admin-inline-link" type="button" disabled={busy} onClick={removePhoto}>Retirer la photo</button>}
            </div>
            <small className="field-hint" id="member-photo-hint">JPEG, PNG ou WebP, jusqu’à 2 Mo.</small>
          </div>
          <label className="field"><span>Description <small>facultative</small></span>
            <textarea name="description" rows={4} maxLength={rules.member.description.max}
              aria-invalid={Boolean(fieldError('description'))} aria-describedby={fieldError('description')} />
          </label>
        </section>
      </div>
      <div className="admin-form-actions">
        <Link to={adminPaths.directory} className="admin-secondary">Retour à l’annuaire</Link>
        <button className="button" type="submit" disabled={busy}>{busy ? 'Ajout en cours…' : 'Ajouter le membre'} <Arrow /></button>
      </div>
    </form>
  )
}

export function AdminAccountForm({ onExpired }) {
  const [feedback, setFeedback] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form))
    setBusy(true)
    setFeedback(null)
    try {
      await adminRequest('/accounts', { body })
      form.reset()
      setFeedback({ text: `Le compte de ${body.email.trim()} a été créé.` })
    } catch (error) {
      if (error.status === 401) return onExpired()
      setFeedback({ error: true, text: adminError(error), fields: error.fields })
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel admin-form-panel admin-fields admin-account-form" aria-label="Créer un compte administrateur"
      aria-busy={busy} onSubmit={submit}>
      {feedback && <p className={`form-status ${feedback.error ? 'form-error' : 'form-success'}`}
        id="admin-account-feedback" role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      <label className="field">Adresse e-mail
        <input name="email" type="email" autoComplete="off" maxLength={rules.adminAccount.email.max} required
          aria-invalid={Boolean(feedback?.fields?.email)} aria-describedby={feedback?.fields?.email ? 'admin-account-feedback' : undefined} />
      </label>
      <label className="field">Mot de passe
        <input name="password" type="password" autoComplete="new-password" minLength={adminPassword.min}
          maxLength={adminPassword.maxBytes} required aria-invalid={Boolean(feedback?.fields?.password)}
          aria-describedby={feedback?.fields?.password ? 'admin-account-feedback admin-password-hint' : 'admin-password-hint'} />
        <small className="field-hint" id="admin-password-hint">Au moins {adminPassword.min} caractères.</small>
      </label>
      <button className="button" type="submit" disabled={busy}>{busy ? 'Création en cours…' : 'Créer le compte admin'} <Arrow /></button>
    </form>
  )
}
