import { Link, useSearchParams } from 'react-router-dom'
import { committees } from '../shared/committees.js'
import { actions, errachidiaStory, featuredAction, studentLifePhoto, teamMembers } from './content.js'
import HomeTeam from './HomeTeam.jsx'
import { useLocale } from './i18n.jsx'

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
            <p className="hero-faculty" data-hero-copy>{t('Faculté de médecine dentaire de Rabat')}</p>
            <h1 data-hero-copy>{t('Bureau des étudiants')}</h1>
            <div className="hero-intro" data-hero-copy>
              <p>{t('Le BDE FMDR réunit les étudiants autour de projets sur le campus et sur le terrain.')}</p>
              <p>{t('De la semaine d’intégration aux caravanes dentaires, ses quatre comités proposent des activités pour faire connaissance, s’engager et partager ses connaissances.')}</p>
            </div>
            <div className="hero-links" data-hero-copy>
              <Link to="/nos-comites" className="button">{t('Découvrir les comités')} <Arrow /></Link>
              {teamMembers.length > 0 ? (
                <a href="#equipe" className="hero-team-link">{t('Rencontrer l’équipe')} <span aria-hidden="true">↓</span></a>
              ) : (
                <Link to={actionsPath} className="hero-team-link">{t('Voir les actions')} <Arrow /></Link>
              )}
            </div>
          </div>
          <figure className="hero-photo" data-hero-photo>
            <Photo image={studentLifePhoto} eager />
          </figure>
        </div>
      </section>
      <section className="shell section home-student-life" aria-labelledby="student-life-title" data-reveal>
        <div className="home-student-copy" data-reveal-item>
          <h2 id="student-life-title">{t('La vie étudiante au-delà des cours')}</h2>
          <p>{t('Le BDE est un point de rencontre pour les étudiants qui souhaitent s’impliquer dans la vie de la faculté. Il y a plusieurs façons de participer, que vous arriviez à Rabat ou que vous connaissiez déjà le campus.')}</p>
          <p>{t('Les actions réunissent des étudiants autour d’un projet concret. Vous pouvez explorer les initiatives passées, repérer le comité qui vous intéresse et écrire au bureau pour en savoir plus.')}</p>
          <Link className="text-link" to={actionsPath}>{t('Voir les actions')} <Arrow /></Link>
        </div>
        <figure className="home-student-photo" data-reveal-item>
          <Photo image={actions.find(({ id }) => id === 'integration')} />
          <figcaption>{t('Semaine d’intégration')} <span>· Dentamine</span></figcaption>
        </figure>
      </section>
      <section className="shell section home-committees" aria-labelledby="home-committees" data-reveal>
        <div className="section-heading">
          <div>
            <h2 id="home-committees">{t('Les quatre comités du bureau')}</h2>
            <p>{t('Chaque comité organise ses propres activités, des rencontres de rentrée aux missions solidaires, en passant par les débats et les échanges interculturels.')}</p>
          </div>
          <Link to="/nos-comites" className="text-link">{t('Explorer tous les comités')} <Arrow /></Link>
        </div>
        <div className="home-grid">
          {committees.map((committee) => (
            <Link key={committee.name} to={actionLink({ comite: committee.name })} className="card card-link card-body home-committee" data-reveal-item>
              <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
              <h3>{committee.name}</h3>
              <p className="meta">{t(committee.category)}</p>
              <p className="card-description">{t(committee.summary)}</p>
              <span className="text-link">{t('Voir les actions')} <Arrow /></span>
            </Link>
          ))}
        </div>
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
      {teamMembers.length > 0 && <HomeTeam members={teamMembers} />}
      <section className="shell section home-engagement" aria-labelledby="engagement-heading" data-reveal>
        <div>
          <h2 id="engagement-heading">{t('Participer à la vie du BDE')}</h2>
          <p>{t('Pour rejoindre un comité, écrivez au bureau et indiquez les activités qui vous intéressent. Les associations, entreprises et institutions peuvent aussi proposer une collaboration autour d’un projet.')}</p>
        </div>
        <div className="engagement-links">
          <Link className="button" to="/contact">{t('Écrire au bureau')} <Arrow /></Link>
          <Link className="text-link" to="/partenariats">{t('Proposer un partenariat')} <Arrow /></Link>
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
      <section className="about-hero" data-hero aria-labelledby="about-title">
        <div className="shell section about-hero-layout">
          <div className="about-hero-copy">
            <p className="hero-faculty" data-hero-copy>{t('Faculté de médecine dentaire de Rabat')}</p>
            <h1 id="about-title" data-hero-copy>{t('À propos du BDE')}</h1>
            <p data-hero-copy>{t('Le Bureau des étudiants rassemble les étudiants de la Faculté de médecine dentaire de Rabat autour de projets qui complètent leur vie à la faculté.')}</p>
            <div data-hero-copy><Link className="button" to="/nos-comites">{t('Découvrir les comités')} <Arrow /></Link></div>
          </div>
          <figure className="home-student-photo about-cover" data-hero-photo>
            <Photo image={welcomePhoto} eager />
            <figcaption>{t(welcomePhoto.title)} <span>· {welcomePhoto.committee}</span></figcaption>
          </figure>
        </div>
      </section>
      <section className="shell section about-body" aria-labelledby="about-role" data-reveal>
        <div className="about-mission" data-reveal-item>
          <h2 id="about-role">{t('Le rôle du bureau')}</h2>
          <p>{t('Le BDE coordonne quatre comités. Leurs activités vont de l’accueil des nouveaux étudiants aux caravanes dentaires, en passant par les rencontres scientifiques, sportives et culturelles.')}</p>
          <p>{t('Ces projets donnent aux étudiants l’occasion de se rencontrer, de monter des initiatives ensemble et de s’engager dans la vie de la faculté.')}</p>
          <Link className="text-link" to={actionsPath}>{t('Voir les actions')} <Arrow /></Link>
        </div>
        <aside className="about-participation" data-reveal-item aria-labelledby="about-participation-title">
          <h2 id="about-participation-title">{t('Comment participer')}</h2>
          <p>{t('Si une activité ou un comité vous intéresse, présentez-vous au bureau en indiquant ce qui vous motive. Pour un projet avec une association, une entreprise ou une institution, utilisez le formulaire de partenariat.')}</p>
          <div className="about-participation-links">
            <Link className="button" to="/contact">{t('Écrire au bureau')} <Arrow /></Link>
            <Link className="text-link" to="/partenariats">{t('Proposer un partenariat')} <Arrow /></Link>
          </div>
        </aside>
      </section>
    </>
  )
}

