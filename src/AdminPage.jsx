import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AdminAccountSettings, AdminLogin, MemberForm } from './AdminForms.jsx'
import { AdminMembers, MemberList, MemberListError, MemberListMessage } from './AdminMembers.jsx'
import { adminError, adminPaths, adminRequest, useAdminQuery } from './admin-data.js'
import { Arrow } from './PortalPages.jsx'
import { LanguageSwitcher, useLocale } from './i18n.jsx'
import './admin.css'

export const adminNavigation = [
  { path: adminPaths.dashboard, label: 'Tableau de bord', icon: '▦' },
  { path: adminPaths.add, label: 'Ajouter un membre', icon: '+' },
  { path: adminPaths.pending, label: 'À valider', icon: '✓' },
  { path: adminPaths.directory, label: 'Annuaire', icon: '≡' },
  { path: adminPaths.accounts, label: 'Comptes admin', icon: '⚙' },
]

function AdminTopbar({ session, onLogout, signingOut }) {
  const { t } = useLocale()
  return (
    <header className="admin-topbar">
      <Link to={adminPaths.dashboard} className="admin-brand" aria-label={t('Administration BDE FMDR')}>
        <span className="admin-brand-mark"><img src="/images/bde-fmdr.png" width="42" height="42" alt="" /></span>
        <span><strong>BDE FMDR</strong><small>{t('Administration')}</small></span>
      </Link>
      <div className="admin-topbar-controls">
        <Link to="/" className="admin-site-link">{t('Site public')} <span aria-hidden="true">↗</span></Link>
        <LanguageSwitcher />
        {session && <>
          <bdi className="admin-user" title={session.email}>{session.email}</bdi>
          <button className="admin-secondary" type="button" disabled={signingOut} onClick={onLogout}>
            {t(signingOut ? 'Déconnexion…' : 'Se déconnecter')}
          </button>
        </>}
      </div>
    </header>
  )
}

function AdminHeading({ title, children, action }) {
  const { t } = useLocale()
  return (
    <div className="admin-page-heading" data-enter>
      <div><h1>{t(title)}</h1><p>{t(children)}</p></div>
      {action}
    </div>
  )
}

function AddMemberLink() {
  const { t } = useLocale()
  return <Link className="button" to={adminPaths.add}><span className="admin-plus" aria-hidden="true">+</span>{t('Ajouter un membre')}</Link>
}

function Dashboard({ onExpired }) {
  const { t, number } = useLocale()
  const { data, error, reload } = useAdminQuery('/overview', onExpired)
  const stats = [
    { label: 'Membres enregistrés', value: data?.total, path: adminPaths.directory, icon: '≡', tone: 'blue' },
    { label: 'Demandes à valider', value: data?.pending, path: adminPaths.pending, icon: '◷', tone: 'amber' },
    { label: 'Membres acceptés', value: data && Math.max(0, data.total - data.pending),
      path: `${adminPaths.directory}?statut=accepted`, icon: '✓', tone: 'green' },
  ]

  return (
    <div className="admin-page-stack">
      <section className="admin-dashboard-hero" aria-labelledby="admin-overview-title" data-enter>
        <img src="/images/vie-etudiante.jpg" alt="" width="1152" height="1536" />
        <div className="admin-dashboard-copy">
          <h1 id="admin-overview-title">{t('Tableau de bord')}</h1>
          <p>{t('Suivez les adhésions et gérez les membres du BDE.')}</p>
          <div className="admin-hero-actions">
            <AddMemberLink />
            <Link className="admin-secondary" to={adminPaths.pending}>{t('Valider les adhésions')} <Arrow /></Link>
          </div>
        </div>
      </section>
      <div className="admin-metrics" aria-label={t('Résumé des adhésions')}>
        {stats.map(({ label, value, path, icon, tone }) => (
          <Link className="panel admin-metric" to={path} key={label}>
            <span className="admin-metric-icon" data-tone={tone} aria-hidden="true">{icon}</span>
            <span className="admin-metric-arrow"><Arrow /></span>
            <strong className="admin-metric-number">{value == null ? '—' : number(value)}</strong>
            <span className="admin-metric-label">{t(label)}</span>
          </Link>
        ))}
      </div>
      <section className="panel admin-list-panel" aria-labelledby="recent-members-title">
        <div className="admin-panel-heading">
          <h2 id="recent-members-title">{t('Derniers membres')}</h2>
          <Link className="admin-inline-link" to={adminPaths.directory}>{t('Voir l’annuaire')} <Arrow /></Link>
        </div>
        {error ? <MemberListError error={error} onRetry={reload} /> : !data ?
          <p className="admin-list-loading" role="status">{t('Chargement des membres…')}</p> : data.recent.length ?
            <MemberList members={data.recent} compact /> : (
              <MemberListMessage title="Aucun membre enregistré" symbol="+">
                <p>{t('Ajoutez votre premier membre pour commencer l’annuaire.')}</p>
                <Link className="admin-inline-link" to={adminPaths.add}>{t('Ajouter le premier membre')} <Arrow /></Link>
              </MemberListMessage>
            )}
      </section>
    </div>
  )
}

