# E-mails envoyés par le site

Le site envoie :

- **au client**, après un paiement en ligne confirmé : sa référence, le voyage, ce qu'il a payé, le reste à payer,
  la date limite et le lien pour régler le solde ;
- **à l'agence**, après ce même paiement : le nom et les coordonnées du client, avec le montant reçu ;
- **à l'agence**, à chaque demande de devis (pages « Sur mesure » et « Entreprises et écoles ») enregistrée dans l'admin.

Deux adresses différentes sont utilisées :

- l'**adresse d'envoi**, dont le site a besoin du mot de passe d'application. Les clients la voient et leurs réponses y arrivent ;
- l'**adresse de réception de l'agence**, qui reçoit seulement. Aucun mot de passe n'est demandé et les clients ne la voient pas.

Tant que l'adresse d'envoi n'est pas réglée dans Vercel, aucun e-mail ne part ; les paiements et les demandes fonctionnent normalement.

## 1. Créer un mot de passe d'application (adresse d'envoi)

Apple et Google refusent le mot de passe habituel du compte : il en faut un réservé au site.

**Adresse iCloud** (`@icloud.com`, `@me.com` ou `@mac.com`) :

1. Connectez-vous sur [account.apple.com](https://account.apple.com) avec le compte de l'adresse qui enverra les e-mails.
   L'identification à deux facteurs doit être activée.
2. **Connexion et sécurité > Mots de passe pour applications > Générer un mot de passe pour application**.
3. Nommez-le « Site WonderVibes » et copiez le code affiché, tirets compris.

iCloud Mail est prévu pour un usage personnel et limité à 1 000 messages par jour : c'est suffisant pour les tests.

**Adresse Gmail** : activez la **validation en deux étapes**, puis créez le code sur
[myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).

Si le mot de passe principal du compte change, ce code est annulé : il faut en créer un nouveau et le remplacer dans Vercel.

## 2. Ajouter les réglages dans Vercel

**Settings > Environment Variables**, puis **Redeploy** :

| Nom | Valeur |
| --- | --- |
| `EMAIL_SENDER` | l'adresse complète qui envoie, ex. `nom@icloud.com` |
| `EMAIL_SENDER_PASSWORD` | son mot de passe d'application, jamais le mot de passe principal |
| `EMAIL_AGENCY` | l'adresse qui reçoit les avis de l'agence |

Facultatif : `NEXT_PUBLIC_CONTACT_EMAIL` remplace l'adresse affichée publiquement sur le site (page Contact, pied de page).
N'y mettez pas une adresse personnelle.

## 3. Tester

Faites un paiement en sandbox avec une adresse e-mail que vous pouvez ouvrir. Regardez aussi dans les **indésirables**.
Si rien n'arrive, ouvrez **Logs** dans Vercel et cherchez « E-mail » :

- « EMAIL_SENDER ou EMAIL_SENDER_PASSWORD manque » : ajoutez les variables, puis **Redeploy** ;
- « E-mail non envoyé … EAUTH » : l'adresse d'envoi ou son mot de passe d'application est refusé ;
- « E-mail envoyé » : le message est bien parti, cherchez dans les indésirables.

## Changer d'adresse

Remplacez les valeurs dans Vercel, puis **Redeploy**. L'envoi depuis Gmail et iCloud est déjà prévu. Pour un autre fournisseur,
ajoutez `EMAIL_SMTP_HOST` et `EMAIL_SMTP_PORT`.
