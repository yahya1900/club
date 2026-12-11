# Portail BDE FMDR

Portail étudiant responsive en React et Vite, avec une API Node.js/Express pour les formulaires et des animations d’entrée GSAP qui respectent la préférence de mouvement réduit.

## Développement local

Avec Node.js 22.12 ou une version plus récente, installer les dépendances et lancer Vite.

```sh
npm ci
npm run dev
```

Ouvrir [le portail local](http://127.0.0.1:5173). Dans un deuxième terminal, lancer l’API.

```sh
npm run dev:api
```

Vite transmet les requêtes `/api` à Node sur le port `3001`. Les pages publiques sont disponibles dès le lancement de Vite. Les formulaires nécessitent la configuration Supabase ci-dessous.

## Base de données Supabase

1. Exécuter les [migrations Supabase](supabase/migrations) dans l’ordre des fichiers. Appliquer [la migration d’accès](supabase/migrations/20261210030000_portal_access.sql) avant de déployer la version qui utilise la nouvelle recherche de membres.
2. Copier [.env.example](.env.example) vers `.env`. Renseigner `SUPABASE_URL` et `SUPABASE_SECRET_KEY` avec l’URL du projet et une [clé secrète Supabase](https://supabase.com/docs/guides/getting-started/api-keys). La clé est lue par Node côté serveur.
3. Relancer l’API. Les messages de contact sont enregistrés dans `contact_messages` et les propositions dans `partnership_proposals`. Les deux tables sont consultables dans le Table Editor du projet Supabase.

## Gestion des membres

L’espace `/admin` permet aux administrateurs d’ajouter un membre avec une photo et une description facultatives, de filtrer les dossiers et de valider une adhésion. La fiche d’un membre accepté permet aussi de publier ou de retirer son profil du site.

Le tableau de bord présente les compteurs et les derniers membres. **Ajouter un membre**, **À valider** et **Annuaire** disposent chacun d’une page accessible depuis la navigation. La recherche de l’annuaire porte sur le nom et l’adresse e-mail. Dans l’annuaire, **Modifier** ouvre la fiche, avec les champs facultatifs d’âge, de téléphone, d’année d’études et de rôle au BDE.

1. Dans le tableau de bord Supabase, ouvrez Authentication → Users et sélectionnez le compte Auth de l’administrateur. Le compte doit disposer d’un mot de passe.
2. Copiez son identifiant utilisateur dans `BDE_ADMIN_USER_IDS` côté serveur. Pour autoriser plusieurs comptes, séparez leurs identifiants par des virgules.
3. Relancez l’API et connectez-vous à `/admin` avec l’adresse e-mail et le mot de passe du compte Auth.

Une fois connecté, ouvrez **Comptes admin** pour ajouter un administrateur ou modifier l’adresse e-mail et le mot de passe de votre propre compte. Les changements exigent le mot de passe actuel. Supabase gère les confirmations d’adresse selon les paramètres du projet. Le serveur enregistre le rôle des comptes créés dans les métadonnées protégées de Supabase.

Le serveur vérifie la session et les droits administrateur à chaque requête de gestion. La liste des membres est enregistrée dans la table privée `bde_members`.

## Déploiement sur Vercel

Importez ce dépôt et sélectionnez le préréglage Vite. Le fichier `vercel.json` sert la partie publique et l’espace admin depuis `dist`, et achemine `/api` vers la fonction Express. Ajoutez `SUPABASE_URL`, `SUPABASE_SECRET_KEY` et `BDE_ADMIN_USER_IDS` dans les variables d’environnement du projet Vercel, puis déployez. Enregistrez la clé Supabase en tant que variable sensible, côté serveur.

## Version de production

```sh
npm run build
npm start
```

Node sert l’application compilée et l’API sur le même port. Par défaut, le serveur écoute sur `127.0.0.1:3001`. `HOST` et `PORT` permettent d’adapter l’adresse d’écoute à l’hébergement.

Les commandes `npm test` et `npm run build` vérifient l’API locale et la compilation. Voir [la revue de sécurité](docs/security.md) et [l’architecture du portail](docs/architecture.md) pour les contrôles de déploiement.

## Visuels

Les photos et les emblèmes de `public/images` proviennent des fiches de présentation du BDE FMDR.

## Équipe publique

Appliquez la [migration de publication](supabase/migrations/20261211000000_team_publication.sql) pour ajouter le choix de visibilité à Supabase. Les fiches existantes restent privées à l’application de cette migration.

Dans **Admin → Annuaire**, ouvrez la fiche d’un membre accepté et choisissez **Publier sur le site**. Le portail affiche son nom, son comité et, s’ils sont renseignés, son rôle, sa description et sa photo. Express relit la visibilité dans Supabase pour chaque requête de profil ou de photo. Les coordonnées et l’année d’études restent dans l’annuaire privé.
