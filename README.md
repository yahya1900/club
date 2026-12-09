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

1. Exécuter [la migration SQL](supabase/migrations/20261209000000_public_submissions.sql) dans l’éditeur SQL du projet Supabase.
2. Copier [.env.example](.env.example) vers `.env`. Renseigner `SUPABASE_URL` et `SUPABASE_SECRET_KEY` avec l’URL du projet et une [clé secrète Supabase](https://supabase.com/docs/guides/getting-started/api-keys). La clé est lue par Node côté serveur.
3. Relancer l’API. Les messages de contact sont enregistrés dans `contact_messages` et les propositions dans `partnership_proposals`. Les deux tables sont consultables dans le Table Editor du projet Supabase.

## Version de production

```sh
npm run build
npm start
```

Node sert l’application compilée et l’API sur le même port. Par défaut, le serveur écoute sur `127.0.0.1:3001`. `HOST` et `PORT` permettent d’adapter l’adresse d’écoute à l’hébergement.

## Visuels

Les JPEG de `public/images` sont des images d’illustration générées qui pourront être remplacées par les photos du BDE. L’emblème DentAid provient de l’export Stitch d’origine.
