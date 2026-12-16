# WonderVibes Getaway

Site de l'agence de voyages WonderVibes Getaway (Lomé, Togo).

## Stack

- Next.js 16 (App Router) + Tailwind CSS 4
- GSAP ScrollTrigger pour l'accueil animé au défilement
- Three.js via react-three-fiber pour le globe 3D (version légère sans 3D sur mobile, en mouvement réduit ou sans WebGL)
- Supabase (prévu) pour les voyages et les réservations : voir `supabase/schema.sql`
- Un voyage peut avoir plusieurs dates de départ (sessions) : voir `docs/modele-donnees.md`
- Paiement : mode démo par défaut, intégration FedaPay (T-Money, Flooz, carte) prête pour le sandbox
- Hébergement : Vercel

## Démarrer

```bash
npm install
cp .env.example .env.local   # facultatif
npm run dev
```

Ouvrir http://localhost:3000.

## Pages

| Route | Contenu |
| --- | --- |
| `/` | Accueil : globe 3D, l'avion suit le parcours au défilement |
| `/voyages` | Prochains départs |
| `/voyages/[slug]` | Détail d'un voyage : programme, inclus, galerie, affiche, « Réserver ma place » |
| `/reserver` | Formulaire de réservation et choix du paiement |
| `/reserver/confirmation` | Référence de réservation |
| `/a-propos` | Présentation de l'agence |
| `/tiktok` | Mur TikTok (@wondervibesgetaway) |
| `/contact` | Coordonnées, bouton WhatsApp, message |

## Espace admin

`/admin` : connexion, tableau de bord (prochains départs, inscrits, places restantes), création et modification des
voyages et de leurs dates, liste des inscrits par date (export Excel), inscription manuelle, suivi des demandes de devis.
Les données viennent de Supabase (`src/lib/catalog.ts`) ; sans Supabase, le site affiche les voyages de `src/lib/trips.ts`.
Mise en route pas à pas : [docs/admin-supabase.md](docs/admin-supabase.md).

## Modifier les voyages

Les voyages sont dans `src/lib/trips.ts` (repris des affiches). Les images sont dans `public/posters` (affiche complète),
`public/covers` (photo principale) et `public/gallery` (photos du séjour avec les voyageurs). Ces chemins sont aussi
enregistrés dans la base Supabase : pour changer une photo, remplacez le fichier en gardant son nom.
Une fois Supabase branché, toute la fiche (textes, prix, dates, photo principale, affiche, galerie, photos d'ambiance et
leurs légendes) se modifie dans l'admin, sans toucher au code.

## Paiement

`POST /api/bookings` valide la réservation, recalcule le montant côté serveur, l'enregistre dans Supabase si configuré,
puis démarre le paiement :

- `PAYMENT_PROVIDER=demo` (défaut) : aucune transaction, le client finalise sur WhatsApp.
- `PAYMENT_PROVIDER=fedapay` + `FEDAPAY_SECRET_KEY` : création d'une transaction FedaPay et redirection vers la page de paiement.

Le webhook `/api/payments/webhook` est un squelette : vérifier la signature et mettre à jour la réservation avant la mise en production.

## Photos

- **Photos de l'agence** (décembre 2026) : listées dans `src/lib/photos.ts`, fichiers dans `public/photos/<voyage>`
  (ambiance), `public/gallery`, `public/covers` et `public/clients` (page À propos). Elles ont été agrandies et nettoyées
  des artefacts de compression WhatsApp avec Real-ESRGAN (modèle `realesr-general-x4v3`, force de débruitage 0,5).
- **Globe d'accueil** : une escale par pays (`src/components/home/countries.ts` : nom, lieux, texte, photos). Les voyages
  du catalogue s'y rangent d'après leur champ « pays » ; un pays sans voyage prévu propose le sur-mesure. Les terres et
  les contours des pays viennent de Natural Earth (domaine public), générés par `scripts/generate-world.mjs`.
  On change d'escale avec le billet « Décoller pour… » et le bouton retour, les flèches du clavier, un glissement du
  doigt sur mobile ou la barre des pays (grand écran) ; le défilement vertical fait simplement descendre la page.
  Si le visiteur regarde le globe sans y toucher, l'avion fait tout seul le premier vol (vers le Ghana), puis une bulle
  et un doigt animé l'invitent à toucher le billet. Le navigateur s'en souvient (clé `wv-globe-guide` du stockage
  local) : la démonstration n'a lieu qu'une fois, et l'invitation disparaît dès que le visiteur a piloté lui-même.
  L'icône de la main vient de Phosphor Icons (licence MIT).
- **Photos d'illustration** : celles de `public/destinations` viennent d'Unsplash (licence Unsplash : usage commercial
  libre, sans autorisation). Les auteurs sont crédités sur la fiche qui les utilise encore (Ada).

## Demandes de devis

Les pages `/sur-mesure` (petits groupes : famille, amis, couple, avec ou sans guide) et `/entreprises-ecoles`
envoient leur formulaire à `POST /api/demandes`. La demande est enregistrée dans la table `requests` de Supabase
si celui-ci est configuré ; sinon, le client est invité à l'envoyer sur WhatsApp avec un message déjà rédigé.
