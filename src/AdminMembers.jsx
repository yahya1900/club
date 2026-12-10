import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookUser, Check, CircleAlert, CircleCheck, Pencil, Search } from 'lucide-react'
import { rules } from '../shared/form-rules.js'
import { adminError, adminPaths, adminRequest, memberEditPath, useAdminQuery } from './admin-data.js'
import { Arrow, GlassButton, GlassIcon, GlassLink } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

const statusFilters = { all: 'Tous', pending: 'En attente', accepted: 'Acceptés' }
export function MemberListMessage({ title, children, icon = BookUser }) {
  const { t } = useLocale()
  return (
    <div className="admin-list-message">
      <GlassIcon className="admin-empty-icon" icon={icon} />
      <p><strong>{t(title)}</strong></p>
      {children}
    </div>
  )
}

export function MemberListError({ error, onRetry, title = 'Impossible de charger les membres' }) {
  const { t } = useLocale()
  return (
    <MemberListMessage title={title} icon={CircleAlert}>
      <p role="alert">{t(error)}</p>
      <GlassButton onClick={onRetry}>{t('Réessayer')}</GlassButton>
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
    <ul className="admin-member-list" data-compact={compact} aria-label={t('Liste des membres')}>
      <li className="admin-member-header" aria-hidden="true">
        <span>{t('Membre')}</span><span>{t('Comité')}</span><span>{t('Statut')}</span>
      </li>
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
          <div className="admin-row-actions">
            <GlassLink to={memberEditPath(member.id)} aria-label={t('Modifier {name}', { name: member.name })}>
              <Pencil aria-hidden="true" />{t('Modifier')}
            </GlassLink>
            {onAccept && member.status === 'pending' && <GlassButton variant="primary"
              disabled={Boolean(accepting)} aria-label={t('Accepter {name}', { name: member.name })} onClick={() => onAccept(member)}>
              <Check aria-hidden="true" />{t(accepting === member.id ? 'Validation…' : 'Accepter')}
            </GlassButton>}
          </div>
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
  const legacySearch = params.get('q')
  const [search, setSearch] = useState(() => (legacySearch ?? '').trim().slice(0, rules.member.email.max))
  const status = pendingOnly ? 'pending' : Object.hasOwn(statusFilters, requestedStatus) ? requestedStatus : 'all'
  const filters = new URLSearchParams({ status, page })
  const searchBody = useMemo(() => search ? { q: search, status, page } : undefined, [search, status, page])
  const { data, error, reload } = useAdminQuery(search ? '/members/search' : `/members?${filters}`, onExpired, searchBody)
  const [accepting, setAccepting] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : null

  useEffect(() => {
    const pageOutOfRange = lastPage !== null && page > lastPage
    if (legacySearch === null && !pageOutOfRange) return
    const next = new URLSearchParams(params)
    next.delete('q')
    if (pageOutOfRange) {
      if (lastPage === 1) next.delete('page')
      else next.set('page', lastPage)
    }
    setParams(next, { replace: true })
  }, [lastPage, legacySearch, page, params, setParams])

  function updateFilters(changes) {
    const next = new URLSearchParams(params)
    next.delete('q')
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
    setSearch(new FormData(event.currentTarget).get('q').trim())
    updateFilters({ page: '' })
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
              <GlassButton key={value} aria-pressed={status === value}
                disabled={Boolean(accepting)} onClick={() => updateFilters({ statut: value === 'all' ? '' : value, page: '' })}>
                {t(label)}
              </GlassButton>
            ))}
          </div>}
          <form className="admin-search" role="search" onSubmit={submitSearch}>
            <input key={search} name="q" type="search" defaultValue={search} maxLength={rules.member.email.max} autoComplete="off"
              placeholder={t('Nom ou e-mail')} aria-label={t('Rechercher par nom ou e-mail')} />
            <GlassButton type="submit" disabled={Boolean(accepting)}><Search aria-hidden="true" />{t('Rechercher')}</GlassButton>
          </form>
          {search && <GlassButton disabled={Boolean(accepting)}
            onClick={() => {
              setSearch('')
              updateFilters({ page: '' })
            }}>{t('Effacer la recherche')}</GlassButton>}
        </div>
        {error ? <MemberListError error={error} onRetry={reload} /> : !data ?
          <p className="admin-list-loading" role="status">{t('Chargement des membres…')}</p> : data.members.length ? (
            <>
              <MemberList members={data.members} onAccept={accept} accepting={accepting} />
              <div className="admin-pagination">
                <p role="status">{t('Membres : {count}', { count: number(data.total) })}</p>
                {lastPage > 1 && <div className="admin-pagination-controls">
                  <GlassButton disabled={page === 1 || Boolean(accepting)}
                    onClick={() => updateFilters({ page: page > 2 ? page - 1 : '' })}><Arrow back />{t('Précédent')}</GlassButton>
                  <span>{t('Page {page} sur {total}', { page: number(page), total: number(lastPage) })}</span>
                  <GlassButton disabled={page >= lastPage || Boolean(accepting)}
                    onClick={() => updateFilters({ page: page + 1 })}>{t('Suivant')} <Arrow /></GlassButton>
                </div>}
              </div>
            </>
          ) : <MemberListMessage title={emptyTitle} icon={status === 'pending' && !search ? CircleCheck : BookUser}>
            {search ? <p>{t('Essayez un autre nom ou une autre adresse e-mail.')}</p> : status === 'all' &&
              <GlassLink to={adminPaths.add}>{t('Ajouter le premier membre')} <Arrow /></GlassLink>}
          </MemberListMessage>}
      </section>
    </div>
  )
}
