import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CircleCheck, Send } from 'lucide-react'
import { committees, wholeBde } from '../shared/committees.js'
import { validateSubmission } from '../shared/form-rules.js'
import { Arrow, GlassButton, GlassIcon, GlassLink, GlassSelect } from './Glass.jsx'
import { PageIntro } from './PortalPages.jsx'
import { useLocale } from './i18n.jsx'

const forms = {
  contact: {
    title: 'Contact',
    intro: 'Une question sur la vie étudiante, l’inscription dans un comité ou les activités du bureau ? Écrivez directement au BDE FMDR.',
    endpoint: '/api/contact',
    submit: 'Envoyer mon message',
    confirmation: 'Message envoyé',
    receipt: 'Votre message a bien été transmis au bureau du BDE FMDR.',
    again: 'Envoyer un autre message',
  },
  partnership: {
    title: 'Partenariats',
    intro: 'Votre entreprise, association ou institution souhaite soutenir une initiative étudiante ? Présentez brièvement votre projet et le soutien envisagé. Si vous avez déjà un comité en tête, indiquez-le dans le formulaire.',
    endpoint: '/api/partnerships',
    submit: 'Envoyer ma proposition',
    confirmation: 'Proposition envoyée',
    receipt: 'Merci pour votre proposition de partenariat. Le bureau du BDE FMDR prendra contact avec vous prochainement.',
    again: 'Envoyer une autre proposition',
  },
}

const validationMessage = 'Veuillez vérifier les champs indiqués avant l’envoi.'
const networkMessage = 'L’envoi a échoué. Veuillez réessayer dans quelques instants.'

function Field({ name, label, error, multiline, options, ...props }) {
  const id = `submission-${name}`
  const inputProps = {
    ...props,
    id,
    name,
    required: true,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {options ? (
        <GlassSelect {...inputProps}>{options}</GlassSelect>
      ) : multiline ? (
        <textarea {...inputProps} rows={5} />
      ) : (
        <input {...inputProps} />
      )}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  )
}

