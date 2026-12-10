import { useRef, useState } from 'react'
import { committees } from '../shared/committees.js'
import { teamMembers } from './content.js'
import { useLocale } from './i18n.jsx'

const teamGroups = [
  { id: 'bureau', name: 'Bureau du BDE', role: 'Coordination', emblem: '/images/bde-fmdr.png' },
  ...committees.map(({ name, category, logo }) => ({ id: name, name, role: category, emblem: logo })),
]

export default function HomeTeam() {
  const { t } = useLocale()
  const [turn, setTurn] = useState(0)
  const pointer = useRef(null)
  const hasRoster = teamMembers.length > 0
  const entries = hasRoster ? teamMembers : teamGroups
  const count = entries.length
  const rotatable = count > 1
  const activeIndex = ((turn % count) + count) % count
  const active = entries[activeIndex]
  const half = Math.floor(count / 2)
  const angle = 360 / count
  const radius = rotatable ? 1.45 / Math.sin(Math.min(angle, 120) * Math.PI / 180) : 0
  // Keep the fourth visible profile near the far side of the orbit.
  const rearOffset = count === 4 ? -half : Math.round(count * 0.4)

  function move(direction) {
    setTurn((previous) => previous + direction)
  }

  function profileOffset(index) {
    return (index - activeIndex + count + half) % count - half
  }

  function handleKey(event) {
    const previous = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    if (!rotatable || (!previous && !next)) return
    event.preventDefault()
    move(next ? 1 : -1)
  }

  function startDrag(event) {
    if (!rotatable || !event.isPrimary || event.button !== 0) return
    const profile = event.target.closest('[data-profile]')?.dataset.profile
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, profile }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function finishDrag(event) {
    const start = pointer.current
    if (start?.id !== event.pointerId) return
    pointer.current = null
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) >= 35 && Math.abs(dx) > Math.abs(dy)) {
      move(dx < 0 ? 1 : -1)
    } else if (start.profile !== undefined && Math.hypot(dx, dy) < 8) {
      move(profileOffset(Number(start.profile)))
    }
  }

  return (
    <section id="equipe" className="team-section" aria-labelledby="team-heading" tabIndex={-1}>
      <div className="shell section team-layout">
        <div className="team-heading">
          <h2 id="team-heading">{t('L’équipe du BDE')}</h2>
          <p>{t(hasRoster
            ? 'Les membres du bureau et des comités qui organisent les projets étudiants à la faculté.'
            : 'Le bureau coordonne quatre comités qui organisent des activités solidaires, sportives, scientifiques et interculturelles.')}</p>
        </div>
        <div className="team-carousel" role="group" aria-roledescription={t('carrousel')} aria-labelledby="team-heading">
          <div
            className="team-stage"
            data-rotatable={rotatable}
            tabIndex={rotatable ? 0 : undefined}
            role="group"
            aria-label={t('Galerie de profils')}
            aria-describedby={rotatable ? 'team-instructions' : undefined}
            aria-keyshortcuts={rotatable ? 'ArrowLeft ArrowRight ArrowUp ArrowDown' : undefined}
            style={{ '--radius-factor': radius }}
            onKeyDown={handleKey}
            onPointerDown={startDrag}
            onPointerUp={finishDrag}
            onLostPointerCapture={() => { pointer.current = null }}
          >
            <ul className="team-orbit" aria-hidden="true" style={{ '--rotation': `${-turn * angle}deg` }}>
              {entries.map(({ id, name, photo, emblem }, index) => {
                const offset = profileOffset(index)
                const distant = Math.abs(offset) > 1
                const rear = distant && offset === rearOffset
                const relativeAngle = offset * angle
                const tilt = -relativeAngle * 0.86
                const lift = -0.34 * (1 - Math.cos(relativeAngle * Math.PI / 180))
                return (
                  <li
                    className="team-portrait"
                    key={id}
                    data-current={index === activeIndex}
                    data-rear={rear}
                    data-distant={distant && !rear}
                    data-profile={index}
                    style={{
                      '--face-angle': `${index * angle}deg`,
                      '--face-tilt': `${tilt}deg`,
                      '--face-lift': lift,
                    }}
                  >
                    {photo ? <img className="team-photo" src={photo} alt="" loading="lazy" decoding="async" draggable="false" /> : (
                      <span className="team-avatar">
                        {emblem
                          ? <img src={emblem} alt="" width="128" height="128" loading="lazy" decoding="async" draggable="false" />
                          : name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="team-caption" aria-live={rotatable ? 'polite' : undefined} aria-atomic="true">
            <h3>{hasRoster ? active.name : t(active.name)}</h3>
            <p>{t(active.role)}</p>
          </div>
          {rotatable && <>
            <div className="public-carousel-controls">
              <button className="hero-team-link" type="button" onClick={() => move(-1)}>{t('Précédent')}</button>
              <button className="hero-team-link" type="button" onClick={() => move(1)}>{t('Suivant')}</button>
            </div>
            <p className="team-hint" id="team-instructions">{t('Faites glisser les profils ou utilisez les flèches du clavier.')}</p>
          </>}
        </div>
      </div>
    </section>
  )
}
