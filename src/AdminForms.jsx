import { useEffect, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { adminPassword, memberPhoto, rules } from '../shared/form-rules.js'
import { adminError, adminPaths, adminRequest, useAdminQuery } from './admin-data.js'
import { Arrow, GlassButton, GlassIcon, GlassLink, GlassSelect } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

export function AdminLogin({ onLogin, startupError }) {
  const { t } = useLocale()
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
        <h1 id="admin-login-title">{t('Espace administration')}</h1>
        <p>{t('Connectez-vous pour gérer les adhésions et les comptes du BDE.')}</p>
        <form className="admin-fields" aria-busy={busy} onSubmit={submit}>
          {error && <p className="form-status form-error" role="alert">{t(error)}</p>}
          <label className="field">{t('Adresse e-mail')}
            <input name="email" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label className="field">{t('Mot de passe')}
            <input name="password" type="password" autoComplete="current-password" maxLength={1024} required />
          </label>
          <GlassButton variant="primary" type="submit" disabled={busy}>{t(busy ? 'Connexion en cours…' : 'Se connecter')} <Arrow /></GlassButton>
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

function MemberPublication({ record, onExpired, onSaved, disabled }) {
  const { t } = useLocale()
  const path = `/members/${record.id}/publication`
  const { data, error, reload } = useAdminQuery(path, onExpired)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)

  async function changeVisibility() {
    setSaving(true)
    setNotice(null)
    try {
      const saved = await adminRequest(path, { method: 'PUT', body: { is_public: !data.is_public, updated_at: record.updated_at } })
      onSaved(saved.updated_at)
      reload()
    } catch (failure) {
      if (failure.status === 401) return onExpired()
      setNotice(adminError(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="member-publication">
      <h3>{t('Équipe publique')}</h3>
      <p className="field-hint">{t('Le site affiche le nom, le comité, le rôle, la description et la photo des profils publiés.')}</p>
      {error || notice ? <p className="field-error" role="alert">{t(error ?? notice)}</p> : null}
      {data && <div className="member-publication-controls">
        <span role="status">{t(data.is_public ? 'Profil publié' : 'Profil privé')}</span>
        <GlassButton onClick={changeVisibility} disabled={disabled || saving}>
          {t(data.is_public ? 'Retirer du site' : 'Publier sur le site')}
        </GlassButton>
      </div>}
      {!data && !error && <p className="field-hint" role="status">{t('Chargement de la publication…')}</p>}
    </div>
  )
}

export function MemberForm({ member, onExpired }) {
  const { t } = useLocale()
  const [record, setRecord] = useState(member)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [removedPhoto, setRemovedPhoto] = useState(false)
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
      if (record) {
        setRecord(await adminRequest(`/members/${record.id}`, {
          method: 'PUT', body: { ...body, updated_at: record.updated_at, removePhoto: removedPhoto },
        }))
        photoInput.current.value = ''
        setRemovedPhoto(false)
      } else {
        await adminRequest('/members', { body })
        form.reset()
      }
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
    if (!selectedPhoto && record?.photo_type) setRemovedPhoto(true)
    photoInput.current.value = ''
    setSelectedPhoto(null)
    if (error?.fields?.photo) setError(null)
    photoInput.current.focus()
  }

  const fieldError = (field) => error?.fields?.[field] ? 'member-form-error' : undefined
  const currentPhoto = !removedPhoto && record?.photo_type && `/api/admin/members/${record.id}/photo?v=${encodeURIComponent(record.updated_at)}`
  const displayedPhoto = preview || currentPhoto

  return (
    <form className="admin-member-form" aria-label={t(record ? 'Modifier le membre' : 'Ajouter un membre')} aria-busy={busy} onSubmit={submit}>
      {error && <p className="form-status form-error" id="member-form-error" role="alert">{t(adminError(error))}</p>}
      {saved && <div className="form-status form-success" role="status">
        <p>{t(record ? 'La fiche de {name} a été mise à jour.' : '{name} a été ajouté à l’annuaire.', saved)}</p>
        <GlassLink to={saved.pending ? adminPaths.pending : adminPaths.directory}>
          {t(saved.pending ? 'Voir les dossiers à valider' : 'Voir l’annuaire')} <Arrow />
        </GlassLink>
      </div>}
      <div className="admin-member-form-grid">
        <section className="panel admin-form-panel admin-fields" aria-labelledby="member-details-title">
          <h2 id="member-details-title">{t('Informations du membre')}</h2>
          <label className="field">{t('Nom complet')}
            <input name="name" defaultValue={record?.name} autoComplete="off" maxLength={rules.member.name.max} required
              aria-invalid={Boolean(fieldError('name'))} aria-describedby={fieldError('name')} />
          </label>
          <label className="field">{t('Adresse e-mail')}
            <input name="email" defaultValue={record?.email} type="email" autoComplete="off" maxLength={rules.member.email.max} required
              aria-invalid={Boolean(fieldError('email'))} aria-describedby={fieldError('email')} />
          </label>
          <div className="form-row">
            <label className="field">{t('Comité')}
              <GlassSelect name="committee" defaultValue={record?.committee} required>
                {rules.member.committee.options.map((committee) => <option key={committee} value={committee}>{t(committee)}</option>)}
              </GlassSelect>
            </label>
            <label className="field">{t(record ? 'Statut' : 'Statut initial')}
              <GlassSelect name="status" defaultValue={record?.status} required>
                <option value="pending">{t('En attente')}</option>
                <option value="accepted">{t('Accepté')}</option>
              </GlassSelect>
            </label>
          </div>
          <h2 className="admin-form-subheading">{t('Coordonnées et études')}</h2>
          <div className="form-row">
            <label className="field"><span>{t('Âge')} <small>{t('facultatif')}</small></span>
              <input name="age" defaultValue={record?.age ?? ''} type="number" min={rules.member.age.min} max={rules.member.age.max} step="1"
                aria-invalid={Boolean(fieldError('age'))} aria-describedby={fieldError('age')} />
            </label>
            <label className="field"><span>{t('Téléphone')} <small>{t('facultatif')}</small></span>
              <input name="phone" type="tel" defaultValue={record?.phone ?? ''} maxLength={rules.member.phone.max}
                aria-invalid={Boolean(fieldError('phone'))} aria-describedby={fieldError('phone')} />
            </label>
          </div>
          <label className="field"><span>{t('Année d’études')} <small>{t('facultative')}</small></span>
            <input name="study_year" defaultValue={record?.study_year ?? ''} maxLength={rules.member.study_year.max}
              placeholder={t('Ex. 3e année')} aria-invalid={Boolean(fieldError('study_year'))} aria-describedby={fieldError('study_year')} />
          </label>
          <label className="field"><span>{t('Rôle au BDE')} <small>{t('facultatif')}</small></span>
            <input name="bde_role" defaultValue={record?.bde_role ?? ''} maxLength={rules.member.bde_role.max}
              placeholder={t('Ex. Responsable logistique')} aria-invalid={Boolean(fieldError('bde_role'))} aria-describedby={fieldError('bde_role')} />
          </label>
        </section>
        <section className="panel admin-form-panel admin-fields" aria-labelledby="member-profile-title">
          <h2 id="member-profile-title">{t('Profil')}</h2>
          <div className="admin-upload">
            {displayedPhoto ? <img className="admin-upload-preview" src={displayedPhoto} width="64" height="64" alt={t('Aperçu de la photo')} /> :
              <GlassIcon className="admin-upload-preview" icon={ImagePlus} />}
            <div className="admin-upload-fields">
              <label className="field" htmlFor="member-photo">{t('Photo')} <small>{t('facultative')}</small></label>
              <input ref={photoInput} id="member-photo" name="photo" type="file" accept={memberPhoto.types.join(',')}
                onChange={(event) => setSelectedPhoto(event.target.files[0] ?? null)} aria-invalid={Boolean(fieldError('photo'))}
                aria-describedby={fieldError('photo') ? 'member-photo-hint member-form-error' : 'member-photo-hint'} />
              {(selectedPhoto || currentPhoto) && <GlassButton disabled={busy} onClick={removePhoto}>{t('Retirer la photo')}</GlassButton>}
            </div>
            <small className="field-hint" id="member-photo-hint">{t('JPEG, PNG ou WebP, jusqu’à 2 Mo.')}</small>
          </div>
          <label className="field"><span>{t('Description')} <small>{t('facultative')}</small></span>
            <textarea name="description" defaultValue={record?.description ?? ''} rows={4} maxLength={rules.member.description.max}
              aria-invalid={Boolean(fieldError('description'))} aria-describedby={fieldError('description')} />
          </label>
          {record?.status === 'accepted' && <MemberPublication record={record} onExpired={onExpired} disabled={busy}
            onSaved={(updated_at) => setRecord((current) => ({ ...current, updated_at }))} />}
        </section>
      </div>
      <div className="admin-form-actions">
        <GlassLink to={adminPaths.directory}>{t('Retour à l’annuaire')}</GlassLink>
        <GlassButton variant="primary" type="submit" disabled={busy}>
          {record ? t(busy ? 'Enregistrement…' : 'Enregistrer les modifications') : t(busy ? 'Ajout en cours…' : 'Ajouter le membre')} <Arrow />
        </GlassButton>
      </div>
    </form>
  )
}

export function AdminAccountForm({ onExpired }) {
  const { t, number } = useLocale()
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
      setFeedback({ text: 'Le compte de {email} a été créé.', values: { email: body.email.trim() } })
    } catch (error) {
      if (error.status === 401) return onExpired()
      setFeedback({ error: true, text: adminError(error), fields: error.fields })
      if (error.fields) form.elements.namedItem(Object.keys(error.fields)[0])?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="panel admin-form-panel admin-fields admin-account-form" aria-label={t('Créer un compte administrateur')}
      aria-busy={busy} onSubmit={submit}>
      <h2>{t('Créer un autre compte')}</h2>
      {feedback && <p className={`form-status ${feedback.error ? 'form-error' : 'form-success'}`}
        id="admin-account-feedback" role={feedback.error ? 'alert' : 'status'}>{t(feedback.text, feedback.values)}</p>}
      <label className="field">{t('Adresse e-mail')}
        <input name="email" type="email" autoComplete="off" maxLength={rules.adminAccount.email.max} required
          aria-invalid={Boolean(feedback?.fields?.email)} aria-describedby={feedback?.fields?.email ? 'admin-account-feedback' : undefined} />
      </label>
      <label className="field">{t('Mot de passe')}
        <input name="password" type="password" autoComplete="new-password" minLength={adminPassword.min}
          maxLength={adminPassword.maxBytes} required aria-invalid={Boolean(feedback?.fields?.password)}
          aria-describedby={feedback?.fields?.password ? 'admin-account-feedback admin-password-hint' : 'admin-password-hint'} />
        <small className="field-hint" id="admin-password-hint">{t('Au moins {min} caractères.', { min: number(adminPassword.min) })}</small>
      </label>
      <GlassButton variant="primary" type="submit" disabled={busy}>{t(busy ? 'Création en cours…' : 'Créer le compte admin')} <Arrow /></GlassButton>
    </form>
  )
}

function AccountChangeForm({ kind, onAccountChanged, onExpired }) {
  const { t } = useLocale()
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const isEmail = kind === 'email'
  const heading = isEmail ? 'Modifier mon adresse e-mail' : 'Modifier mon mot de passe'
  const feedbackId = `admin-account-change-${kind}`

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const { confirmation, ...body } = Object.fromEntries(new FormData(form))
    if (!isEmail && confirmation !== body.password) {
      const error = 'Les mots de passe ne correspondent pas.'
      setFeedback({ error: true, text: error, field: 'confirmation' })
      form.elements.confirmation.focus()
      return
    }
    setFeedback(null)
    setBusy(true)
    try {
      const account = await adminRequest('/account', { method: 'PUT', body: { ...body, kind } })
      onAccountChanged(account)
      form.reset()
      setFeedback({ text: isEmail ? (account.emailPending
        ? 'Suivez les instructions de confirmation envoyées par e-mail pour terminer le changement.'
        : 'Votre adresse e-mail a été modifiée.') : 'Votre mot de passe a été modifié.' })
    } catch (error) {
      if (error.status === 401) return onExpired()
      const field = Object.keys(error.fields ?? {})[0]
      setFeedback({ error: true, text: adminError(error), field })
      if (field) form.elements.namedItem(field)?.focus()
    } finally {
      setBusy(false)
    }
  }

  const invalidField = (field) => feedback?.field === field ? { 'aria-invalid': true, 'aria-describedby': feedbackId } : {}

  return (
    <form className="panel admin-form-panel admin-fields" aria-label={t(heading)} aria-busy={busy} onSubmit={submit}>
      <h2>{t(heading)}</h2>
      {feedback && <p className={`form-status ${feedback.error ? 'form-error' : 'form-success'}`} id={feedbackId}
        role={feedback.error ? 'alert' : 'status'}>{t(feedback.text)}</p>}
      <label className="field">{t('Mot de passe actuel')}
        <input name="currentPassword" type="password" autoComplete="current-password" maxLength={1024} required {...invalidField('currentPassword')} />
      </label>
      {isEmail ? <label className="field">{t('Nouvelle adresse e-mail')}
        <input name="email" type="email" autoComplete="email" maxLength={rules.adminAccount.email.max} required {...invalidField('email')} />
      </label> : <>
        <label className="field">{t('Nouveau mot de passe')}
          <input name="password" type="password" autoComplete="new-password" minLength={adminPassword.min}
            maxLength={adminPassword.maxBytes} required {...invalidField('password')} />
        </label>
        <label className="field">{t('Confirmer le nouveau mot de passe')}
          <input name="confirmation" type="password" autoComplete="new-password" minLength={adminPassword.min}
            maxLength={adminPassword.maxBytes} required {...invalidField('confirmation')} />
        </label>
      </>}
      <GlassButton variant="primary" type="submit" disabled={busy}>{t(busy ? 'Enregistrement…' : isEmail ? 'Enregistrer l’adresse e-mail' : 'Enregistrer le mot de passe')}</GlassButton>
    </form>
  )
}

export function AdminAccountSettings({ session, onAccountChanged, onExpired }) {
  const { t } = useLocale()

  return (
    <div className="admin-page-stack">
      <section className="admin-page-stack" aria-labelledby="admin-own-account-title">
        <div className="admin-account-intro">
          <h2 id="admin-own-account-title">{t('Mon compte admin')}</h2>
          <p>{t('Adresse actuelle : {email}', { email: `\u2068${session.email}\u2069` })}</p>
        </div>
        <div className="admin-member-form-grid">
          <AccountChangeForm kind="email" onAccountChanged={onAccountChanged} onExpired={onExpired} />
          <AccountChangeForm kind="password" onAccountChanged={onAccountChanged} onExpired={onExpired} />
        </div>
      </section>
      <AdminAccountForm onExpired={onExpired} />
    </div>
  )
}
