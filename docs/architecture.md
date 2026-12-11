# Architecture du portail BDE FMDR

Ce document décrit le dépôt après la migration `20261210030000_portal_access.sql`. [La revue de sécurité](security.md) indique les contrôles exécutés et les réglages qui restent à confirmer en hébergement.

## 1. Cas d’utilisation

```plantuml
@startuml
left to right direction
actor Visiteur
actor "Administrateur BDE" as Admin
actor "Opérateur Supabase autorisé" as Operateur
Admin --|> Visiteur
rectangle "Portail BDE FMDR" {
  usecase "Consulter le site, les comités\net les actions" as Public
  usecase "Envoyer un message\nou une proposition" as Deposer
  usecase "Ouvrir ou fermer une session" as Session
  usecase "Consulter le tableau de bord,\nl’annuaire, une fiche ou une photo" as Consulter
  usecase "Ajouter, modifier ou\nvalider un membre" as Gerer
  usecase "Créer un compte admin" as Creer
  usecase "Changer ses propres identifiants\navec le mot de passe actuel" as Modifier
}
rectangle "Table Editor Supabase" {
  usecase "Consulter les messages et\npropositions reçus" as LireFormulaires
}
Visiteur -- Public
Visiteur -- Deposer
Admin -- Session
Admin -- Consulter
Admin -- Gerer
Admin -- Creer
Admin -- Modifier
Operateur -- LireFormulaires
@enduml
```

Le site public expose `/`, `/a-propos`, `/nos-comites`, `/nos-actions` (dont le filtre `comite` et le récit `action=errachidia`), `/partenariats`, `/contact` et la page 404. L’équipe publique utilise les profils déclarés dans `src/content.js` et affiche une galerie fictive identifiée comme démonstration si la liste réelle est vide. L’espace admin expose `/admin`, `/admin/membres`, `/admin/membres/ajouter`, `/admin/membres/a-valider`, `/admin/membres/:id/modifier` et `/admin/comptes`. L’accès au Table Editor dépend des droits du projet Supabase. La permission admin du portail porte sur les membres et les comptes du portail.

