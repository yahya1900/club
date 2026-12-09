import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { Actions, Committees, Home, PageIntro } from './PortalPages.jsx'
import SubmissionPage from './SubmissionPage.jsx'

const navigation = [
  { path: '/', label: 'Accueil' },
  { path: '/nos-comites', label: 'Nos comités' },
  { path: '/nos-actions', label: 'Nos actions' },
  { path: '/partenariats', label: 'Partenariats' },
  { path: '/contact', label: 'Contact' },
]

function NavigationLinks({ onNavigate }) {
  return navigation.map(({ path, label }) => (
    <NavLink key={path} to={path} end onClick={onNavigate}>{label}</NavLink>
  ))
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (menuOpen && event.key === 'Escape') {
        closeMenu()
        menuButton.current.focus()
      }
    }}>
      <div className="shell header-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <img src="/images/bde-fmdr.png" alt="" width="48" height="48" />
          <span className="brand-label">
            <strong>BDE FMDR</strong>
            <span>Faculté de médecine dentaire de Rabat</span>
          </span>
        </Link>
        <button
          ref={menuButton}
          type="button"
          className="menu-toggle"
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="menu-icon" aria-hidden="true" />
        </button>
        <nav id="primary-navigation" className="primary-nav" aria-label="Navigation principale" data-open={menuOpen}>
          <NavigationLinks onNavigate={closeMenu} />
        </nav>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div>
          <strong>BDE FMDR</strong>
          <p>Bureau des étudiants de la Faculté de médecine dentaire de Rabat</p>
        </div>
        <nav className="footer-nav" aria-label="Liens de pied de page"><NavigationLinks /></nav>
      </div>
    </footer>
  )
}

export default function App() {
  const { pathname, search } = useLocation()
  const story = /^\/nos-actions\/?$/i.test(pathname) && new URLSearchParams(search).get('action') === 'errachidia'
  const page = story ? '/nos-actions?errachidia' : pathname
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
    const title = navigation.find((item) => item.path === path)?.label
    document.title = `${story ? 'Caravane à Errachidia' : title ?? 'Page introuvable'} · BDE FMDR`
    if (previousPage.current !== page) {
      previousPage.current = page
      window.scrollTo(0, 0)
      main.current.focus({ preventScroll: true })
    }
  }, [page, pathname, story])

  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Header key={page} />
      <main id="contenu" ref={main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nos-comites" element={<Committees />} />
          <Route path="/nos-actions" element={<Actions />} />
          <Route path="/partenariats" element={<SubmissionPage key="partnership" type="partnership" />} />
          <Route path="/contact" element={<SubmissionPage key="contact" type="contact" />} />
          <Route path="*" element={
            <div className="shell section">
              <PageIntro title="Page introuvable" />
              <Link className="text-link" to="/">Retour à l’accueil</Link>
            </div>
          } />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
