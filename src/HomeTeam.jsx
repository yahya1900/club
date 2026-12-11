import { useEffect, useState } from 'react'
import { RotateCw } from 'lucide-react'
import { GlassButton } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

function TeamPortrait({ name, photo }) {
  const [failed, setFailed] = useState(false)
  const initials = name.trim().split(/\s+/, 2).map((part) => Array.from(part)[0]).join('').toLocaleUpperCase()

  return (
    <div className="team-portrait">
      {photo && !failed
        ? <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
        : <span className="team-avatar" aria-hidden="true">{initials}</span>}
    </div>
  )
}

export default function HomeTeam() {
  const { t } = useLocale()
  const [result, setResult] = useState({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTeam() {
      try {
        const response = await fetch('/api/team', { signal: controller.signal })
        if (!response.ok) throw new Error('Team request failed')
        const { members } = await response.json()
        if (!Array.isArray(members)) throw new Error('Invalid team response')
        if (!controller.signal.aborted) setResult({ members })
      } catch {
        if (!controller.signal.aborted) setResult({ failed: true })
      }
    }

    loadTeam()
    return () => controller.abort()
  }, [attempt])

  return (
    <section id="equipe" className="team-section" aria-labelledby="team-heading" tabIndex={-1}>
      <div className="shell section team-layout">
        <div className="team-heading">
          <h2 id="team-heading">{t('L’équipe du BDE')}</h2>
          <p>{t('Les membres du bureau et des comités qui organisent les projets étudiants à la faculté.')}</p>
        </div>
        <div className="team-content" aria-busy={Boolean(result.loading)}>
          {result.loading && <p className="team-status" role="status">{t('Chargement de l’équipe…')}</p>}
          {result.failed && <div className="team-status" role="status">
            <p>{t('L’équipe est temporairement indisponible.')}</p>
            <GlassButton onClick={() => {
              setResult({ loading: true })
              setAttempt((current) => current + 1)
            }}><RotateCw aria-hidden="true" /> {t('Réessayer')}</GlassButton>
          </div>}
          {result.members?.length === 0 && <p className="team-status" role="status">{t('Aucun profil n’a encore été publié.')}</p>}
          {result.members?.length > 0 && <ul className="team-list">
            {result.members.map(({ id, name, committee, role, description, photo }) => (
              <li key={id} className="team-card">
                <TeamPortrait key={photo} name={name} photo={photo} />
                <div className="team-caption">
                  <p className="meta">{t(committee)}</p>
                  <h3><bdi>{name}</bdi></h3>
                  {role && <p className="team-role" dir="auto">{role}</p>}
                  {description && <p className="team-bio" dir="auto">{description}</p>}
                </div>
              </li>
            ))}
          </ul>}
        </div>
      </div>
    </section>
  )
}
