import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MapPin, Menu, X } from 'lucide-react'
import { About, Actions, Committees, Home, PageIntro } from './PortalPages.jsx'
import { Arrow, GlassButton, GlassLink } from './Glass.jsx'
import SubmissionPage from './SubmissionPage.jsx'
import AdminPage, { adminNavigation } from './AdminPage.jsx'
import { LanguageSwitcher, useLocale } from './i18n.jsx'

gsap.registerPlugin(ScrollTrigger)

const navigation = [
  { path: '/', label: 'Accueil' },
  { path: '/a-propos', label: 'À propos' },
  { path: '/nos-comites', label: 'Nos communautés' },
  { path: '/nos-actions', label: 'Nos actions' },
  { path: '/partenariats', label: 'Partenariats' },
  { path: '/contact', label: 'Contact' },
]

const [home, about, committees, actions, partnerships, contact] = navigation

function Brand({ onClick }) {
  const { t } = useLocale()
  return (
    <Link to="/" className="brand" onClick={onClick}>
      <span className="brand-mark">
        <img src="/images/bde-fmdr.png" alt="" width="48" height="48" />
      </span>
      <span className="brand-label">
        <strong>BDE FMDR</strong>
        <span>{t('Bureau des étudiants')}</span>
      </span>
    </Link>
  )
}