function EditMember({ onExpired }) {
  const { id } = useParams()
  const { t } = useLocale()
  const { data, error, reload } = useAdminQuery(`/members/${encodeURIComponent(id)}`, onExpired)

  return (
    <>
      <AdminHeading title="Modifier le membre">Mettez à jour les informations du dossier.</AdminHeading>
      {error ? <div className="panel"><MemberListError error={error} onRetry={reload} title="Impossible de charger la fiche" /></div> :
        data ? <MemberForm key={data.id} member={data} onExpired={onExpired} /> :
          <p className="admin-list-loading" role="status">{t('Chargement de la fiche…')}</p>}
    </>
  )
}

function AdminWorkspace({ session, onAccountChanged, onExpired }) {
  const { t } = useLocale()
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function logout() {
    setSigningOut(true)
    setLogoutError('')
    try {
      await adminRequest('/logout', { body: {} })
      onExpired()
    } catch (error) {
      setLogoutError(adminError(error))
      setSigningOut(false)
    }
  }

  return (
    <>
      <AdminTopbar session={session} onLogout={logout} signingOut={signingOut} />
      <div className="admin-workspace">
        <aside className="admin-sidebar">
          <nav className="admin-nav" aria-label={t('Navigation de l’administration')}>
            {adminNavigation.map(({ path, label, icon }) => (
              <NavLink key={path} to={path} end><span className="admin-nav-icon" aria-hidden="true">{icon}</span>{t(label)}</NavLink>
            ))}
          </nav>
        </aside>
        <div className="admin-content">
          {logoutError && <p className="form-status form-error admin-logout-error" role="alert">{t(logoutError)}</p>}
          <Routes>
            <Route index element={<Dashboard onExpired={onExpired} />} />
            <Route path="membres/ajouter" element={<>
              <AdminHeading title="Ajouter un membre">Renseignez les coordonnées, le comité et le statut initial.</AdminHeading>
              <MemberForm onExpired={onExpired} />
            </>} />
            <Route path="membres/a-valider" element={<>
              <AdminHeading title="Adhésions à valider">Examinez les dossiers en attente et acceptez les adhésions.</AdminHeading>
              <AdminMembers key="pending" onExpired={onExpired} pendingOnly />
            </>} />
            <Route path="membres/:id/modifier" element={<EditMember onExpired={onExpired} />} />
            <Route path="membres" element={<>
              <AdminHeading title="Annuaire des membres" action={<AddMemberLink />}>
                Recherchez un membre par nom ou par adresse e-mail.
              </AdminHeading>
              <AdminMembers key="directory" onExpired={onExpired} />
            </>} />
            <Route path="comptes" element={<>
              <AdminHeading title="Comptes admin">Modifiez votre adresse e-mail ou votre mot de passe et créez de nouveaux accès administrateur.</AdminHeading>
              <AdminAccountSettings session={session} onAccountChanged={onAccountChanged} onExpired={onExpired} />
            </>} />
            <Route path="*" element={<Navigate to={adminPaths.dashboard} replace />} />
          </Routes>
        </div>
      </div>
    </>
  )
}

export default function AdminPage() {
  const { t } = useLocale()
  const [session, setSession] = useState(undefined)
  const [startupError, setStartupError] = useState('')
  const expired = useCallback(() => {
    setStartupError('')
    setSession(null)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    adminRequest('/session', { signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setSession(data)
    }).catch((error) => {
      if (controller.signal.aborted) return
      if (error.status !== 401) setStartupError(adminError(error))
      setSession(null)
    })
    return () => controller.abort()
  }, [])

  return (
    <div className="admin-app">
      {session ? <AdminWorkspace session={session} onAccountChanged={setSession} onExpired={expired} /> : <>
        <AdminTopbar />
        {session === undefined ? <p className="admin-session-loading" role="status">{t('Vérification de la connexion…')}</p> :
          <AdminLogin onLogin={setSession} startupError={startupError} />}
      </>}
    </div>
  )
}
