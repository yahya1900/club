import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { Actions, Committees, Home, PageIntro } from './PortalPages.jsx'
import SubmissionPage from './SubmissionPage.jsx'
import AdminPage, { adminNavigation } from './AdminPage.jsx'

const navigation = [
  { path: '/', label: 'Accueil' },
  { path: '/nos-comites', label: 'Nos comités' },
  { path: '/nos-actions', label: 'Nos actions' },
  { path: '/partenariats', label: 'Partenariats' },
  { path: '/contact', label: 'Contact' },
]

function NavigationLinks({ onNavigate }) {
  return navigation.map(({ path, label }) => (
    <NavLink key={path} to={path} end className={path === '/contact' ? 'nav-contact' : undefined} onClick={onNavigate}>
      {label}
    </NavLink>
  ))
}

function Brand({ description = 'Faculté de médecine dentaire de Rabat', onClick }) {
  return (
    <Link to="/" className="brand" onClick={onClick}>
      <span className="brand-mark">
        <img src="/images/bde-fmdr.png" alt="" width="48" height="48" />
      </span>
      <span className="brand-label">
        <strong>BDE FMDR</strong>
        <span>{description}</span>
      </span>
    </Link>
  )
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header
      className="site-header"
      onBlur={(event) => {
        if (menuOpen && !event.currentTarget.contains(event.relatedTarget)) closeMenu()
      }}
      onKeyDown={(event) => {
        if (menuOpen && event.key === 'Escape') {
          closeMenu()
          menuButton.current.focus()
        }
      }}
    >
      <div className="shell header-inner">
        <Brand onClick={closeMenu} />
        <button
          ref={menuButton}
          type="button"
          className="menu-toggle"
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-icon" aria-hidden="true" />
        </button>
        <nav id="primary-navigation" className="primary-nav" aria-label="Navigation principale" data-open={menuOpen}>
          <NavigationLinks onNavigate={(event) => {
            if (menuOpen && event.currentTarget.getAttribute('aria-current') === 'page') {
              menuButton.current.focus()
            }
            closeMenu()
          }} />
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <Brand description="Bureau des étudiants de la Faculté de médecine dentaire de Rabat" />
        <nav className="footer-nav" aria-label="Liens de pied de page"><NavigationLinks /></nav>
      </div>
    </footer>
  )
}

export default function App() {
  const { pathname, search } = useLocation()
  const story = /^\/nos-actions\/?$/i.test(pathname) && new URLSearchParams(search).get('action') === 'errachidia'
  const page = story ? '/nos-actions?errachidia' : pathname
  const isAdmin = /^\/admin(?:\/|$)/i.test(pathname)
  const main = useRef(null)
  const previousPage = useRef(page)

  useLayoutEffect(() => {
    const media = gsap.matchMedia(main.current)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('[data-enter]', {
        opacity: 0,
        y: 12,
        duration: 0.42,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
      })
    })
    return () => media.revert()
  }, [page])

  useEffect(() => {
    const path = pathname.toLowerCase().replace(/\/$/, '') || '/'
    const title = isAdmin ? (adminNavigation.find((item) => item.path === path)?.label ?? 'Administration')
      : navigation.find((item) => item.path === path)?.label
    document.title = `${story ? 'Caravane à Errachidia' : title ?? 'Page introuvable'} · BDE FMDR`
    if (previousPage.current !== page) {
      previousPage.current = page
      window.scrollTo(0, 0)
      main.current.focus({ preventScroll: true })
    }
  }, [isAdmin, page, pathname, story])

  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      {!isAdmin && <Header key={page} />}
      <main id="contenu" ref={main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nos-comites" element={<Committees />} />
          <Route path="/nos-actions" element={<Actions />} />
          <Route path="/partenariats" element={<SubmissionPage key="partnership" type="partnership" />} />
          <Route path="/contact" element={<SubmissionPage key="contact" type="contact" />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="*" element={
            <div className="shell section">
              <PageIntro title="Page introuvable" />
              <Link className="text-link" to="/">Retour à l’accueil</Link>
            </div>
          } />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
    </>
  )
}
