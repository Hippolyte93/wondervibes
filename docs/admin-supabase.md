# Mettre en route l'espace admin (Supabase + Vercel)

L'espace admin se trouve à l'adresse **/admin** du site (par exemple `https://votre-site.vercel.app/admin`).
Il permet de créer et modifier les voyages, d'ajouter plusieurs dates de départ par voyage, de voir les inscrits
et les places restantes de chaque date, d'inscrire quelqu'un à la main et de suivre les demandes de devis.

Pour fonctionner, il a besoin d'une base de données : **Supabase** (gratuit pour démarrer).
Comptez 15 minutes. Tout se fait dans le navigateur, sans rien installer.

## 1. Créer le compte et le projet Supabase

1. Allez sur [supabase.com](https://supabase.com) et cliquez sur **Start your project**. Créez un compte (avec GitHub ou un e-mail).
2. Cliquez sur **New project**.
   - Nom : `wondervibes`
   - Mot de passe de la base : cliquez sur **Generate a password** et gardez-le dans un endroit sûr.
   - Région : choisissez **West EU (Paris)** ou **Central EU (Frankfurt)**, les plus proches de Lomé.
3. Cliquez sur **Create new project** et attendez une à deux minutes.

## 2. Créer les tables

1. Dans le menu de gauche, ouvrez **SQL Editor**, puis **New query**.
2. Copiez tout le contenu du fichier [`supabase/schema.sql`](../supabase/schema.sql) du dépôt et collez-le.
3. Cliquez sur **Run**. Le message « Success » doit s'afficher.

Ce script peut être relancé sans risque après une mise à jour du site : il ne supprime aucune donnée.

## 3. Créer votre compte admin

1. Dans le menu de gauche, ouvrez **Authentication**, puis **Users**.
2. Cliquez sur **Add user** puis **Create new user**.
3. Saisissez votre e-mail et un mot de passe solide. Cochez **Auto Confirm User**. Validez.

Faites de même pour chaque personne de l'équipe qui doit accéder à l'admin.

> Par sécurité, il est conseillé de couper les inscriptions publiques : **Authentication > Sign In / Providers**,
> désactivez **Allow new users to sign up**. Seules les personnes que vous ajoutez pourront exister.

## 4. Récupérer les deux clés

Dans **Project Settings** (roue dentée en bas à gauche) :

- **L'adresse du projet** : bouton **Connect** en haut de la page, ou **Project Settings > Data API**.
  Elle ressemble à `https://abcdefgh.supabase.co`.
- **La clé secrète** : **Project Settings > API Keys**. Copiez la **Secret key** (elle commence par `sb_secret_`).
  Si vous ne voyez que l'onglet « Legacy », prenez la clé **service_role**.

⚠️ La clé secrète donne tous les droits sur la base : ne la partagez jamais et ne la publiez nulle part.
Elle ne va que dans Vercel.

## 5. Ajouter les clés dans Vercel

1. Ouvrez votre projet sur [vercel.com](https://vercel.com), puis **Settings > Environment Variables**.
2. Ajoutez ces trois variables (cochez Production, Preview et Development) :

| Nom | Valeur |
| --- | --- |
| `SUPABASE_URL` | l'adresse du projet (étape 4) |
| `SUPABASE_SERVICE_ROLE_KEY` | la clé secrète (étape 4) |
| `ADMIN_EMAILS` | les e-mails autorisés dans l'admin, séparés par des virgules, ex. `wondervibesgetaway@gmail.com,ami@exemple.com` |

3. Allez dans **Deployments**, ouvrez le menu « ⋯ » du dernier déploiement et cliquez sur **Redeploy**.

## 6. Premier passage dans l'admin

1. Ouvrez `/admin`, connectez-vous avec l'e-mail et le mot de passe de l'étape 3.
2. Le tableau de bord propose **Importer les voyages du site** : cliquez une fois. Les 6 voyages actuels et leurs dates
   sont copiés dans la base (les deux dates d'exemple ajoutées pour la démo ne sont pas importées).
3. Ouvrez **Voyages et dates** pour ajouter des dates, des places et des photos.

À partir de là, le site public affiche les voyages de la base : ce que vous modifiez dans l'admin apparaît sur le site
en quelques secondes. Tant que Supabase n'est pas branché, le site continue d'afficher les voyages écrits dans le code.

## Bon à savoir

- **Places** : laissez le champ vide pour une date sans limite. Les places restantes = places − voyageurs « payés »
  ou « en attente de paiement ». Les réservations annulées libèrent leurs places.
- **Prix** : chaque date peut avoir son propre prix ; vide, c'est le prix du voyage.
- **Supprimer une date** : si des voyageurs y sont inscrits, elle est marquée « Annulée » (et disparaît du site) au lieu
  d'être effacée, pour garder la liste des inscrits.
- **Inscrire quelqu'un à la main** : pour une réservation faite sur WhatsApp ou à l'agence. Elle compte dans les places.
- **Liste Excel** : sur la page d'une date, « Télécharger la liste » donne un fichier qui s'ouvre dans Excel ou Google Sheets.
- **Photos** : elles sont envoyées dans le dossier `voyages` de Supabase Storage (créé par le script de l'étape 2).
- **Photos d'un voyage** : la fiche d'un voyage se règle entièrement dans l'admin. *Photo principale* (bandeau et
  cartes), *Affiche*, *Galerie* (section « Le séjour en images ») et *Photos d'ambiance* (section « L'ambiance de la
  destination », avec une légende par photo). Les flèches ← → changent l'ordre ; la première photo d'ambiance sert aussi
  de vignette dans le formulaire « Sur mesure ».
- **Photos d'ambiance sur une base créée avant décembre 2026** : l'admin affiche un encadré jaune avec une ligne SQL à
  lancer une seule fois dans **SQL Editor** (`alter table public.trips add column if not exists ambiance jsonb;`).
  Relancer tout `supabase/schema.sql` fait la même chose.