export function Committees() {
  const { t } = useLocale()
  return (
    <section className="shell section">
      <PageIntro title={t('Nos comités')}>{t('Découvrez le rôle de chaque comité, les activités qu’il organise et les projets auxquels les étudiants peuvent participer.')}</PageIntro>
      <aside className="public-note">
        <strong>{t('Choisir un comité')}</strong>
        <p>{t('Partez des activités qui vous intéressent. Les fiches présentent le rôle des comités et renvoient vers leurs actions pour vous aider à trouver votre place.')}</p>
      </aside>
      <div className="committee-grid" data-reveal>
        {committees.map((committee) => (
          <article className="card" key={committee.name} data-reveal-item>
            <Photo image={actions.find((action) => action.id === committee.photo)} />
            <div className="card-body">
              <div className="committee-heading">
                <img className="committee-logo" src={committee.logo} alt="" width="56" height="56" loading="lazy" />
                <div>
                  <p className="meta">{t(committee.category)}</p>
                  <h2>{committee.name}</h2>
                </div>
              </div>
              <div className="committee-copy card-description">
                <p>{t(committee.description)}</p>
                <p>{t(committee.activities)}</p>
              </div>
              <Link className="text-link" to={actionLink({ comite: committee.name })} aria-label={t('Voir les actions de {committee}', { committee: committee.name })}>{t('Voir les actions')} <Arrow /></Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

function ActionStory({ committee }) {
  const { t } = useLocale()
  return (
    <article className="shell section story">
      <div data-enter>
        <Link className="text-link back-link" to={actionLink(committee ? { comite: committee } : {})}>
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
        <aside className="story-aside card">
          <h2>{t('Repères de l’action')}</h2>
          <dl>
            <dt>{t('Comité')}</dt><dd>DentAid · {t('Comité caritatif')}</dd>
            <dt>{t('Lieu')}</dt><dd>{t('Errachidia')}</dd>
            <dt>{t('Autres destinations DentAid')}</dt><dd>{t('Douar Sidi Majbar (région de Taza), Khénifra-Ajdir')}</dd>
          </dl>
          <Link className="button" to="/partenariats?comite=DentAid">{t('Soutenir une caravane')} <Arrow /></Link>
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
  const filters = [{ name: 'Toutes', value: '' }, ...committees.map(({ name }) => ({ name, value: name }))]

  return (
    <section className="shell section">
      <PageIntro title={t('Nos actions')}>{t('Retrouvez en images les projets des quatre comités, des premières rencontres à la faculté aux missions dentaires sur le terrain.')}</PageIntro>
      <p className="public-archive-note">{t('Utilisez les filtres pour retrouver les initiatives d’un comité. Chaque fiche explique comment le projet s’inscrit dans la vie étudiante.')}</p>
      <div className="filters" role="group" aria-label={t('Filtrer les actions par comité')}>
        {filters.map(({ name, value }) => (
          <button key={name} type="button" aria-pressed={selected === value} onClick={() => {
            if (selected !== value) setParams(value ? { comite: value } : {})
          }}>{t(name)}</button>
        ))}
      </div>
      {committee && <p className="action-context">{t(committee.summary)}</p>}
      <p className="action-count" role="status">
        {t('Actions affichées : {count}', { count: number(displayed.length) })}
      </p>
      <div className="action-grid">
        {displayed.map((action) => (
          <article className="card" key={action.id}>
            <Photo image={action} />
            <div className="card-body">
              <p className="meta">{[action.committee, action.location].filter(Boolean).map((value) => t(value)).join(' · ')}</p>
              <h2>{t(action.title)}</h2>
              <p className="card-description">{t(action.description)}</p>
              {action === featuredAction && (
                <Link className="text-link" to={actionLink({ ...(selected && { comite: selected }), action: action.id })}>
                  {t('Ouvrir le récit')} <Arrow />
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
