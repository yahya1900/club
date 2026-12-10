import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { committees, wholeBde } from '../shared/committees.js'
import { rules, validateSubmission } from '../shared/form-rules.js'
import { Arrow, PageIntro } from './PortalPages.jsx'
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

function Field({ name, label, error, limit, multiline, options, ...props }) {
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
        <select {...inputProps}>{options}</select>
      ) : multiline ? (
        <textarea {...inputProps} maxLength={limit} rows={5} />
      ) : (
        <input {...inputProps} maxLength={limit} />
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
  const preferredCommittee = committees.find(({ name }) => name === params.get('comite'))?.name ?? wholeBde
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('editing')
  const [formVersion, setFormVersion] = useState(0)
  const submission = useRef(null)
  const confirmation = useRef(null)
  const formElement = useRef(null)

  useEffect(() => () => submission.current?.abort(), [])

  useEffect(() => {
    if (status === 'sent') confirmation.current.focus()
  }, [status])

  useEffect(() => {
    if (formVersion > 0) formElement.current?.querySelector('input')?.focus()
  }, [formVersion])

  function showErrors(fieldErrors) {
    setErrors(fieldErrors)
    setNotice(validationMessage)
    const firstField = Object.keys(fieldErrors)[0]
    formElement.current?.elements.namedItem(firstField)?.focus()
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
    submission.current = request
    setNotice('')
    setErrors({})
    setStatus('sending')

    try {
      const response = await fetch(form.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
    return <Field name={name} limit={rules[type][name].max} error={errors[name] && t(errors[name])} {...props}
      label={t(props.label)} placeholder={props.placeholder && t(props.placeholder)} />
  }

  return (
    <section className="shell section public-form-page">
      <PageIntro title={t(form.title)}>{t(form.intro)}</PageIntro>
      <div className="public-form-layout">
      <div className="card submission-card" data-enter>
        {status === 'sent' ? (
          <div className="form-status form-success" role="status" ref={confirmation} tabIndex={-1}>
            <h2>{t(form.confirmation)}</h2>
            <p>{t(form.receipt)}</p>
            <button className="button" type="button" onClick={() => {
              setFormVersion((version) => version + 1)
              setStatus('editing')
            }}>{t(form.again)}</button>
          </div>
        ) : (
          <form key={formVersion} className="submission-form" ref={formElement} noValidate aria-busy={status === 'sending'} onSubmit={handleSubmit} onChange={(event) => {
            if (errors[event.target.name]) setErrors({ ...errors, [event.target.name]: '' })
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
              defaultValue: preferredCommittee,
              options: [
                <option key={wholeBde} value={wholeBde}>{t(wholeBde)}</option>,
                ...committees.map(({ name, category }) => <option key={name} value={name}>{name} · {t(category)}</option>),
              ],
            }) : field('subject', { label: 'Objet', placeholder: 'Sujet de votre demande' })}
            {isPartnership ? field('proposal', { label: 'Votre proposition', multiline: true, placeholder: 'Décrivez votre projet de soutien ou de collaboration…' }) : field('message', { label: 'Message', multiline: true, placeholder: 'Écrivez votre message au bureau…' })}
            <button className="button" type="submit" disabled={status === 'sending'}>
              {t(status === 'sending' ? 'Envoi en cours…' : form.submit)} <Arrow />
            </button>
          </form>
        )}
      </div>
      <aside className="public-note public-form-note" data-enter>
        <h2>{t(isPartnership ? 'Préparer votre proposition' : 'Préparer votre message')}</h2>
        <p>{t(isPartnership
          ? 'Pour préparer votre proposition, précisez l’objectif du projet, le soutien proposé et les dates dont vous disposez. Ces détails aideront le bureau à étudier votre demande.'
          : 'Indiquez votre comité ou le sujet qui vous intéresse dans votre message. Cela aide le bureau à comprendre votre demande et à l’orienter.')}</p>
      </aside>
      </div>
    </section>
  )
}