Sources : [Routes publiques](../src/App.jsx), [pages publiques](../src/PortalPages.jsx), [formulaires](../src/SubmissionPage.jsx), [routes admin](../src/AdminPage.jsx), [serveur admin](../server/admin.js), [consultation des dépôts](../README.md#base-de-données-supabase).

## 2. Composants et frontières de confiance

```plantuml
@startuml
skinparam componentStyle rectangle
package "Navigateur · origine du portail" {
  [React / Vite\nApp, SubmissionPage, AdminPage] as React
}
package "Serveur · environnement privé" {
  [Vercel api/gateway.js\nou Node server/index.js] as Edge
  [Express server/app.js\nOrigine, JSON, validation] as API
  [createAdminRouter\nSession et autorisation BDE] as Admin
  [Clients supabase-js\nClé secrète Supabase côté serveur] as SDK
}
package "Supabase · services de confiance" {
  [Supabase Auth] as Auth
  [Data API / PostgREST] as PostgREST
  database "PostgreSQL\nContraintes, grants et RLS" as DB
}
React --> Edge : HTTPS, JSON,\ncookie JWT HttpOnly
Edge --> API : /api
API --> Admin : /api/admin
API --> SDK : insertions publiques validées
Admin --> SDK : vérification de session,\nAuth et opérations autorisées
SDK --> Auth : mots de passe, JWT utilisateur,\ncréation de comptes avec la clé serveur
SDK --> PostgREST : clé serveur · service_role
PostgREST --> DB : vérifie les grants et applique RLS\nselon le rôle PostgreSQL
Auth --> DB : gère auth.users et auth.sessions
note right of Admin
  Auth authentifie l’utilisateur.
  Express vérifie app_metadata.bde_portal_admin
  ou BDE_ADMIN_USER_IDS avant les appels privilégiés.
end note
@enduml
```

Le navigateur envoie les coordonnées, le texte libre et le comité des formulaires publics. Sur l’espace admin, il envoie aussi les mots de passe à Express lors des opérations Auth, et les coordonnées, le profil et la photo facultative lors de la gestion des membres. Il reçoit les données de membres selon l’opération. Le JWT est transporté par le cookie `bde_admin`, limité à `/api/admin`, `HttpOnly`, `SameSite=Strict` et `Secure` en hébergement. Les jetons de renouvellement restent côté serveur pendant les appels Auth et le portail ne les conserve pas. Les clés de service et la liste de démarrage admin sont chargées côté serveur. Les requêtes Data API du service passent outre RLS avec `service_role` et restent limitées par les grants.

Sources : [Entrée navigateur](../src/main.jsx), [client Vite](../vite.config.js), [configuration](../.env.example), [adaptateur Vercel](../api/gateway.js), [routage Vercel](../vercel.json), [Express](../server/app.js), [routeur admin](../server/admin.js), [en-têtes](../server/security.js), [migrations](../supabase/migrations).

## 3. Séquences

### Dépôt public

```plantuml
@startuml
actor Visiteur
participant "SubmissionPage\nReact" as React
participant "Express\nPOST /api/contact" as API
participant "Data API" as Data
database "contact_messages" as DB
Visiteur -> React : Renseigne le formulaire
React -> React : validateSubmission
alt Champs invalides dans le navigateur
  React --> Visiteur : Erreurs par champ
else Champs valides
  React -> API : JSON et Idempotency-Key si disponible
  API -> API : Vérifie origine, format, taille et champs
  alt Requête refusée
    API --> React : 403, 400, 413, 415 ou 422
    React --> Visiteur : Erreur en français
  else Requête admise
    API -> Data : INSERT · service_role
    Data -> DB : Écrit sous contraintes SQL
    alt Écriture valide ou reprise du même dépôt
      DB --> Data : Ligne créée ou même clé primaire
      Data --> API : Résultat
      API --> React : 201
      React --> Visiteur : Confirmation
    else Service de stockage indisponible
      Data --> API : Erreur
      API --> React : 503
      React --> Visiteur : Réessayer plus tard
    end
  end
end
@enduml
```

`POST /api/partnerships` suit la même séquence vers `partnership_proposals`. Il reçoit l’organisation, le nom du contact, l’e-mail, le comité et le projet. Le contact reçoit le nom, l’e-mail, l’objet et le message. La clé de reprise est créée pour le formulaire en cours et n’est pas envoyée à Supabase. Express calcule l’identifiant à partir de la table, de cette clé et des champs validés. Les appels compatibles sans clé utilisent le UUID par défaut de PostgreSQL.

Sources : [SubmissionPage](../src/SubmissionPage.jsx), [validation partagée](../shared/form-rules.js), [handlers Express](../server/app.js), [tables de dépôt](../supabase/migrations/20261209000000_public_submissions.sql).

### Lecture protégée de l’annuaire

```plantuml
@startuml
actor Utilisateur
participant "AdminMembers\nReact" as React
participant "createAdminRouter\nExpress" as API
participant "Supabase Auth" as Auth
participant "Data API" as Data
database "bde_members" as DB
Utilisateur -> React : Ouvre l’annuaire
React -> API : GET /api/admin/members + cookie
alt Cookie absent ou invalide
  API --> React : 401
  React --> Utilisateur : Écran de connexion
else Cookie présent
  API -> Auth : getUser(JWT)
  Auth --> API : Identité et app_metadata, ou refus
  API -> API : Vérifie l’échéance maximale et le rôle BDE
  alt Jeton expiré ou rôle non autorisé
    API --> React : 401 et effacement du cookie
    React --> Utilisateur : Écran de connexion
  else Autorisation accordée
    API -> Data : SELECT paginé · service_role
    Data -> DB : Lit les colonnes demandées
    DB --> Data : Lignes et compte
    Data --> API : Résultat
    API --> React : 200 JSON · no-store
    React --> Utilisateur : Affiche les lignes comme du texte
  end
end
@enduml
```

Quand un terme est saisi, React utilise `POST /api/admin/members/search` et Express appelle `search_bde_members` par POST avec le terme dans le corps. Une indisponibilité Auth ou Data API renvoie une erreur de service. À l’échéance connue localement, React ferme l’espace admin. Au retour sur la fenêtre, il vérifie aussi la session auprès d’Express.

Sources : [liste des membres](../src/AdminMembers.jsx), [client HTTP admin](../src/admin-data.js), [gestion de session React](../src/AdminPage.jsx), [routeur admin](../server/admin.js), [recherche SQL](../supabase/migrations/20261210030000_portal_access.sql).

## 4. Modèle de domaine stocké

```plantuml
@startuml
hide methods
class "public.contact_messages" as Contact {
  id : uuid [PK]
  created_at : timestamptz
  name, email, subject, message : text
}
class "public.partnership_proposals" as Proposition {
  id : uuid [PK]
  created_at : timestamptz
  organization, name, email : text
  committee, proposal : text
}
class "public.bde_members" as Membre {
  id : uuid [PK]
  created_at, updated_at : timestamptz
  name, email [unique], committee, status : text
  accepted_at : timestamptz?
  description, phone, study_year, bde_role : text?
  age : smallint?
  photo_type : text?
  photo_data : bytea?
}
class "auth.users" as AuthUser {
  id : uuid [PK]
  email : text
  raw_app_meta_data : jsonb
}
class "auth.sessions" as AuthSession {
  id : uuid [PK]
  user_id : uuid [FK]
}
AuthUser "1" -- "0..*" AuthSession : sessions Auth
note right of Membre
  Le trigger horodate les modifications
  et maintient accepted_at selon status.
end note
@enduml
```

PostgreSQL impose les identifiants et horodatages initiaux, la présence et les limites de longueur des champs obligatoires, les listes des comités et statuts, la cohérence de `accepted_at`, l’unicité et la casse normalisée de l’e-mail membre, ainsi que les bornes de profil et de photo. L’application contrôle le type, les espaces, les chaînes Unicode stockables, la syntaxe des e-mails, la signature et la taille des photos, et la concurrence des mises à jour via `updated_at`. Les comités sont des valeurs de liste dans ce modèle. Les trois tables `public` sont indépendantes, y compris lorsqu’un contact et un membre partagent une adresse e-mail. Supabase Auth gère la relation entre ses utilisateurs et leurs sessions ; les UUID autorisés par configuration et le booléen des métadonnées servent à Express.

Sources : [dépôts](../supabase/migrations/20261209000000_public_submissions.sql), [membres](../supabase/migrations/20261210000000_admin_members.sql), [photos](../supabase/migrations/20261210010000_member_profiles.sql), [coordonnées et trigger](../supabase/migrations/20261210020000_member_details.sql), [règles d’application](../shared/form-rules.js), [Supabase Auth et sessions](https://supabase.com/docs/guides/auth/sessions).
