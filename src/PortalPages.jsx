import { Link, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Asterisk, BookOpen, CalendarDays, HandHeart, Landmark, UsersRound } from 'lucide-react'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction, studentLifePhoto, teamGallery } from './content.js'
import HomeTeam from './HomeTeam.jsx'
import { Arrow, GlassButton, GlassIcon, GlassLink } from './Glass.jsx'
import { useLocale } from './i18n.jsx'

const actionsPath = '/nos-actions'
const communitiesPath = '/nos-comites'

function actionLink(params = {}) {
  const query = new URLSearchParams(params).toString()
  return query ? `${actionsPath}?${query}` : actionsPath
}

export function PageIntro({ title, children, featured = false }) {
  return (
    <div className={featured ? 'page-intro page-intro--featured' : 'page-intro'} data-enter>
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

function CampusCollage() {
  return (
    <figure className="campus-collage" data-hero-photo>
      <Photo image={studentLifePhoto} eager />
      <Photo image={actions.find(({ id }) => id === 'forum')} />
      <Photo image={actions.find(({ id }) => id === 'sensibilisation')} />
      <span className="collage-emblem" aria-hidden="true"><UsersRound /></span>
      <Asterisk className="collage-star" aria-hidden="true" />
    </figure>
  )
}

const committeeIcons = {
  DentAid: HandHeart,
  Dentamine: CalendarDays,
  Dentelligence: BookOpen,
  DentaBridge: UsersRound,
}

function CommunityRail({ directory = false }) {
  const { t } = useLocale()
  return (
    <nav className="community-rail" aria-label={t('Choisir un comité')}>
      <ul className="shell">
        {committees.map(({ name }) => {
          const hash = `#comite-${name}`
          return (
            <li key={name}>
              {directory
                ? <a href={hash}><Asterisk aria-hidden="true" />{name}</a>
                : <Link to={communitiesPath + hash}><Asterisk aria-hidden="true" />{name}</Link>}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function Home() {
  const { t } = useLocale()
  return (
    <>
      <section className="home-hero" data-hero>
        <div className="shell section hero-layout">
          <div className="hero-copy">
            <p className="portal-kicker" data-hero-copy><Asterisk aria-hidden="true" />{t('Bureau des étudiants')}</p>
            <h1 data-hero-copy>{t('La vie étudiante')} <span>{t('se vit ensemble.')}</span></h1>
            <p className="hero-intro" data-hero-copy>{t('De la semaine d’intégration aux caravanes dentaires, le BDE FMDR réunit les étudiants autour de quatre comités.')}</p>
            <div className="hero-links" data-hero-copy>
              <GlassLink to={communitiesPath} variant="primary">{t('Découvrir les comités')} <Arrow /></GlassLink>
              <GlassLink to={actionsPath}>{t('Voir les actions')} <Arrow /></GlassLink>
            </div>
          </div>
          <CampusCollage />
        </div>
      </section>
      <CommunityRail />
      <section className="home-committees" aria-labelledby="home-committees">
        <div className="shell section" data-reveal>
          <div className="section-heading" data-reveal-item>
            <div>
              <p className="portal-kicker"><Asterisk aria-hidden="true" />{t('Nos communautés')}</p>
              <h2 id="home-committees">{t('Les quatre comités du bureau')}</h2>
            </div>
            <GlassLink to={communitiesPath} variant="light">{t('Explorer tous les comités')} <Arrow /></GlassLink>
          </div>
          <div className="home-grid">
            {committees.map((committee) => {
              const Icon = committeeIcons[committee.name]
              return (
                <article key={committee.name} className="home-committee" data-reveal-item>
                  <Photo image={actions.find(({ id }) => id === committee.photo)} />
                  <div className="card-body">
                    <p className="meta"><Icon aria-hidden="true" />{t(committee.category)}</p>
                    <h3>{committee.name}</h3>
                    <p className="card-description">{t(committee.summary)}</p>
                    <Link className="community-card-link" to={`${communitiesPath}#comite-${committee.name}`}>
                      <span>{t('Découvrir le comité')}<span className="visually-hidden"> · {committee.name}</span></span>
                      <ArrowUpRight aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>
      <section className="home-student-band">
        <div className="shell section home-student-life" aria-labelledby="student-life-title" data-reveal>
          <figure className="home-student-photo" data-reveal-item>
            <Photo image={actions.find(({ id }) => id === 'integration')} />
            <figcaption>{t('Semaine d’intégration')} <span>· Dentamine</span></figcaption>
          </figure>
          <div className="home-student-copy" data-reveal-item>
            <h2 id="student-life-title">{t('La vie étudiante au-delà des cours')}</h2>
            <p>{t('Le BDE est un point de rencontre pour les étudiants qui souhaitent s’impliquer dans la vie de la faculté. Il y a plusieurs façons de participer, que vous arriviez à Rabat ou que vous connaissiez déjà le campus.')}</p>
            <p>{t('Les actions réunissent des étudiants autour d’un projet concret. Vous pouvez explorer les initiatives passées, repérer le comité qui vous intéresse et écrire au bureau pour en savoir plus.')}</p>
            <GlassLink to={actionsPath}>{t('Voir les actions')} <Arrow /></GlassLink>
          </div>
        </div>
      </section>
      <section className="shell section home-field" aria-labelledby="featured-story" data-reveal>
        <div className="field-feature">
          <Photo image={featuredAction} />
          <div className="field-feature-copy">
            <p className="meta">DentAid · {t('Errachidia')}</p>
            <h2 id="featured-story">{t(errachidiaStory.title)}</h2>
            <p>{t(errachidiaStory.description)}</p>
            <GlassLink variant="on-dark" to={actionLink({ action: featuredAction.id })}>{t('Lire le récit')} <Arrow /></GlassLink>
          </div>
        </div>
      </section>
      <HomeTeam {...teamGallery} />
      <section className="shell section home-engagement" aria-labelledby="engagement-heading" data-reveal>
        <div>
          <h2 id="engagement-heading">{t('Participer à la vie du BDE')}</h2>
          <p>{t('Pour rejoindre un comité, écrivez au bureau et indiquez les activités qui vous intéressent. Les associations, entreprises et institutions peuvent aussi proposer une collaboration autour d’un projet.')}</p>
        </div>
        <div className="engagement-links">
          <GlassLink variant="primary" to="/contact">{t('Écrire au bureau')} <Arrow /></GlassLink>
          <GlassLink to="/partenariats">{t('Proposer un partenariat')} <Arrow /></GlassLink>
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
          <GlassLink variant="primary" to="/nos-comites">{t('Découvrir les comités')} <Arrow /></GlassLink>
          <GlassLink to="/#equipe">{t(teamGallery.isDemo ? 'Voir la galerie' : 'Rencontrer l’équipe')} <Arrow /></GlassLink>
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
                <GlassIcon icon={committeeIcons[name]} />
                <strong>{name}</strong>
                <span>{t(category)}</span>
              </li>
            ))}
          </ul>
          <div className="about-value-panel" data-reveal-item>
            <div className="about-mission">
              <h3><GlassIcon icon={Landmark} />{t('Le rôle du bureau')}</h3>
              <p>{t('Le BDE coordonne quatre comités. Leurs activités vont de l’accueil des nouveaux étudiants aux caravanes dentaires, en passant par les rencontres scientifiques, sportives et culturelles.')}</p>
              <p>{t('Ces projets donnent aux étudiants l’occasion de se rencontrer, de monter des initiatives ensemble et de s’engager dans la vie de la faculté.')}</p>
              <GlassLink to={actionsPath}>{t('Voir les actions')} <Arrow /></GlassLink>
            </div>
            <div className="about-participation" aria-labelledby="about-participation-title">
              <h3 id="about-participation-title"><GlassIcon icon={UsersRound} />{t('Comment participer')}</h3>
              <p>{t('Si une activité ou un comité vous intéresse, présentez-vous au bureau en indiquant ce qui vous motive. Pour un projet avec une association, une entreprise ou une institution, utilisez le formulaire de partenariat.')}</p>
              <div className="about-participation-links">
                <GlassLink variant="primary" to="/contact">{t('Écrire au bureau')} <Arrow /></GlassLink>
                <GlassLink to="/partenariats">{t('Proposer un partenariat')} <Arrow /></GlassLink>
              </div>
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
      <section className="community-banner" aria-labelledby="community-title" data-hero>
        <div className="shell community-banner-layout">
          <div className="community-banner-copy">
            <p className="portal-kicker" data-hero-copy><Asterisk aria-hidden="true" />{t('Bureau des étudiants')}</p>
            <h1 id="community-title" data-hero-copy>{t('Nos communautés')}</h1>
            <p data-hero-copy>{t('Découvrez le rôle de chaque comité, les activités qu’il organise et les projets auxquels les étudiants peuvent participer.')}</p>
          </div>
          <div className="community-banner-photo" data-hero-photo>
            <Photo image={studentLifePhoto} eager />
            <Asterisk aria-hidden="true" />
          </div>
        </div>
      </section>
      <CommunityRail directory />
      <div className="shell section committee-directory">
        {committees.map((committee) => {
          const id = `comite-${committee.name}`
          return (
            <article className="committee-entry" key={id} id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
              <Photo image={actions.find(({ id }) => id === committee.photo)} />
              <div className="committee-entry-body">
                <div className="committee-heading">
                  <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
                  <div>
                    <p className="meta">{t(committee.category)}</p>
                    <h2 id={`${id}-title`}>{committee.name}</h2>
                  </div>
                </div>
                <div className="committee-copy">
                  <p>{t(committee.description)}</p>
                  <p>{t(committee.activities)}</p>
                </div>
                <div className="committee-links">
                  <GlassLink variant="primary" to={actionLink({ comite: committee.name })}
                    aria-label={t('Voir les actions de {committee}', { committee: committee.name })}>
                    {t('Voir les actions')} <Arrow />
                  </GlassLink>
                  <GlassLink to={`/contact?comite=${committee.name}`}>
                    <span>{t('Rejoindre le comité')}<span className="visually-hidden"> · {committee.name}</span></span> <Arrow />
                  </GlassLink>
                </div>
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
        <GlassLink className="back-link" to={actionLink(committee ? { comite: committee } : {})}>
          <Arrow back /> {t('Retour à l’archive des actions')}
        </GlassLink>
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
        <aside className="story-aside card">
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
  const showSpotlight = displayed.includes(featuredAction)
  const projects = displayed.filter((action) => action !== featuredAction)
  const filters = [{ name: 'Toutes', value: '' }, ...committees.map(({ name }) => ({ name, value: name }))]

  return (
    <section className="shell section actions-page">
      <PageIntro title={t('Nos actions')} featured>{t('Retrouvez en images les projets des quatre comités, des premières rencontres à la faculté aux missions dentaires sur le terrain.')}</PageIntro>
      <div className="project-toolbar">
        <div className="filters glass-dock" role="group" aria-label={t('Filtrer les actions par comité')}>
          {filters.map(({ name, value }) => (
            <GlassButton key={name} variant="quiet" aria-pressed={selected === value} onClick={() => {
              if (selected !== value) setParams(value ? { comite: value } : {})
            }}>{t(name)}</GlassButton>
          ))}
        </div>
        <p className="action-count" role="status">
          {t('Actions affichées : {count}', { count: number(displayed.length) })}
        </p>
      </div>
      {committee && <p className="action-context">{t(committee.summary)}</p>}
      {showSpotlight && (
        <article className="action-spotlight" aria-labelledby="action-spotlight-title">
          <Photo image={featuredAction} />
          <div className="action-spotlight-body">
            <p className="meta">DentAid · {t('Errachidia')}</p>
            <h2 id="action-spotlight-title">{t(featuredAction.title)}</h2>
            <p>{t(featuredAction.description)}</p>
            <GlassLink variant="on-dark" to={actionLink({ ...(selected && { comite: selected }), action: featuredAction.id })}>
              {t('Ouvrir le récit')} <Arrow />
            </GlassLink>
          </div>
        </article>
      )}
      <div className="action-grid" data-count={projects.length}>
        {projects.map((action) => (
          <article className="project-card" key={action.id}>
            <div className="project-media">
              <Photo image={action} />
              <span className="project-committee">{action.committee}</span>
            </div>
            <div className="project-card-body">
              {action.location && <p className="meta">{t(action.location)}</p>}
              <h2>{t(action.title)}</h2>
              <p className="card-description">{t(action.description)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
