import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { AdminAccountForm, AdminLogin, MemberForm } from './AdminForms.jsx'
import { AdminMembers, MemberList, MemberListError, MemberListMessage } from './AdminMembers.jsx'
import { adminError, adminPaths, adminRequest, useAdminQuery } from './admin-data.js'
import { Arrow } from './PortalPages.jsx'
import './admin.css'

export const adminNavigation = [
  { path: adminPaths.dashboard, label: 'Tableau de bord', icon: '▦' },
  { path: adminPaths.add, label: 'Ajouter un membre', icon: '+' },
  { path: adminPaths.pending, label: 'À valider', icon: '✓' },
  { path: adminPaths.directory, label: 'Annuaire', icon: '≡' },
  { path: adminPaths.accounts, label: 'Comptes admin', icon: '⚙' },
]

const formatCount = new Intl.NumberFormat('fr-MA')

function AdminTopbar({ session, onLogout, signingOut }) {
  return (
    <header className="admin-topbar">
      <Link to={adminPaths.dashboard} className="admin-brand" aria-label="Administration BDE FMDR">
        <span className="admin-brand-mark"><img src="/images/bde-fmdr.png" width="42" height="42" alt="" /></span>
        <span><strong>BDE FMDR</strong><small>Administration</small></span>
      </Link>
      <div className="admin-topbar-controls">
        <Link to="/" className="admin-site-link">Site public <span aria-hidden="true">↗</span></Link>
        {session && <>
          <span className="admin-user" title={session.email}>{session.email}</span>
          <button className="admin-secondary" type="button" disabled={signingOut} onClick={onLogout}>
            {signingOut ? 'Déconnexion…' : 'Se déconnecter'}
          </button>
        </>}
      </div>
    </header>
  )
}

function AdminHeading({ title, children, action }) {
  return (
    <div className="admin-page-heading">
      <div><h1>{title}</h1><p>{children}</p></div>
      {action}
    </div>
  )
}

function AddMemberLink() {
  return <Link className="button" to={adminPaths.add}><span className="admin-plus" aria-hidden="true">+</span> Ajouter un membre</Link>
}

function Dashboard({ onExpired }) {
  const { data, error, reload } = useAdminQuery('/overview', onExpired)
  const stats = [
    { label: 'Membres enregistrés', value: data?.total, path: adminPaths.directory, icon: '≡', tone: 'blue' },
    { label: 'Demandes à valider', value: data?.pending, path: adminPaths.pending, icon: '◷', tone: 'amber' },
    { label: 'Membres acceptés', value: data && Math.max(0, data.total - data.pending),
      path: `${adminPaths.directory}?statut=accepted`, icon: '✓', tone: 'green' },
  ]

  return (
    <div className="admin-page-stack">
      <section className="admin-dashboard-hero" aria-labelledby="admin-overview-title">
        <img src="/images/vie-etudiante.jpg" alt="" width="1152" height="1536" />
        <div className="admin-dashboard-copy">
          <h1 id="admin-overview-title">Tableau de bord</h1>
          <p>Suivez les adhésions et gérez les membres du BDE.</p>
          <div className="admin-hero-actions">
            <AddMemberLink />
            <Link className="admin-secondary" to={adminPaths.pending}>Valider les adhésions <Arrow /></Link>
          </div>
        </div>
      </section>
      <div className="admin-metrics" aria-label="Résumé des adhésions">
        {stats.map(({ label, value, path, icon, tone }) => (
          <Link className="panel admin-metric" to={path} key={label}>
            <span className="admin-metric-icon" data-tone={tone} aria-hidden="true">{icon}</span>
            <span className="admin-metric-arrow"><Arrow /></span>
            <strong className="admin-metric-number">{value == null ? '—' : formatCount.format(value)}</strong>
            <span className="admin-metric-label">{label}</span>
          </Link>
        ))}
      </div>
      <section className="panel admin-list-panel" aria-labelledby="recent-members-title">
        <div className="admin-panel-heading">
          <h2 id="recent-members-title">Derniers membres</h2>
          <Link className="admin-inline-link" to={adminPaths.directory}>Voir l’annuaire <Arrow /></Link>
        </div>
        {error ? <MemberListError error={error} onRetry={reload} /> : !data ?
          <p className="admin-list-loading" role="status">Chargement des membres…</p> : data.recent.length ?
            <MemberList members={data.recent} compact /> : (
              <MemberListMessage title="Aucun membre enregistré" symbol="+">
                <p>Ajoutez votre premier membre pour commencer l’annuaire.</p>
                <Link className="admin-inline-link" to={adminPaths.add}>Ajouter le premier membre <Arrow /></Link>
              </MemberListMessage>
            )}
      </section>
    </div>
  )
}

function AdminWorkspace({ session, onExpired }) {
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
          <nav className="admin-nav" aria-label="Navigation de l’administration">
            {adminNavigation.map(({ path, label, icon }) => (
              <NavLink key={path} to={path} end><span className="admin-nav-icon" aria-hidden="true">{icon}</span>{label}</NavLink>
            ))}
          </nav>
        </aside>
        <div className="admin-content">
          {logoutError && <p className="form-status form-error admin-logout-error" role="alert">{logoutError}</p>}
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
            <Route path="membres" element={<>
              <AdminHeading title="Annuaire des membres" action={<AddMemberLink />}>
                Recherchez un membre par nom ou par adresse e-mail.
              </AdminHeading>
              <AdminMembers key="directory" onExpired={onExpired} />
            </>} />
            <Route path="comptes" element={<>
              <AdminHeading title="Créer un compte admin">Le nouveau compte pourra se connecter et gérer les adhésions du BDE.</AdminHeading>
              <AdminAccountForm onExpired={onExpired} />
            </>} />
            <Route path="*" element={<Navigate to={adminPaths.dashboard} replace />} />
          </Routes>
        </div>
      </div>
    </>
  )
}

export default function AdminPage() {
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
      {session ? <AdminWorkspace session={session} onExpired={expired} /> : <>
        <AdminTopbar />
        {session === undefined ? <p className="admin-session-loading" role="status">Vérification de la connexion…</p> :
          <AdminLogin onLogin={setSession} startupError={startupError} />}
      </>}
    </div>
  )
}