function Header() {
  const { t } = useLocale()
  const [menuOpen, setMenuOpen] = useState(false)
  const header = useRef(null)
  const menuButton = useRef(null)
  const menu = useRef(null)

  function closeMenu() {
    setMenuOpen(false)
  }

  useEffect(() => {
    if (!menuOpen) return
    function closeOutside(event) {
      if (!header.current?.contains(event.target)) closeMenu()
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [menuOpen])

  useLayoutEffect(() => {
    if (!menuOpen) return
    const media = gsap.matchMedia()
    media.add('(max-width: 1130px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.from(menu.current, { opacity: 0, y: -6, duration: .22, ease: 'power2.out', clearProps: 'opacity,transform' })
    })
    return () => media.revert()
  }, [menuOpen])

  function handleNavigate(event) {
    if (menuOpen && event.currentTarget.getAttribute('aria-current') === 'page') {
      menuButton.current.focus()
    }
    closeMenu()
  }

  return (
    <header
      ref={header}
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
      <div className="header-utility">
        <div className="shell header-utility-inner">
          <span>{t('Faculté de médecine dentaire de Rabat')}</span>
          <span><MapPin aria-hidden="true" /> {t('Rabat, Maroc')}</span>
        </div>
      </div>
      <div className="shell header-inner">
        <Brand onClick={closeMenu} />
        <GlassButton
          ref={menuButton}
          type="button"
          className="menu-toggle"
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={t(menuOpen ? 'Fermer le menu' : 'Ouvrir le menu')}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          <span aria-hidden="true">{t('Menu')}</span>
        </GlassButton>
        <nav ref={menu} id="primary-navigation" className="primary-nav" aria-label={t('Navigation principale')} data-open={menuOpen}>
          {navigation.map(({ path, label }) => (
            <GlassLink key={path} as={NavLink} variant={path === contact.path ? 'primary' : 'quiet'} to={path} end className={path === contact.path ? 'nav-mobile-contact' : undefined} onClick={handleNavigate}>
              {t(label)}
              <span className="mobile-nav-arrow"><Arrow /></span>
            </GlassLink>
          ))}
        </nav>
        <div className="public-header-controls">
          <LanguageSwitcher />
          <GlassLink as={NavLink} variant="primary" className="header-contact" to={contact.path} end>{t(contact.label)} <Arrow /></GlassLink>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  const { t } = useLocale()
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-brand">
          <Brand />
          <p>{t('Quatre comités organisent des activités sur le campus et des projets de terrain.')}</p>
        </div>
        <nav className="footer-nav" aria-labelledby="footer-explore">
          <h2 id="footer-explore">{t('Explorer le site')}</h2>
          <ul>
            {[home, about, committees, actions].map(({ path, label }) => (
              <li key={path}><GlassLink as={NavLink} variant="on-dark" to={path} end>{t(label)}</GlassLink></li>
            ))}
          </ul>
        </nav>
        <nav className="footer-nav footer-contact" aria-labelledby="footer-contact">
          <h2 id="footer-contact">{t('Nous contacter')}</h2>
          <ul>
            <li><GlassLink variant="light" to={contact.path}>{t('Écrire au bureau')} <Arrow /></GlassLink></li>
            <li><GlassLink variant="on-dark" to={partnerships.path}>{t('Proposer un partenariat')} <Arrow /></GlassLink></li>
          </ul>
        </nav>
      </div>
      <div className="shell footer-bottom">
        <span>{t('Rabat, Maroc')}</span>
        <GlassLink variant="on-dark" href="#contenu">{t('Haut de page')} <Arrow direction="up" /></GlassLink>
      </div>
    </footer>
  )
}

export default function App() {
  const { t, language } = useLocale()
  const { pathname, search, hash } = useLocation()
  const story = /^\/nos-actions\/?$/i.test(pathname) && new URLSearchParams(search).get('action') === 'errachidia'
  const page = story ? '/nos-actions?errachidia' : pathname
  const isAdmin = /^\/admin(?:\/|$)/i.test(pathname)
  const main = useRef(null)
  const previousPage = useRef(page)

  useLayoutEffect(() => {
    const media = gsap.matchMedia(main.current)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const hero = main.current.querySelector('[data-hero]')
      if (hero) {
        gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'opacity,transform' } })
          .from(hero.querySelectorAll('[data-hero-copy]'), { opacity: 0, y: 18, duration: 0.5, stagger: 0.07 })
        const photo = hero.querySelector('[data-hero-photo]')
        if (photo) gsap.from(photo, { opacity: 0, y: 15, duration: 0.65, delay: 0.12, ease: 'power3.out', clearProps: 'opacity,transform' })
      }
      const entries = main.current.querySelectorAll('[data-enter]')
      if (entries.length) gsap.from(entries, {
        opacity: 0, y: 10, duration: 0.36, stagger: 0.06, ease: 'power2.out', clearProps: 'opacity,transform',
      })
      for (const section of main.current.querySelectorAll('[data-reveal]')) {
        const items = section.querySelectorAll('[data-reveal-item]')
        gsap.from(items.length ? items : section, {
          scrollTrigger: { trigger: section, start: 'top 92%', once: true },
          opacity: 0, y: 14, duration: 0.44, stagger: 0.05, ease: 'power2.out', clearProps: 'opacity,transform',
        })
      }
    })
    return () => media.revert()
  }, [page, language])

  useEffect(() => {
    const path = pathname.toLowerCase().replace(/\/$/, '') || '/'
    const title = isAdmin ? (adminNavigation.find((item) => item.path === path)?.label ?? 'Administration')
      : navigation.find((item) => item.path === path)?.label
    document.title = `${t(story ? 'Avec DentAid, en caravane à Errachidia' : title ?? 'Page introuvable')} · BDE FMDR`
    document.querySelector('meta[name="description"]').content = t('La vie étudiante et les actions des quatre comités du BDE de la Faculté de médecine dentaire de Rabat.')
    if (previousPage.current !== page) {
      previousPage.current = page
      window.scrollTo(0, 0)
      main.current.focus({ preventScroll: true })
    }
  }, [isAdmin, page, pathname, story, t])

  useEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    target?.focus({ preventScroll: true })
    target?.scrollIntoView()
  }, [hash, page])

  return (
    <>
      <a className="skip-link" href="#contenu">{t('Aller au contenu')}</a>
      {!isAdmin && <Header key={page} />}
      <main id="contenu" ref={main} tabIndex={-1} className={isAdmin ? undefined : 'public-main'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path={about.path} element={<About />} />
          <Route path="/nos-comites" element={<Committees />} />
          <Route path="/nos-actions" element={<Actions />} />
          <Route path="/partenariats" element={<SubmissionPage key="partnership" type="partnership" />} />
          <Route path="/contact" element={<SubmissionPage key="contact" type="contact" />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="*" element={
            <div className="shell section">
              <PageIntro title={t('Page introuvable')} />
              <GlassLink to="/"><Arrow back />{t('Retour à l’accueil')}</GlassLink>
            </div>
          } />
        </Routes>
      </main>
      {!isAdmin && <Footer />}
    </>
  )
}