export default function SubmissionPage({ type }) {
  const { t } = useLocale()
  const form = forms[type]
  const isPartnership = type === 'partnership'
  const [params] = useSearchParams()
  const preferredCommittee = committees.find(({ name }) => name === params.get('comite'))?.name
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('editing')
  const [formVersion, setFormVersion] = useState(0)
  const submission = useRef(null)
  const idempotencyKey = useRef(null)
  const confirmation = useRef(null)
  const formElement = useRef(null)
  const invalidField = useRef(null)

  useEffect(() => () => submission.current?.abort(), [])

  useEffect(() => {
    if (status === 'sent') confirmation.current.focus()
  }, [status])

  useEffect(() => {
    if (formVersion > 0) formElement.current?.querySelector('input')?.focus()
  }, [formVersion])

  useLayoutEffect(() => {
    if (!invalidField.current) return
    formElement.current?.elements.namedItem(invalidField.current)?.focus()
    invalidField.current = null
  }, [errors])

  function showErrors(fieldErrors) {
    invalidField.current = Object.keys(fieldErrors)[0]
    setErrors(fieldErrors)
    setNotice(validationMessage)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submission.current) return

    const { data, errors: fieldErrors } = validateSubmission(type, Object.fromEntries(new FormData(event.currentTarget)))
    if (Object.keys(fieldErrors).length) {
      showErrors(fieldErrors)
      return
    }

    const request = new AbortController()
    idempotencyKey.current ??= globalThis.crypto?.randomUUID?.()
    submission.current = request
    setNotice('')
    setErrors({})
    setStatus('sending')

    try {
      const response = await fetch(form.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idempotencyKey.current && { 'Idempotency-Key': idempotencyKey.current }),
        },
        body: JSON.stringify(data),
        signal: request.signal,
      })
      const result = await response.json()

      if (response.status === 201 && result.ok) {
        setStatus('sent')
        return
      }

      if (response.status === 422 && result.errors) {
        showErrors(result.errors)
      } else {
        setNotice(result.message ?? networkMessage)
      }
      setStatus('editing')
    } catch {
      if (!request.signal.aborted) {
        setNotice(networkMessage)
        setStatus('editing')
      }
    } finally {
      submission.current = null
    }
  }

  function field(name, props) {
    return <Field name={name} error={errors[name] && t(errors[name])} {...props}
      label={t(props.label)} placeholder={props.placeholder && t(props.placeholder)} />
  }

  const formContent = (
    <div className="submission-card">
        {status === 'sent' ? (
          <div className="form-status form-success" role="status" ref={confirmation} tabIndex={-1}>
            <GlassIcon icon={CircleCheck} />
            <h2>{t(form.confirmation)}</h2>
            <p>{t(form.receipt)}</p>
            <GlassButton variant="primary" onClick={() => {
              idempotencyKey.current = null
              setFormVersion((version) => version + 1)
              setStatus('editing')
            }}>{t(form.again)}</GlassButton>
          </div>
        ) : (
          <form key={formVersion} className="submission-form" ref={formElement} noValidate aria-busy={status === 'sending'} onSubmit={handleSubmit} onChange={(event) => {
            if (errors[event.target.name]) setErrors((current) => ({ ...current, [event.target.name]: '' }))
            if (notice) setNotice('')
          }}>
            {notice && <p className="form-status form-error" role="alert">{t(notice)}</p>}
            {isPartnership && field('organization', { label: 'Organisation', autoComplete: 'organization', placeholder: 'Nom de votre organisation' })}
            <div className="form-row">
              {field('name', { label: isPartnership ? 'Nom du contact' : 'Nom', autoComplete: 'name', placeholder: 'Votre nom complet' })}
              {field('email', { label: 'E-mail', type: 'email', autoComplete: 'email', placeholder: isPartnership ? 'contact@organisation.ma' : 'etudiant@um5.ac.ma' })}
            </div>
            {isPartnership ? field('committee', {
              label: 'Comité concerné',
              defaultValue: preferredCommittee ?? wholeBde,
              options: [
                <option key={wholeBde} value={wholeBde}>{t(wholeBde)}</option>,
                ...committees.map(({ name, category }) => <option key={name} value={name}>{name} · {t(category)}</option>),
              ],
            }) : field('subject', {
              label: 'Objet',
              placeholder: 'Sujet de votre demande',
              defaultValue: preferredCommittee ? t('Rejoindre {committee}', { committee: preferredCommittee }) : undefined,
            })}
            {isPartnership ? field('proposal', { label: 'Votre proposition', multiline: true, placeholder: 'Décrivez votre projet de soutien ou de collaboration…' }) : field('message', { label: 'Message', multiline: true, placeholder: 'Écrivez votre message au bureau…' })}
            <GlassButton variant="primary" type="submit" disabled={status === 'sending'}>
              {t(status === 'sending' ? 'Envoi en cours…' : form.submit)} <Send aria-hidden="true" />
            </GlassButton>
          </form>
        )}
    </div>
  )

  const note = (
      <aside className="public-note public-form-note">
        <h2>{t(isPartnership ? 'Préparer votre proposition' : 'Préparer votre message')}</h2>
        <p>{t(isPartnership
          ? 'Pour préparer votre proposition, précisez l’objectif du projet, le soutien proposé et les dates dont vous disposez. Ces détails aideront le bureau à étudier votre demande.'
          : 'Indiquez votre comité ou le sujet qui vous intéresse dans votre message. Cela aide le bureau à comprendre votre demande et à l’orienter.')}</p>
      </aside>
  )

  return isPartnership ? (
    <>
      <section className="partner-hero" data-hero aria-labelledby="partner-title">
        <div className="shell partner-poster">
          <div className="partner-poster-copy">
            <h1 id="partner-title" data-hero-copy><span>{t('Devenir')}{' '}</span>{t('partenaire')}</h1>
            <p data-hero-copy>{t(form.intro)}</p>
            <div data-hero-copy>
              <GlassLink href="#formulaire-partenariat" variant="on-dark">{t('Proposer un partenariat')} <Arrow direction="down" /></GlassLink>
            </div>
          </div>
        </div>
        <div className="partner-poster-photo" data-hero-photo>
          <img src="/images/partenariat-poignee.webp" width="1500" height="500" alt="" fetchPriority="high" decoding="async" />
        </div>
      </section>
      <section id="formulaire-partenariat" className="shell section partner-workspace" tabIndex={-1}
        aria-labelledby="partnership-form-title">
        <div className="partner-form-panel">
          <h2 id="partnership-form-title">{t(form.title)}</h2>
          {formContent}
        </div>
        {note}
      </section>
    </>
  ) : (
    <section className="contact-page">
      <div className="shell section">
        <div className="contact-panel" data-hero>
          <div className="contact-visual" data-hero-photo>
            <picture>
              <source media="(max-width: 680px), (min-width: 900px)" srcSet="/images/combine-contact-large.webp" />
              <img src="/images/combine-contact.webp" width="480" height="720" alt="" decoding="async" />
            </picture>
          </div>
          <div className="contact-content" data-hero-copy>
            <PageIntro title={t(form.title)}>{t(form.intro)}</PageIntro>
            {formContent}
          </div>
        </div>
        {note}
      </div>
    </section>
  )
}
