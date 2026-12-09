export const actions = [
  {
    id: 'errachidia',
    committee: 'DentAid',
    location: 'Errachidia',
    title: 'Caravane dentaire à Errachidia',
    description: 'Lire le récit complet de l’action et le rôle des bénévoles.',
    alt: 'Bénévoles de DentAid en caravane dentaire à Errachidia',
  },
  {
    id: 'sensibilisation',
    committee: 'DentAid',
    title: 'Sensibilisation à la santé bucco-dentaire',
    description: 'Ateliers par le dessin et animations éducatives auprès des enfants.',
    alt: 'Sensibilisation des enfants à la santé bucco-dentaire',
  },
  {
    id: 'integration',
    committee: 'Dentamine',
    location: 'Rabat',
    title: 'Semaine d’intégration',
    description: 'Jeux de société, chasse au trésor, atelier de bijoux et soirée traditionnelle.',
    alt: 'Semaine d’intégration à la faculté de Rabat',
  },
  {
    id: 'oudayas',
    committee: 'Dentamine',
    location: 'Plage des Oudayas, Rabat',
    title: 'Sortie à la plage des Oudayas',
    description: 'Moment de cohésion et d’activités sportives en bord de mer.',
    alt: 'Sortie étudiante à la plage des Oudayas à Rabat',
  },
  {
    id: 'forum',
    committee: 'Dentelligence',
    title: 'Forum scientifique et compétition de débat',
    description: 'Échanges académiques, jeu culturel « Le Maillon faible » et joutes oratoires.',
    alt: 'Forum scientifique et compétition de débat Dentelligence',
  },
  {
    id: 'cultures',
    committee: 'DentaBridge',
    title: 'Rencontres cultures et traditions',
    description: 'Partage interculturel entre étudiants autour des traditions de chacun.',
    alt: 'Rencontres étudiantes autour des cultures et des traditions',
  },
]

export const featuredAction = actions[0]

export const errachidiaStory = {
  title: 'Avec DentAid, en caravane à Errachidia',
  description: 'Récit d’une journée d’engagement étudiant au service de la santé bucco-dentaire.',
  caption: 'Accueil des patients et coordination de la journée par les bénévoles de DentAid à Errachidia.',
  sections: [
    {
      title: 'Accueillir les patients',
      text: 'Dès l’ouverture du site, les étudiants bénévoles assurent l’accueil des habitants venus consulter. Ils orientent chaque personne vers les postes de soins, recueillent les informations nécessaires et veillent à ce que l’attente se déroule dans le calme et l’écoute.',
    },
    {
      title: 'Préparer le matériel',
      text: 'En amont et entre chaque passage, les équipes logistiques organisent les plateaux techniques, vérifient la disponibilité des consommables et préparent les espaces de stérilisation afin que les soins s’enchaînent sans interruption.',
    },
    {
      title: 'Accompagner le déroulement de la journée',
      text: 'Tout au long de la journée, les bénévoles assurent la liaison entre les différents postes, accompagnent les enfants et leurs familles avec des conseils d’hygiène adaptés, et veillent au bon rangement du matériel en fin de mission.',
    },
  ],
}
