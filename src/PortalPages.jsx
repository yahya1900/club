import { Link, useSearchParams } from 'react-router-dom'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction, studentLifePhoto } from './content.js'
import HomeTeam from './HomeTeam.jsx'
import { Arrow, GlassLink, GlassSelect } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

const actionsPath = '/nos-actions'
const committeesPath = '/nos-comites'

function actionLink(params = {}) {
  const query = new URLSearchParams(params).toString()
  return query ? `${actionsPath}?${query}` : actionsPath
}

export function PageIntro({ title, children }) {
  return (
    <div className="page-intro" data-enter>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}

export function Photo({ image, eager = false }) {
  const { t } = useLocale()
  return (
    <div className={`photo photo-${image.id}`}>
      <img
        src={`/images/${image.id}.jpg`}
        alt={t(image.alt)}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
      />
    </div>
  )
}

export function Home() {
  const { t } = useLocale()
  return (
    <>
      <section className="home-hero" data-hero>
        <div className="shell section hero-layout">
          <div className="hero-copy">
            <p className="eyebrow" data-hero-copy>{t('Faculté de médecine dentaire de Rabat')}</p>
            <h1 data-hero-copy>{t('Bureau des étudiants')}</h1>
            <p className="hero-intro" data-hero-copy>{t('Le BDE FMDR réunit les étudiants autour de projets sur le campus et sur le terrain.')}</p>
            <div data-hero-copy><GlassLink to={committeesPath} variant="primary">{t('Découvrir les comités')} <Arrow /></GlassLink></div>
          </div>
          <figure className="hero-collage" data-hero-photo>
            <Photo image={studentLifePhoto} eager />
            <Photo image={actions.find(({ id }) => id === 'integration')} />
          </figure>
        </div>
      </section>
      <section className="shell section home-committees" aria-labelledby="home-committees" data-reveal>
        <div className="home-section-copy" data-reveal-item>
          <h2 id="home-committees">{t('Les quatre comités du bureau')}</h2>
          <p>{t('Chaque comité organise ses propres activités, des rencontres de rentrée aux missions solidaires, en passant par les débats et les échanges interculturels.')}</p>
        </div>
        <ul className="home-committee-list" data-reveal-item>
          {committees.map(({ name, category }) => (
            <li key={name}><Link to={`${committeesPath}#comite-${name}`}>
              <strong>{name}</strong><span>{t(category)}</span><Arrow />
            </Link></li>
          ))}
        </ul>
      </section>
      <section className="shell section home-field" aria-labelledby="featured-story" data-reveal>
        <div className="field-feature">
          <Photo image={featuredAction} />
          <div className="field-feature-copy">
            <p className="meta">DentAid · {t('Errachidia')}</p>
            <h2 id="featured-story">{t(errachidiaStory.title)}</h2>
            <p>{t(errachidiaStory.description)}</p>
            <Link className="text-link" to={actionLink({ action: featuredAction.id })}>{t('Lire le récit')} <Arrow /></Link>
          </div>
        </div>
      </section>
      <HomeTeam />
      <section className="shell section home-engagement" aria-labelledby="engagement-heading" data-reveal>
        <div>
          <h2 id="engagement-heading">{t('Participer à la vie du BDE')}</h2>
          <p>{t('Pour rejoindre un comité, écrivez au bureau et indiquez les activités qui vous intéressent. Les associations, entreprises et institutions peuvent aussi proposer une collaboration autour d’un projet.')}</p>
        </div>
        <div className="engagement-links">
          <GlassLink variant="primary" to="/contact">{t('Écrire au bureau')} <Arrow /></GlassLink>
        </div>
      </section>
    </>
  )
}

export function About() {
  const { t } = useLocale()
  const welcomePhoto = actions.find(({ id }) => id === 'integration')

  return (
    <>
      <section className="about-banner" data-hero aria-labelledby="about-title">
        <div className="about-banner-image" data-hero-photo><Photo image={welcomePhoto} eager /></div>
        <div className="shell about-banner-layout">
          <div className="about-hero-copy">
            <p className="hero-faculty" data-hero-copy>{t('Faculté de médecine dentaire de Rabat')}</p>
            <h1 id="about-title" data-hero-copy>{t('À propos du BDE')}</h1>
          </div>
          <p className="about-caption">{t(welcomePhoto.title)} <span>· {welcomePhoto.committee}</span></p>
        </div>
      </section>
      <section className="shell section about-story" aria-labelledby="about-intro" data-reveal>
        <div className="about-story-copy" data-reveal-item>
          <h2 id="about-intro">{t('Bureau des étudiants')}</h2>
          <p>{t('Le Bureau des étudiants rassemble les étudiants de la Faculté de médecine dentaire de Rabat autour de projets qui complètent leur vie à la faculté.')}</p>
          <Link className="text-link" to="/#equipe">{t('Rencontrer l’équipe')} <Arrow /></Link>
        </div>
        <div className="about-crops" data-reveal-item>
          {[studentLifePhoto, actions.find(({ id }) => id === 'forum'), actions.find(({ id }) => id === 'cultures')].map((entry) => (
            <Photo key={entry.id} image={entry} />
          ))}
        </div>
      </section>
      <section className="about-values" aria-labelledby="about-values-title" data-reveal>
        <div className="shell section">
          <h2 id="about-values-title">{t('Les quatre comités du bureau')}</h2>
          <ul className="about-value-strip" data-reveal-item>
            {committees.map(({ name, category }) => (
              <li key={name}>
                <Link to={`${committeesPath}#comite-${name}`}><strong>{name}</strong><span>{t(category)}</span></Link>
              </li>
            ))}
          </ul>
          <div className="about-value-panel" data-reveal-item>
            <div className="about-mission">
              <h3>{t('Le rôle du bureau')}</h3>
              <p>{t('Le BDE coordonne quatre comités. Leurs activités vont de l’accueil des nouveaux étudiants aux caravanes dentaires, en passant par les rencontres scientifiques, sportives et culturelles.')}</p>
              <p>{t('Ces projets donnent aux étudiants l’occasion de se rencontrer, de monter des initiatives ensemble et de s’engager dans la vie de la faculté.')}</p>
            </div>
            <div className="about-participation" aria-labelledby="about-participation-title">
              <h3 id="about-participation-title">{t('Comment participer')}</h3>
              <p>{t('Si une activité ou un comité vous intéresse, présentez-vous au bureau en indiquant ce qui vous motive. Pour un projet avec une association, une entreprise ou une institution, utilisez le formulaire de partenariat.')}</p>
              <Link className="text-link" to="/contact">{t('Écrire au bureau')} <Arrow /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export function Committees() {
  const { t } = useLocale()
  return (
    <>
      <section className="committees-hero dark-surface" aria-labelledby="committees-title" data-hero>
        <div className="shell section committees-hero-layout">
          <div className="editorial-copy">
            <p className="eyebrow" data-hero-copy>{t('Bureau des étudiants')}</p>
            <h1 id="committees-title" data-hero-copy>{t('Nos comités')}</h1>
            <p className="editorial-lead" data-hero-copy>{t('Découvrez le rôle de chaque comité, les activités qu’il organise et les projets auxquels les étudiants peuvent participer.')}</p>
          </div>
          <figure className="committee-collage" data-hero-photo>
            <Photo image={actions.find(({ id }) => id === 'integration')} eager />
            <Photo image={actions.find(({ id }) => id === 'oudayas')} />
          </figure>
        </div>
      </section>
      <div className="committee-index">
        <nav className="shell" aria-label={t('Choisir un comité')}>
          <ul>
            {committees.map(({ name }) => (
              <li key={name}><Link to={`#comite-${name}`}>{name}<Arrow direction="down" /></Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="shell committee-directory">
        {committees.map((committee) => {
          const id = `comite-${committee.name}`
          const project = actions.find((action) => action.id === committee.photo)
          return (
            <article className="committee-entry" key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-title`} data-reveal>
              <figure className="editorial-image" data-reveal-item>
                <Photo image={project} />
                <figcaption>{t(project.title)}</figcaption>
              </figure>
              <div className="committee-entry-body" data-reveal-item>
                <div className="committee-heading">
                  <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
                  <div>
                    <p className="eyebrow">{t(committee.category)}</p>
                    <h2 id={`${id}-title`}>{committee.name}</h2>
                  </div>
                </div>
                <div className="committee-copy">
                  <p>{t(committee.description)}</p>
                  <p>{t(committee.activities)}</p>
                </div>
                <Link className="text-link" to={actionLink({ comite: committee.name })}
                  aria-label={t('Voir les actions de {committee}', { committee: committee.name })}>
                  {t('Voir les actions')} <Arrow />
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

function ActionStory({ committee }) {
  const { t } = useLocale()
  return (
    <article className="shell section story">
      <div data-enter>
        <Link className="back-link text-link" to={actionLink(committee ? { comite: committee } : {})}>
          <Arrow back /> {t('Retour à l’archive des actions')}
        </Link>
        <p className="meta">DentAid · {t('Errachidia')}</p>
        <h1>{t(errachidiaStory.title)}</h1>
        <p className="story-lead">{t(errachidiaStory.description)}</p>
      </div>
      <figure className="story-photo" data-enter>
        <Photo image={featuredAction} eager />
        <figcaption>{t(errachidiaStory.caption)}</figcaption>
      </figure>
      <div className="story-layout">
        <div className="story-copy">
          {errachidiaStory.sections.map((section) => (
            <section key={section.title}>
              <h2>{t(section.title)}</h2>
              <p>{t(section.text)}</p>
            </section>
          ))}
        </div>
        <aside className="story-aside">
          <h2>{t('Repères de l’action')}</h2>
          <dl>
            <dt>{t('Comité')}</dt><dd>DentAid · {t('Comité caritatif')}</dd>
            <dt>{t('Lieu')}</dt><dd>{t('Errachidia')}</dd>
            <dt>{t('Autres destinations DentAid')}</dt><dd>{t('Douar Sidi Majbar (région de Taza), Khénifra-Ajdir')}</dd>
          </dl>
          <GlassLink variant="primary" to="/partenariats?comite=DentAid">{t('Soutenir une caravane')} <Arrow /></GlassLink>
        </aside>
      </div>
    </article>
  )
}

export function Actions() {
  const { t, number } = useLocale()
  const [params, setParams] = useSearchParams()
  const committee = committees.find(({ name }) => name === params.get('comite'))
  const selected = committee?.name ?? ''

  if (params.get('action') === featuredAction.id) {
    return <ActionStory committee={selected} />
  }

  const displayed = committee ? actions.filter((action) => action.committee === selected) : actions
  const [lead, ...projects] = displayed
  const leadStory = lead === featuredAction

  return (
    <section className="shell section actions-page" aria-labelledby="projects-title">
      <div className="projects-intro" data-enter>
        <h1 id="projects-title">{t('Nos actions')}</h1>
        <p>{t('Retrouvez en images les projets des quatre comités, des premières rencontres à la faculté aux missions dentaires sur le terrain.')}</p>
      </div>
      <div className="project-toolbar">
        <label className="project-filter">
          <span>{t('Filtrer les actions par comité')}</span>
          <GlassSelect value={selected} onChange={({ target }) => setParams(target.value ? { comite: target.value } : {})}>
            <option value="">{t('Toutes')}</option>
            {committees.map(({ name }) => <option key={name} value={name}>{name}</option>)}
          </GlassSelect>
        </label>
        <p className="action-count" role="status">
          {t('Actions affichées : {count}', { count: number(displayed.length) })}
        </p>
      </div>
      {lead ? <article className="project-lead dark-surface" aria-labelledby="action-spotlight-title" data-enter key={lead.id}>
        <Photo image={lead} eager />
        <div className="project-lead-copy">
          <p className="eyebrow">{lead.committee}{lead.location && ` · ${t(lead.location)}`}</p>
          <h2 id="action-spotlight-title">{t(lead.title)}</h2>
          <p>{t(lead.description)}</p>
          {leadStory && <Link className="text-link" to={actionLink({ ...(selected && { comite: selected }), action: lead.id })}>
            {t('Ouvrir le récit')} <Arrow />
          </Link>}
        </div>
      </article> : <p className="action-count">{t('Aucune action publiée pour ce comité.')}</p>}
      <div className="project-archive">
        {projects.map((action) => (
          <article className="project-entry" key={action.id} data-reveal>
            <div className="editorial-image" data-reveal-item>
              <Photo image={action} />
            </div>
            <div className="project-entry-copy" data-reveal-item>
              <p className="eyebrow">{action.committee}{action.location && ` · ${t(action.location)}`}</p>
              <h2>{t(action.title)}</h2>
              <p>{t(action.description)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
