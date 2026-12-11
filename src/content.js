export const studentLifePhoto = {
  id: 'vie-etudiante',
  alt: 'Des étudiants de la faculté réunis lors d’une sortie en plein air',
}

// Each profile has an id, name, role, and optional photo path from public/.
export const teamMembers = []

// Public gallery fixtures. Real profiles replace these automatically once supplied above.
const demoTeamMembers = [1, 2, 3, 4, 5].map((id) => ({
  id: `demo-${id}`,
  name: `Test ${String(id).padStart(2, '0')}`,
  role: 'Profil fictif',
  photo: `/images/equipe-test-${id}.webp`,
}))

export const teamGallery = {
  members: teamMembers.length ? teamMembers : demoTeamMembers,
  isDemo: teamMembers.length === 0,
}

export const actions = [
  {
    id: 'errachidia',
    committee: 'DentAid',
    location: 'Errachidia',
    title: 'Caravane dentaire à Errachidia',
    description: 'À Errachidia, les soins dentaires s’appuient sur un travail collectif. Les bénévoles accueillent les patients, préparent le matériel et accompagnent le déroulement de la journée.',
    alt: 'Participants à la caravane DentAid réunis devant le bâtiment à Errachidia',
  },
  {
    id: 'sensibilisation',
    committee: 'DentAid',
    title: 'Sensibilisation à la santé bucco-dentaire',
    description: 'Le dessin et les jeux donnent aux enfants un point de départ pour parler de santé bucco-dentaire. Les bénévoles s’appuient sur ces activités pour rendre le sujet accessible.',
    alt: 'Enfants autour d’une table de dessin pendant un atelier de sensibilisation',
  },
  {
    id: 'integration',
    committee: 'Dentamine',
    location: 'Rabat',
    title: 'Semaine d’intégration',
    description: 'Pendant leurs premiers jours à la faculté, les étudiants font connaissance autour de jeux de société et d’une chasse au trésor. Les activités en groupe facilitent les premières rencontres.',
    alt: 'Photo de groupe prise pendant la semaine d’intégration de Dentamine',
  },
  {
    id: 'oudayas',
    committee: 'Dentamine',
    location: 'Plage des Oudayas, Rabat',
    title: 'Sortie à la plage des Oudayas',
    description: 'Dentamine propose une sortie à la plage des Oudayas. Cette excursion donne aux étudiants l’occasion de se retrouver en plein air et de partager un moment hors du campus.',
    alt: 'La plage des Oudayas à Rabat lors de la sortie de Dentamine',
  },
  {
    id: 'forum',
    committee: 'Dentelligence',
    title: 'Forum scientifique et compétition de débat',
    description: 'Le forum associe un jeu culturel, « Le Maillon faible », à une compétition de débat. Les étudiants y mettent leurs connaissances à l’épreuve et s’exercent à argumenter à l’oral.',
    alt: 'Étudiants à une table pendant la compétition de débat de Dentelligence',
  },
  {
    id: 'cultures',
    committee: 'DentaBridge',
    title: 'Rencontres cultures et traditions',
    description: 'Les étudiants présentent des tenues et des traditions qui leur tiennent à cœur. La rencontre permet d’en apprendre davantage sur les cultures représentées à la faculté.',
    alt: 'Participants en tenues traditionnelles autour d’une table lors des rencontres de DentaBridge',
  },
]

export const featuredAction = actions[0]

export const errachidiaStory = {
  title: 'Avec DentAid, en caravane à Errachidia',
  description: 'À Errachidia, DentAid réunit des étudiants autour des soins dentaires et du bénévolat. De l’accueil des patients à la préparation du matériel, chacun contribue au déroulement de la caravane.',
  caption: 'L’équipe de la caravane médico-humanitaire DentAid à Errachidia.',
  sections: [
    {
      title: 'Accueillir les patients',
      text: 'L’accueil est le premier contact entre les patients et l’équipe de la caravane. Les bénévoles reçoivent les personnes venues consulter et les accompagnent vers les postes de soins.',
    },
    {
      title: 'Préparer le matériel',
      text: 'Une partie du travail se fait en coulisses. La préparation du matériel permet à l’équipe de soins de disposer de ce dont elle a besoin pour recevoir les patients.',
    },
    {
      title: 'Accompagner le déroulement de la journée',
      text: 'Au fil des consultations, les bénévoles appuient les équipes qui assurent les soins. Cette répartition des tâches donne aux étudiants plusieurs façons de participer à une action de solidarité auprès des habitants.',
    },
  ],
}
