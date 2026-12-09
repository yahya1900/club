import { Link, useSearchParams } from 'react-router-dom'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction, studentLifePhoto, teamMembers } from './content.js'

const actionsPath = '/nos-actions'

function actionLink(params = {}) {
  const query = new URLSearchParams(params).toString()
  return query ? `${actionsPath}?${query}` : actionsPath
}

export function Arrow({ back = false }) {
  return <span className="arrow" aria-hidden="true">{back ? '←' : '→'}</span>
}

export function PageIntro({ title, children }) {
  return (
    <div className="page-intro" data-enter>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}

function Photo({ image, eager = false }) {
  return (
    <div className={`photo photo-${image.id}`}>
      <img
        src={`/images/${image.id}.jpg`}
        alt={image.alt}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
      />
    </div>
  )
}

const teamGroups = [
  { id: 'bureau', name: 'Bureau du BDE', role: 'Coordination', emblem: '/images/bde-fmdr.png' },
  ...committees.map(({ name, category, logo }) => ({ id: name, name, role: category, emblem: logo })),
]

function HomeTeam() {
  const hasRoster = teamMembers.length > 0
  const entries = hasRoster ? teamMembers : teamGroups

  return (
    <section id="equipe" className="team-section" aria-labelledby="team-heading">
      <div className="shell section">
        <div className="team-heading">
          <h2 id="team-heading">L’équipe du BDE</h2>
          <p>{hasRoster
            ? 'Les membres du bureau et des comités qui font vivre les projets de la faculté.'
            : 'Les noms et portraits des membres seront ajoutés ici. Découvre déjà le bureau et les quatre comités.'}</p>
        </div>
        <ul className="team-gallery" role="list">
          {entries.map(({ id, name, role, photo, emblem }) => (
            <li className="card team-card" key={id}>
              <div className="team-portrait">
                {photo ? <img className="team-photo" src={photo} alt="" loading="lazy" decoding="async" /> : (
                  <span className="team-avatar" aria-hidden="true">
                    {emblem
                      ? <img src={emblem} alt="" width="64" height="64" loading="lazy" decoding="async" />
                      : name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('fr')}
                  </span>
                )}
              </div>
              <div className="team-caption">
                <h3>{name}</h3>
                <p>{role}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Home() {
  return (
    <>
      <section className="home-hero">
        <div className="shell section hero-layout">
          <div className="hero-copy" data-enter>
            <p className="hero-faculty">Faculté de médecine dentaire de Rabat</p>
            <h1>Bureau des <em>étudiants</em></h1>
            <p className="hero-intro">Au BDE FMDR, la vie à la faculté se prolonge après les cours. On y trouve des camarades avec qui monter un projet, préparer un événement ou donner de son temps lors d’une action solidaire.</p>
            <div className="hero-links">
              <Link to="/nos-comites" className="button">Découvrir les comités <Arrow /></Link>
              <Link to="/nos-actions" className="text-link">Voir nos actions <Arrow /></Link>
            </div>
          </div>
          <figure className="hero-photo" data-enter>
            <Photo image={studentLifePhoto} eager />
          </figure>
        </div>
      </section>
      <HomeTeam />
      <section className="shell section" aria-labelledby="home-committees">
        <div className="section-heading">
          <div>
            <h2 id="home-committees">Les quatre comités du bureau</h2>
            <p>Tu as envie de faire du bénévolat, d’organiser une sortie, de débattre ou de découvrir d’autres cultures ? Les quatre comités te donnent chacun une façon de t’impliquer.</p>
          </div>
          <Link to="/nos-comites" className="text-link">Explorer tous les comités <Arrow /></Link>
        </div>
        <div className="home-grid">
          {committees.map((committee) => (
            <Link key={committee.name} to={actionLink({ comite: committee.name })} className="card card-link card-body home-committee">
              <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
              <h3>{committee.name}</h3>
              <p className="meta">{committee.category}</p>
              <p className="card-description">{committee.summary}</p>
              <span className="text-link">Voir les actions <Arrow /></span>
            </Link>
          ))}
        </div>
      </section>
      <section className="shell section home-field" aria-labelledby="featured-story">
        <div className="field-feature">
          <Photo image={featuredAction} />
          <div className="field-feature-copy">
            <p className="meta">DentAid · Errachidia</p>
            <h2 id="featured-story">{errachidiaStory.title}</h2>
            <p>Une caravane dentaire se prépare en équipe. À Errachidia, les bénévoles accueillent les familles, organisent le matériel et aident à orienter les patients entre les postes de soins.</p>
            <Link className="text-link" to={actionLink({ action: featuredAction.id })}>Lire le récit <Arrow /></Link>
          </div>
        </div>
      </section>
    </>
  )
}

export function Committees() {
  return (
    <section className="shell section">
      <PageIntro title="Nos comités">Chaque comité réunit des étudiants autour d’un domaine différent. Parcours leurs actions pour découvrir les projets qui se préparent sur le campus et sur le terrain.</PageIntro>
      <div className="committee-grid">
        {committees.map((committee) => (
          <article className="card" key={committee.name}>
            <Photo image={actions.find((action) => action.id === committee.photo)} />
            <div className="card-body">
              <div className="committee-heading">
                <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
                <div>
                  <p className="meta">{committee.category}</p>
                  <h2>{committee.name}</h2>
                </div>
              </div>
              <p className="card-description">{committee.description}</p>
              <Link className="text-link" to={actionLink({ comite: committee.name })} aria-label={`Voir les actions de ${committee.name}`}>Voir ses actions <Arrow /></Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ActionStory({ committee }) {
  return (
    <article className="shell section story">
      <div data-enter>
        <Link className="text-link back-link" to={actionLink(committee ? { comite: committee } : {})}>
          <Arrow back /> Retour à l’archive des actions
        </Link>
        <p className="meta">DentAid · Errachidia</p>
        <h1>{errachidiaStory.title}</h1>
        <p className="story-lead">{errachidiaStory.description}</p>
      </div>
      <figure className="story-photo" data-enter>
        <Photo image={featuredAction} eager />
        <figcaption>{errachidiaStory.caption}</figcaption>
      </figure>
      <div className="story-layout">
        <div className="story-copy">
          {errachidiaStory.sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </section>
          ))}
        </div>
        <aside className="story-aside card">
          <h2>Repères de l’action</h2>
          <dl>
            <dt>Comité</dt><dd>DentAid · Comité caritatif</dd>
            <dt>Lieu</dt><dd>Errachidia</dd>
            <dt>Autres destinations DentAid</dt><dd>Douar Sidi Majbar (région de Taza), Khénifra-Ajdir</dd>
          </dl>
          <Link className="button" to="/partenariats?comite=DentAid">Soutenir une caravane <Arrow /></Link>
        </aside>
      </div>
    </article>
  )
}

export function Actions() {
  const [params, setParams] = useSearchParams()
  const committee = committees.find(({ name }) => name === params.get('comite'))?.name ?? ''

  if (params.get('action') === featuredAction.id) {
    return <ActionStory committee={committee} />
  }

  const displayed = committee ? actions.filter((action) => action.committee === committee) : actions
  const filters = [{ name: 'Toutes', value: '' }, ...committees.map(({ name }) => ({ name, value: name }))]

  return (
    <section className="shell section">
      <PageIntro title="Nos actions">Des premiers jours à la faculté aux caravanes dentaires, retrouve en images les projets des quatre comités du BDE FMDR.</PageIntro>
      <div className="filters" role="group" aria-label="Filtrer les actions par comité">
        {filters.map(({ name, value }) => (
          <button key={name} type="button" aria-pressed={committee === value} onClick={() => {
            if (committee !== value) setParams(value ? { comite: value } : {})
          }}>{name}</button>
        ))}
      </div>
      <p className="action-count" role="status">
        {displayed.length} {displayed.length === 1 ? 'action affichée' : 'actions affichées'}
      </p>
      <div className="action-grid">
        {displayed.map((action) => (
          <article className="card" key={action.id}>
            <Photo image={action} />
            <div className="card-body">
              <p className="meta">{[action.committee, action.location].filter(Boolean).join(' · ')}</p>
              <h2>{action.title}</h2>
              <p className="card-description">{action.description}</p>
              {action === featuredAction && (
                <Link className="text-link" to={actionLink({ ...(committee && { comite: committee }), action: action.id })}>
                  Ouvrir le récit <Arrow />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
