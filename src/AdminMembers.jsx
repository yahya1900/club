import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { rules } from '../shared/form-rules.js'
import { adminError, adminPaths, adminRequest, memberEditPath, useAdminQuery } from './admin-data.js'
import { Arrow } from './PortalPages.jsx'
import { useLocale } from './i18n.jsx'

const statusFilters = { all: 'Tous', pending: 'En attente', accepted: 'Acceptés' }
export function MemberListMessage({ title, children, symbol = '≡' }) {
  const { t } = useLocale()
  return (
    <div className="admin-list-message">
      <span className="admin-empty-icon" aria-hidden="true">{symbol}</span>
      <p><strong>{t(title)}</strong></p>
      {children}
    </div>
  )
}

export function MemberListError({ error, onRetry, title = 'Impossible de charger les membres' }) {
  const { t } = useLocale()
  return (
    <MemberListMessage title={title} symbol="!">
      <p role="alert">{t(error)}</p>
      <button className="admin-secondary" type="button" onClick={onRetry}>{t('Réessayer')}</button>
    </MemberListMessage>
  )
}

function MemberAvatar({ member }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = member.name.trim().split(/\s+/, 2).map((part) => Array.from(part)[0]).join('').toUpperCase()

  return (
    <span className="admin-member-avatar" aria-hidden="true">
      {member.photo_type && !imageFailed ? <img src={`/api/admin/members/${member.id}/photo`}
        alt="" width="44" height="44" loading="lazy" decoding="async" onError={() => setImageFailed(true)} /> : initials}
    </span>
  )
}

export function MemberList({ members, onAccept, accepting, compact = false }) {
  const { t } = useLocale()
  return (
    <ul className="admin-member-list" data-actions={!compact} aria-label={t('Liste des membres')}>
      {members.map((member) => (
        <li className="admin-member" key={member.id}>
          <div className="admin-member-identity">
            <MemberAvatar member={member} />
            <div>
              <strong><bdi>{member.name}</bdi></strong>
              <p><bdi>{member.email}</bdi></p>
              {!compact && member.description && <p className="admin-member-description" dir="auto">{member.description}</p>}
            </div>
          </div>
          <span className="admin-member-committee">{t(member.committee)}</span>
          <span className="admin-member-status" data-status={member.status}>
            {t(member.status === 'accepted' ? 'Accepté' : 'En attente')}
          </span>
          {!compact && <div className="admin-row-actions">
            <Link className="admin-secondary" to={memberEditPath(member.id)} aria-label={t('Modifier {name}', { name: member.name })}>{t('Modifier')}</Link>
            {onAccept && member.status === 'pending' && <button type="button" className="admin-secondary admin-accept"
              disabled={Boolean(accepting)} aria-label={t('Accepter {name}', { name: member.name })} onClick={() => onAccept(member)}>
              <span aria-hidden="true">✓</span> {t(accepting === member.id ? 'Validation…' : 'Accepter')}
            </button>}
          </div>}
        </li>
      ))}
    </ul>
  )
}

