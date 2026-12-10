import { Link, useSearchParams } from 'react-router-dom'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction, studentLifePhoto } from './content.js'
import HomeTeam from './HomeTeam.jsx'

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

export function Home() {
  return (
    <>
      <section className="home-hero">
        <div className="shell section hero-layout">
          <div className="hero-copy" data-enter>
            <p className="hero-faculty">Faculté de médecine dentaire de Rabat</p>
            <h1>Bureau des <em>étudiants</em></h1>
            <div className="hero-intro">
              <p>Le BDE FMDR réunit les étudiants autour de projets sur le campus et sur le terrain.</p>
              <p>De la semaine d’intégration aux caravanes dentaires, ses quatre comités proposent des activités pour faire connaissance, s’engager et partager ses connaissances.</p>
            </div>
            <div className="hero-links">
              <Link to="/nos-comites" className="button">Découvrir les comités <Arrow /></Link>
              <a href="#equipe" className="hero-team-link">Rencontrer l’équipe <span aria-hidden="true">↓</span></a>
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
            <p>Chaque comité organise ses propres activités, des rencontres de rentrée aux missions solidaires, en passant par les débats et les échanges interculturels.</p>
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
            <p>{errachidiaStory.description}</p>
            <Link className="text-link" to={actionLink({ action: featuredAction.id })}>Lire le récit <Arrow /></Link>
          </div>
        </div>
      </section>
      <section className="shell section home-engagement" aria-labelledby="engagement-heading">
        <div>
          <h2 id="engagement-heading">Participer à la vie du BDE</h2>
          <p>Pour rejoindre un comité, écrivez au bureau et indiquez les activités qui vous intéressent. Les associations, entreprises et institutions peuvent aussi proposer une collaboration autour d’un projet.</p>
        </div>
        <div className="engagement-links">
          <Link className="button" to="/contact">Écrire au bureau <Arrow /></Link>
          <Link className="text-link" to="/partenariats">Proposer un partenariat <Arrow /></Link>
        </div>
      </section>
    </>
  )
}

export function Committees() {
  return (
    <section className="shell section">
      <PageIntro title="Nos comités">Découvrez le rôle de chaque comité, les activités qu’il organise et les projets auxquels les étudiants peuvent participer.</PageIntro>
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
              <div className="committee-copy card-description">
                <p>{committee.description}</p>
                <p>{committee.activities}</p>
              </div>
              <Link className="text-link" to={actionLink({ comite: committee.name })} aria-label={`Voir les actions de ${committee.name}`}>Voir les actions <Arrow /></Link>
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
  const committee = committees.find(({ name }) => name === params.get('comite'))
  const selected = committee?.name ?? ''

  if (params.get('action') === featuredAction.id) {
    return <ActionStory committee={selected} />
  }

  const displayed = committee ? actions.filter((action) => action.committee === selected) : actions
  const filters = [{ name: 'Toutes', value: '' }, ...committees.map(({ name }) => ({ name, value: name }))]

  return (
    <section className="shell section">
      <PageIntro title="Nos actions">Retrouvez en images les projets des quatre comités, des premières rencontres à la faculté aux missions dentaires sur le terrain.</PageIntro>
      <div className="filters" role="group" aria-label="Filtrer les actions par comité">
        {filters.map(({ name, value }) => (
          <button key={name} type="button" aria-pressed={selected === value} onClick={() => {
            if (selected !== value) setParams(value ? { comite: value } : {})
          }}>{name}</button>
        ))}
      </div>
      {committee && <p className="action-context">{committee.summary}</p>}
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
                <Link className="text-link" to={actionLink({ ...(selected && { comite: selected }), action: action.id })}>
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
