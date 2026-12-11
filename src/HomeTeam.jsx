import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { GlassIconButton } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

function TeamPortrait({ name, photo }) {
  const [failed, setFailed] = useState(false)
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((part) => Array.from(part)[0]).join('').toLocaleUpperCase('fr')

  return (
    <div className="team-portrait">
      {photo && !failed
        ? <img src={photo} alt="" loading="lazy" decoding="async" draggable="false" onError={() => setFailed(true)} />
        : <span className="team-avatar" aria-hidden="true">{initials}</span>}
    </div>
  )
}

export default function HomeTeam() {
  const { t } = useLocale()
  const [result, setResult] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTeam() {
      try {
        const response = await fetch('/api/team', { signal: controller.signal })
        if (!response.ok) throw new Error(`Team request failed with status ${response.status}`)
        const { members } = await response.json()
        if (!controller.signal.aborted) setResult({ members })
      } catch {
        if (!controller.signal.aborted) setResult({ error: true })
      }
    }

    loadTeam()
    return () => controller.abort()
  }, [])

  return (
    <section id="equipe" className="team-section" aria-labelledby="team-heading" tabIndex={-1}>
      <div className="shell section team-layout">
        <div className="team-heading">
          <h2 id="team-heading">{t('L’équipe du BDE')}</h2>
          {!result && <p role="status">{t('Chargement de l’équipe…')}</p>}
          {result?.error && <p role="status">{t('L’équipe est temporairement indisponible.')}</p>}
          {result?.members?.length === 0 && <p role="status">{t('Aucun profil publié pour le moment.')}</p>}
          {result?.members?.length > 0 && <p>{t('Les membres du bureau et des comités qui organisent les projets étudiants à la faculté.')}</p>}
        </div>
        {result?.members?.length > 0 && <TeamCarousel members={result.members} />}
      </div>
    </section>
  )
}

function TeamCarousel({ members }) {
  const { t, dir } = useLocale()
  const count = members.length
  const middle = Math.floor((count - 1) / 2)
  const [current, setCurrent] = useState(middle)
  const track = useRef(null)
  const isRtl = dir === 'rtl'

  function centerMember(index, behavior) {
    const list = track.current
    const card = list.children[index]
    if (!card) return
    const viewport = list.getBoundingClientRect()
    const portrait = card.getBoundingClientRect()
    list.scrollBy({
      left: portrait.left + portrait.width / 2 - viewport.left - viewport.width / 2,
      behavior,
    })
  }

  useLayoutEffect(() => {
    centerMember(middle, 'instant')
  }, [middle, dir])

  function updateCurrent() {
    const list = track.current
    const viewport = list.getBoundingClientRect()
    const center = viewport.left + viewport.width / 2
    let nearest = 0
    let distance = Infinity
    Array.from(list.children).forEach((card, index) => {
      const bounds = card.getBoundingClientRect()
      const gap = Math.abs(bounds.left + bounds.width / 2 - center)
      if (gap < distance) {
        nearest = index
        distance = gap
      }
    })
    setCurrent(nearest)
  }

  function goTo(index) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    centerMember(index, reduceMotion ? 'instant' : 'smooth')
  }

  function handleKey(event, index) {
    const next = {
      ArrowLeft: index + (isRtl ? 1 : -1),
      ArrowRight: index + (isRtl ? -1 : 1),
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: count - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    track.current.children[Math.max(0, Math.min(count - 1, next))]?.focus({ preventScroll: true })
  }

  return (
    <>
      <ul id="team-gallery" className="team-track" ref={track} onScroll={updateCurrent}
        aria-label={t('Galerie de profils')} aria-describedby={count > 1 ? 'team-instructions' : undefined}>
        {members.map(({ id, name, role, photo }, index) => {
          const offset = (index - current) * (isRtl ? -1 : 1)
          const angle = Math.max(-43, Math.min(43, offset * -18))
          return (
            <li key={id} tabIndex={0} className="team-card" style={{ '--team-angle': `${angle}deg` }}
              onFocus={() => goTo(index)} onKeyDown={(event) => handleKey(event, index)}>
              <TeamPortrait name={name} photo={photo} />
              <div className="team-caption">
                <h3><bdi>{name}</bdi></h3>
                <p>{t(role)}</p>
              </div>
            </li>
          )
        })}
      </ul>
      {count > 1 && <>
        <p className="visually-hidden" id="team-instructions">{t('Faites glisser les profils ou utilisez les flèches du clavier.')}</p>
        <div className="team-controls">
          <GlassIconButton icon={isRtl ? ChevronRight : ChevronLeft} label={t('Précédent')} aria-controls="team-gallery"
            disabled={current === 0} onClick={() => goTo(current - 1)} />
          <GlassIconButton icon={isRtl ? ChevronLeft : ChevronRight} label={t('Suivant')} aria-controls="team-gallery"
            disabled={current === count - 1} onClick={() => goTo(current + 1)} />
        </div>
      </>}
    </>
  )
}
