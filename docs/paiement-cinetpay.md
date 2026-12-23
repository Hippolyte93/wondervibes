# Activer le paiement en ligne (CinetPay)

Le site encaisse les réservations par **Mobile Money** (Mixx by Yas, Flooz, Orange, MTN, Wave…), et par **carte bancaire**
quand la plateforme CinetPay utilisée le permet. Le client choisit entre un **acompte** (50 % par défaut) pour bloquer sa place et le **paiement total**.
Il peut régler le solde plus tard sur la page `/reserver/solde`.

Tant que les clés CinetPay ne sont pas dans Vercel, le site reste en **mode démo** : la réservation est enregistrée
« en attente de paiement » et le client est invité à envoyer sa référence sur WhatsApp.

## 1. Mettre à jour la base Supabase

Après la mise à jour du site, relancez une fois le script [`supabase/schema.sql`](../supabase/schema.sql)
(SQL Editor > New query > coller > Run). Il ajoute la table des paiements, les réglages et le statut « Acompte payé ».
Il ne supprime aucune donnée.

## 2. Ouvrir le compte CinetPay (nouvelle plateforme)

Sur [cinetpay.com](https://cinetpay.com), **Se connecter** propose deux plateformes : choisissez la **Nouvelle plateforme**.

1. Commencez par **Sandbox** : c'est un compte de test, aucun argent réel ne circule.
2. Dans le tableau de bord, récupérez les identifiants API du **Togo** : l'**API key** (elle commence par `sk_test_`)
   et l'**API password**.
3. Plus tard, ouvrez le compte **Production** (vérification de l'entreprise : documents de la société, pièce d'identité
   du gérant). Vous y obtiendrez une API key qui commence par `sk_live_`.

À savoir sur la nouvelle plateforme :

- Elle encaisse le **Mobile Money** (au Togo : T-Money/Mixx by Yas et Moov/Flooz). La carte bancaire n'apparaît pas
  dans son API : le site ne propose donc que le Mobile Money avec elle. Demandez au support CinetPay si la carte peut
  être activée.
- Un paiement est plafonné à **2 500 000 FCFA**. Au-delà, le site propose l'acompte et le solde se paie en plusieurs fois.

## 3. Ajouter les clés dans Vercel

**Settings > Environment Variables**, puis **Redeploy** :

| Nom | Valeur |
| --- | --- |
| `PAYMENT_PROVIDER` | `cinetpay` |
| `CINETPAY_API_KEY` | l'API key (`sk_test_…` pour tester, `sk_live_…` pour les vrais paiements) |
| `CINETPAY_API_PASSWORD` | l'API password |
| `NEXT_PUBLIC_SITE_URL` | l'adresse publique du site, ex. `https://wondervibes.vercel.app` |

Le site choisit tout seul le sandbox ou la production d'après le début de la clé. Les adresses de retour et de
notification sont envoyées à chaque paiement (`/api/payments/retour` et `/api/payments/webhook`) : rien à configurer
côté CinetPay.

Pour passer en production : remplacez simplement les deux valeurs par celles du compte Production, puis **Redeploy**.

### Liste blanche d'adresses IP (obligatoire sur la nouvelle plateforme)

CinetPay refuse les appels des serveurs dont l'adresse IP n'est pas déclarée (erreur `2011 NOT_ALLOWED` dans les logs).
Vercel n'ayant pas d'adresse fixe en offre gratuite, les appels à CinetPay passent par un relais à IP fixe, **Fixie** :

1. Dans Vercel, **Integrations** (ou Marketplace), ajoutez **Fixie**, offre gratuite, et reliez-la au projet wondervibes.
   La variable `FIXIE_URL` est créée toute seule.
2. Dans le tableau de bord Fixie, notez les **deux adresses IP** du relais.
3. Dans panel.cinetpay.net, section **Liste blanche IP**, ajoutez ces deux adresses (libellé « Fixie »).
4. Dans Vercel, **Redeploy**.

Seuls les appels à CinetPay passent par le relais : le reste du site n'est pas concerné. Un paiement consomme 3 à 4
requêtes du relais (connexion, création, vérifications), l'offre gratuite de Fixie suffit pour démarrer.
Un autre relais peut être utilisé avec la variable `CINETPAY_PROXY_URL`.

## 4. Tester en sandbox

1. Réservez sur le site avec l'acompte et payez par Mobile Money.
2. Sur la page CinetPay, utilisez un numéro de test du sandbox. La documentation CinetPay en donne pour la Côte d'Ivoire,
   par exemple `+2250707070700` (succès) et `+2250707070703` (échec). Demandez au support les équivalents pour le Togo
   si ceux-ci ne sont pas acceptés.
3. Vérifiez la page de confirmation : « Votre place est réservée ! ».
4. Dans l'admin, la réservation passe à **Acompte payé**, et le paiement apparaît dans **Paiements**.
5. Payez le solde depuis le bouton **Payer le solde** : la réservation passe à **Payé**.

Pensez à supprimer ces réservations de test (statut « Annulé ») avant d'ouvrir le site au public.

## Ancienne plateforme CinetPay

Le site sait aussi parler à l'ancienne plateforme (Mobile Money et carte) : mettez `CINETPAY_SITE_ID` et
`CINETPAY_SECRET_KEY` (back-office > Intégrations) à la place de `CINETPAY_API_PASSWORD`. Elle n'a pas de sandbox :
le test se fait avec un vrai petit paiement.

## Réglages dans l'admin (page Paiements)

- **Acompte** : pourcentage à payer pour bloquer la place. 100 % = paiement total obligatoire.
- **Frais Mobile Money / carte** : pourcentage ajouté au montant payé par le client, affiché avant le paiement.
  0 % = l'agence prend les frais à sa charge.

## Paiements reçus hors du site

Sur la page d'une date (Voyages et dates > Inscrits), « Paiement reçu / lien » permet :

- d'enregistrer un paiement reçu en espèces, par virement ou par Mobile Money direct ;
- de copier le lien de paiement du solde à envoyer au client sur WhatsApp.

## Sécurité

- Le client paie sur la page de CinetPay : aucun numéro de Mobile Money ou de carte ne transite par le site.
- Une réservation n'est marquée payée qu'après vérification de la transaction auprès de CinetPay (le contenu de la
  notification seul ne suffit pas), et le montant reçu est contrôlé.
- Une même notification reçue plusieurs fois n'est comptée qu'une fois.

## Changer de prestataire

FedaPay reste disponible : `PAYMENT_PROVIDER=fedapay`, `FEDAPAY_SECRET_KEY`, `FEDAPAY_ENV=live`.
Dans le tableau de bord FedaPay, indiquez l'adresse `https://<votre-site>/api/payments/webhook` comme webhook.
