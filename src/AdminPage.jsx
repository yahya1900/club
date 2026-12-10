import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { ArrowUpRight, BookUser, CircleCheck, Clock, LayoutDashboard, LogOut, Menu, Settings, UserPlus, UsersRound, X } from 'lucide-react'
import { AdminAccountSettings, AdminLogin, MemberForm } from './AdminForms.jsx'
import { AdminMembers, MemberList, MemberListError, MemberListMessage } from './AdminMembers.jsx'
import { adminError, adminPaths, adminRequest, useAdminQuery } from './admin-data.js'
import { Arrow, GlassButton, GlassIcon, GlassLink } from './Glass.jsx'
import { LanguageSwitcher, useLocale } from './i18n.jsx'

export const adminNavigation = [
  { path: adminPaths.dashboard, label: 'Tableau de bord', icon: LayoutDashboard },
  { path: adminPaths.add, label: 'Ajouter un membre', icon: UserPlus },
  { path: adminPaths.pending, label: 'À valider', icon: Clock },
  { path: adminPaths.directory, label: 'Annuaire', icon: BookUser },
  { path: adminPaths.accounts, label: 'Comptes admin', icon: Settings },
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
        <GlassLink to="/" className="admin-site-link">{t('Site public')} <ArrowUpRight aria-hidden="true" /></GlassLink>
        <LanguageSwitcher />
        {session && <>
          <bdi className="admin-user" title={session.email}>{session.email}</bdi>
          <GlassButton className="admin-logout" disabled={signingOut} onClick={onLogout}>
            <LogOut aria-hidden="true" />
            {t(signingOut ? 'Déconnexion…' : 'Se déconnecter')}
          </GlassButton>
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
  return <GlassLink variant="primary" to={adminPaths.add}><UserPlus aria-hidden="true" />{t('Ajouter un membre')}</GlassLink>
}

function Dashboard({ onExpired }) {
  const { t, number } = useLocale()
  const { data, error, reload } = useAdminQuery('/overview', onExpired)
  const stats = [
    { label: 'Membres enregistrés', value: data?.total, path: adminPaths.directory, icon: UsersRound },
    { label: 'Demandes à valider', value: data?.pending, path: adminPaths.pending, icon: Clock },
    { label: 'Membres acceptés', value: data && Math.max(0, data.total - data.pending),
      path: `${adminPaths.directory}?statut=accepted`, icon: CircleCheck },
  ]

  return (
    <div className="admin-page-stack">
      <AdminHeading title="Tableau de bord" action={
        <div className="admin-dashboard-actions">
          <GlassLink to={adminPaths.pending}>{t('Valider les adhésions')} <Arrow /></GlassLink>
          <AddMemberLink />
        </div>
      }>
        Suivez les adhésions et gérez les membres du BDE.
      </AdminHeading>
      <div className="admin-metrics" role="group" aria-label={t('Résumé des adhésions')}>
        {stats.map(({ label, value, path, icon }) => (
          <GlassLink className="admin-metric" to={path} key={label}>
            <GlassIcon icon={icon} />
            <span className="admin-metric-arrow"><Arrow /></span>
            <strong className="admin-metric-number">{value == null ? '—' : number(value)}</strong>
            <span className="admin-metric-label">{t(label)}</span>
          </GlassLink>
        ))}
      </div>
      <section className="panel admin-list-panel" aria-labelledby="recent-members-title">
        <div className="admin-panel-heading">
          <h2 id="recent-members-title">{t('Derniers membres')}</h2>
          <GlassLink to={adminPaths.directory}>{t('Voir l’annuaire')} <Arrow /></GlassLink>
        </div>
        {error ? <MemberListError error={error} onRetry={reload} /> : !data ?
          <p className="admin-list-loading" role="status">{t('Chargement des membres…')}</p> : data.recent.length ?
            <MemberList members={data.recent} compact /> : (
              <MemberListMessage title="Aucun membre enregistré" icon={UserPlus}>
                <p>{t('Ajoutez votre premier membre pour commencer l’annuaire.')}</p>
                <GlassLink to={adminPaths.add}>{t('Ajouter le premier membre')} <Arrow /></GlassLink>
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
  const [navOpen, setNavOpen] = useState(false)
  const navToggle = useRef(null)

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
        <aside className="admin-sidebar" onKeyDown={(event) => {
          if (event.key !== 'Escape' || !navOpen || !navToggle.current.getClientRects().length) return
          setNavOpen(false)
          navToggle.current.focus()
        }}>
          <GlassButton ref={navToggle} className="admin-nav-toggle" aria-controls="admin-navigation" aria-expanded={navOpen}
            aria-label={t('Navigation de l’administration')} onClick={() => setNavOpen((open) => !open)}>
            {navOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            {t('Menu')}
          </GlassButton>
          <nav id="admin-navigation" className="admin-nav glass-dock" data-open={navOpen} aria-label={t('Navigation de l’administration')}>
            {adminNavigation.map(({ path, label, icon: Icon }) => (
              <GlassLink as={NavLink} variant="quiet" key={path} to={path} end onClick={(event) => {
                if (event.currentTarget.getAttribute('aria-current') === 'page' && navToggle.current.getClientRects().length) navToggle.current.focus()
                setNavOpen(false)
              }}><Icon aria-hidden="true" />{t(label)}</GlassLink>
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

  useEffect(() => {
    if (!session) return
    const timeout = window.setTimeout(expired, Math.max(0, session.expiresAt - Date.now()))
    let verification
    function recheckSession() {
      if (Date.now() >= session.expiresAt) return expired()
      verification?.abort()
      const controller = new AbortController()
      verification = controller
      adminRequest('/session', { signal: controller.signal }).catch((error) => {
        if (!controller.signal.aborted && error.status === 401) expired()
      })
    }
    window.addEventListener('focus', recheckSession)
    window.addEventListener('pageshow', recheckSession)
    return () => {
      window.clearTimeout(timeout)
      verification?.abort()
      window.removeEventListener('focus', recheckSession)
      window.removeEventListener('pageshow', recheckSession)
    }
  }, [session, expired])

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
