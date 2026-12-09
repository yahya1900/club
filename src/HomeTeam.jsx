import { useRef, useState } from 'react'
import { committees } from '../shared/committees.js'
import { teamMembers } from './content.js'

const teamGroups = [
  { id: 'bureau', name: 'Bureau du BDE', role: 'Coordination', emblem: '/images/bde-fmdr.png' },
  ...committees.map(({ name, category, logo }) => ({ id: name, name, role: category, emblem: logo })),
]

export default function HomeTeam() {
  const [turn, setTurn] = useState(0)
  const pointer = useRef(null)
  const hasRoster = teamMembers.length > 0
  const entries = hasRoster ? teamMembers : teamGroups
  const count = entries.length
  const activeIndex = ((turn % count) + count) % count
  const active = entries[activeIndex]
  const angle = 360 / count
  // Leave room between adjacent faces as the circumference grows with the roster.
  const radius = count === 1 ? 0 : Math.max(0.68, 0.69 / Math.tan(Math.PI / count))

  function move(direction) {
    setTurn((previous) => previous + direction)
  }

  function selectProfile(index) {
    const offset = index - activeIndex
    const half = Math.floor(count / 2)
    move((offset + count + half) % count - half)
  }

  function handleKey(event) {
    if (count < 2 || event.target.tagName === 'SELECT') return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    move(event.key === 'ArrowRight' ? 1 : -1)
  }

  function startDrag(event) {
    if (count < 2 || !event.isPrimary || event.button !== 0) return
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
      selectProfile(Number(start.profile))
    }
  }

  return (
    <section id="equipe" className="team-section" aria-labelledby="team-heading" tabIndex={-1}>
      <div className="shell section team-layout">
        <div className="team-heading">
          <h2 id="team-heading">L’équipe du BDE</h2>
          <p>{hasRoster
            ? 'Les membres du bureau et des comités qui font vivre les projets de la faculté.'
            : 'Découvre le bureau et les quatre comités du BDE. Les portraits des membres seront ajoutés à la galerie.'}</p>
          {count > 1 && <p className="team-hint">Fais glisser les cartes ou choisis un profil.</p>}
        </div>
        <div className="team-carousel" role="group" aria-roledescription="carrousel" aria-label="Profils de l’équipe" onKeyDown={handleKey}>
          <div
            className="team-stage"
            data-rotatable={count > 1}
            tabIndex={count > 1 ? 0 : undefined}
            role="group"
            aria-label="Anneau de profils"
            style={{ '--radius-factor': radius }}
            onPointerDown={startDrag}
            onPointerUp={finishDrag}
            onLostPointerCapture={() => { pointer.current = null }}
          >
            <ul className="team-orbit" role="list" style={{ '--rotation': `${-turn * angle}deg` }}>
              {entries.map(({ id, name, role, photo, emblem }, index) => {
                const isActive = index === activeIndex
                const relativeAngle = ((index - activeIndex) * angle + 540) % 360 - 180
                const tilt = Math.sign(relativeAngle) * -Math.min(48, Math.abs(relativeAngle) / 2)
                return (
                  <li
                    className="card team-card"
                    key={id}
                    aria-hidden={!isActive}
                    data-current={isActive}
                    data-profile={index}
                    style={{ '--face-angle': `${index * angle}deg`, '--face-tilt': `${tilt}deg` }}
                  >
                    <div className="team-portrait">
                      {photo ? <img className="team-photo" src={photo} alt="" loading="lazy" decoding="async" draggable="false" /> : (
                        <span className="team-avatar" aria-hidden="true">
                          {emblem
                            ? <img src={emblem} alt="" width="64" height="64" loading="lazy" decoding="async" draggable="false" />
                            : name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}
                        </span>
                      )}
                    </div>
                    <div className="team-caption">
                      <h3>{name}</h3>
                      <p>{role}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
          {count > 1 && (
            <div className="team-controls">
              <button type="button" className="team-turn" aria-label="Profil précédent" onClick={() => move(-1)}><span aria-hidden="true">←</span></button>
              <div className="team-picker">
                <select aria-label="Choisir un profil" value={activeIndex} onChange={(event) => selectProfile(Number(event.target.value))}>
                  {entries.map(({ id, name }, index) => <option key={id} value={index}>{name}</option>)}
                </select>
                <span className="team-position" aria-hidden="true">{activeIndex + 1} / {count}</span>
              </div>
              <button type="button" className="team-turn" aria-label="Profil suivant" onClick={() => move(1)}><span aria-hidden="true">→</span></button>
              <span className="team-announcement" aria-live="polite" aria-atomic="true">{active.name}, {active.role}. Profil {activeIndex + 1} sur {count}.</span>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