export function AdminMembers({ onExpired, pendingOnly = false }) {
  const { t, number } = useLocale()
  const [params, setParams] = useSearchParams()
  const requestedStatus = params.get('statut')
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const search = (params.get('q') ?? '').trim().slice(0, rules.member.email.max)
  const status = pendingOnly ? 'pending' : Object.hasOwn(statusFilters, requestedStatus) ? requestedStatus : 'all'
  const filters = new URLSearchParams({ status, page })
  if (search) filters.set('q', search)
  const { data, error, reload } = useAdminQuery(`/members?${filters}`, onExpired)
  const [accepting, setAccepting] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : null

  useEffect(() => {
    if (lastPage === null || page <= lastPage) return
    const next = new URLSearchParams(params)
    if (lastPage === 1) next.delete('page')
    else next.set('page', lastPage)
    setParams(next, { replace: true })
  }, [lastPage, page, params, setParams])

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }

  async function accept(member) {
    if (accepting) return
    setAccepting(member.id)
    setFeedback(null)
    try {
      await adminRequest(`/members/${member.id}/accept`, { body: {} })
      setFeedback({ text: 'L’adhésion de {name} a été validée.', values: { name: member.name } })
      if (status === 'pending' && page > 1 && data.members.length === 1) {
        updateFilters({ page: page > 2 ? page - 1 : '' })
      } else reload()
    } catch (error) {
      if (error.status === 401) return onExpired()
      setFeedback({ error: true, text: adminError(error) })
    } finally {
      setAccepting(null)
    }
  }

  function submitSearch(event) {
    event.preventDefault()
    updateFilters({ q: new FormData(event.currentTarget).get('q').trim(), page: '' })
  }

  const emptyTitle = search ? 'Aucun résultat' : status === 'pending' ? 'Aucune demande à valider'
    : status === 'accepted' ? 'Aucun membre accepté' : 'Aucun membre enregistré'

  return (
    <div className="admin-page-stack">
      {feedback && <p className={`form-status ${feedback.error ? 'form-error' : 'form-success'}`}
        role={feedback.error ? 'alert' : 'status'}>{t(feedback.text, feedback.values)}</p>}
      <section className="panel admin-list-panel" aria-label={t(pendingOnly ? 'Adhésions en attente' : 'Annuaire des membres')}>
        <div className="admin-list-toolbar">
          {!pendingOnly && <div className="admin-list-filters" role="group" aria-label={t('Filtrer les membres par statut')}>
            {Object.entries(statusFilters).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={status === value}
                disabled={Boolean(accepting)} onClick={() => updateFilters({ statut: value === 'all' ? '' : value, page: '' })}>
                {t(label)}
              </button>
            ))}
          </div>}
          <form className="admin-search" role="search" onSubmit={submitSearch}>
            <input key={search} name="q" type="search" defaultValue={search} maxLength={rules.member.email.max}
              placeholder={t('Nom ou e-mail')} aria-label={t('Rechercher par nom ou e-mail')} />
            <button className="admin-secondary" type="submit" disabled={Boolean(accepting)}>{t('Rechercher')}</button>
          </form>
          {search && <button className="admin-inline-link" type="button" disabled={Boolean(accepting)}
            onClick={() => updateFilters({ q: '', page: '' })}>{t('Effacer la recherche')}</button>}
        </div>
        {error ? <MemberListError error={error} onRetry={reload} /> : !data ?
          <p className="admin-list-loading" role="status">{t('Chargement des membres…')}</p> : data.members.length ? (
            <>
              <MemberList members={data.members} onAccept={accept} accepting={accepting} />
              <div className="admin-pagination">
                <p role="status">{t('Membres : {count}', { count: number(data.total) })}</p>
                {lastPage > 1 && <div className="admin-pagination-controls">
                  <button className="admin-secondary" type="button" disabled={page === 1 || Boolean(accepting)}
                    onClick={() => updateFilters({ page: page > 2 ? page - 1 : '' })}>{t('Précédent')}</button>
                  <span>{t('Page {page} sur {total}', { page: number(page), total: number(lastPage) })}</span>
                  <button className="admin-secondary" type="button" disabled={page >= lastPage || Boolean(accepting)}
                    onClick={() => updateFilters({ page: page + 1 })}>{t('Suivant')}</button>
                </div>}
              </div>
            </>
          ) : <MemberListMessage title={emptyTitle} symbol={status === 'pending' && !search ? '✓' : '≡'}>
            {search ? <p>{t('Essayez un autre nom ou une autre adresse e-mail.')}</p> : status === 'all' &&
              <Link to={adminPaths.add} className="admin-inline-link">{t('Ajouter le premier membre')} <Arrow /></Link>}
          </MemberListMessage>}
      </section>
    </div>
  )
}
