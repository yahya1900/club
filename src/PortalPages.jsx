import { Link, useSearchParams } from 'react-router-dom'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction } from './content.js'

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

function Photo({ action, eager = false }) {
  return (
    <div className={`photo photo-${action.id}`}>
      <img
        src={`/images/${action.id}.jpg`}
        alt={`Illustration · ${action.alt}`}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
      />
      <span className="photo-credit" aria-hidden="true">Image d’illustration</span>
    </div>
  )
}

export function Home() {
  return (
    <>
      <section className="shell section home-hero">
        <div className="hero-copy" data-enter>
          <div>
            <h1>Bureau des étudiants</h1>
            <p className="subtitle">Faculté de médecine dentaire de Rabat</p>
          </div>
          <p>Découvrez la vie étudiante, les initiatives caritatives, scientifiques, sportives et internationales portées par nos quatre comités tout au long de l’année.</p>
          <Link to="/nos-comites" className="button">Découvrir les comités <Arrow /></Link>
        </div>
        <Link className="card card-link feature-card" to={actionLink({ action: featuredAction.id })} data-enter>
          <figure>
            <Photo action={featuredAction} eager />
            <figcaption>
              <strong>{errachidiaStory.title}</strong>
              <span className="text-link">Lire le récit <Arrow /></span>
            </figcaption>
          </figure>
        </Link>
      </section>
      <section className="shell section" aria-labelledby="home-committees">
        <div className="section-heading">
          <div>
            <h2 id="home-committees">Les quatre comités du bureau</h2>
            <p>Chaque comité anime un volet complémentaire de la vie étudiante à la faculté.</p>
          </div>
          <Link to="/nos-comites" className="text-link">Explorer tous les comités <Arrow /></Link>
        </div>
        <div className="home-grid">
          {committees.map((committee) => (
            <Link key={committee.name} to={actionLink({ comite: committee.name })} className="card card-link card-body">
              <p className="meta">{committee.category}</p>
              <h3>{committee.name}</h3>
              <p className="card-description">{committee.summary}</p>
              <span className="text-link">Voir les actions <Arrow /></span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}

export function Committees() {
  return (
    <section className="shell section">
      <PageIntro title="Nos comités">Quatre pôles complémentaires animés par les étudiants de la faculté, chacun ouvert aux nouveaux membres et aux initiatives collectives.</PageIntro>
      <div className="committee-grid">
        {committees.map((committee) => (
          <article className="card" key={committee.name}>
            <Photo action={actions.find((action) => action.id === committee.photo)} />
            <div className="card-body">
              <div className="committee-heading">
                {committee.logo && <img className="committee-logo" src={committee.logo} alt="Emblème du comité DentAid" width="56" height="56" loading="lazy" />}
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
        <Photo action={featuredAction} eager />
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
      <PageIntro title="Nos actions">Retrouvez les initiatives menées par les quatre comités du BDE FMDR.</PageIntro>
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
            <Photo action={action} />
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
