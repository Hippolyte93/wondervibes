# Activer le paiement en ligne (CinetPay)

Le site encaisse les réservations par **Mobile Money** (Mixx by Yas, Flooz, Orange, MTN, Wave…) et **carte bancaire**
via CinetPay. Le client choisit entre un **acompte** (50 % par défaut) pour bloquer sa place et le **paiement total**.
Il peut régler le solde plus tard sur la page `/reserver/solde`.

Tant que les clés CinetPay ne sont pas dans Vercel, le site reste en **mode démo** : la réservation est enregistrée
« en attente de paiement » et le client est invité à envoyer sa référence sur WhatsApp.

## 1. Mettre à jour la base Supabase

Après la mise à jour du site, relancez une fois le script [`supabase/schema.sql`](../supabase/schema.sql)
(SQL Editor > New query > coller > Run). Il ajoute la table des paiements, les réglages et le statut « Acompte payé ».
Il ne supprime aucune donnée.

## 2. Ouvrir le compte marchand CinetPay

1. Créez un compte sur [cinetpay.com](https://cinetpay.com) et complétez la vérification de l'entreprise (documents de
   la société, pièce d'identité du gérant). Comptez quelques jours ouvrés.
2. Demandez à votre conseiller d'activer **Mobile Money Togo** et la **carte bancaire**, et posez vos questions sur les
   frais (taux selon le volume, frais de retrait).
3. Dans le back-office, menu **Intégrations**, notez l'**API Key**, le **Site ID** et la **Secret Key**.

## 3. Ajouter les clés dans Vercel

**Settings > Environment Variables**, puis **Redeploy** :

| Nom | Valeur |
| --- | --- |
| `PAYMENT_PROVIDER` | `cinetpay` |
| `CINETPAY_API_KEY` | l'API Key |
| `CINETPAY_SITE_ID` | le Site ID |
| `CINETPAY_SECRET_KEY` | la Secret Key (sert à vérifier que les notifications viennent bien de CinetPay) |
| `NEXT_PUBLIC_SITE_URL` | l'adresse publique du site, ex. `https://wondervibes.vercel.app` |

Les adresses de retour et de notification sont envoyées automatiquement à chaque paiement :
`/api/payments/retour` et `/api/payments/webhook`. Rien à configurer côté CinetPay.

## 4. Tester

CinetPay n'a pas de bac à sable en ce moment : testez avec un vrai paiement de petit montant (créez une date de test à
100 FCFA dans l'admin, non publiée ou supprimée ensuite).

1. Réservez sur le site avec l'acompte, payez par Mobile Money.
2. Vérifiez la page de confirmation : « Votre place est réservée ! ».
3. Dans l'admin, la réservation passe à **Acompte payé**, et le paiement apparaît dans **Paiements**.
4. Payez le solde depuis le bouton **Payer le solde** : la réservation passe à **Payé**.

## Réglages dans l'admin (page Paiements)

- **Acompte** : pourcentage à payer pour bloquer la place. 100 % = paiement total obligatoire.
- **Frais Mobile Money / carte** : pourcentage ajouté au montant payé par le client, affiché avant le paiement.
  0 % = l'agence prend les frais à sa charge.

## Paiements reçus hors du site

Sur la page d'une date (Voyages et dates > Inscrits), « Paiement reçu / lien » permet :

- d'enregistrer un paiement reçu en espèces, par virement ou par Mobile Money direct ;
- de copier le lien de paiement du solde à envoyer au client sur WhatsApp.

## Sécurité

- Le client paie sur la page de CinetPay : aucun numéro de carte ne passe par le site.
- Une réservation n'est marquée payée qu'après vérification de la transaction auprès de CinetPay (le contenu de la
  notification seul ne suffit pas), et le montant reçu est contrôlé.
- Une même notification reçue plusieurs fois n'est comptée qu'une fois.

## Changer de prestataire

FedaPay reste disponible : `PAYMENT_PROVIDER=fedapay`, `FEDAPAY_SECRET_KEY`, `FEDAPAY_ENV=live`.
Dans le tableau de bord FedaPay, indiquez l'adresse `https://<votre-site>/api/payments/webhook` comme webhook.
