# Modèle de données : voyages et dates de départ

Un **voyage** (`Trip`) décrit une destination : titre, pays, programme, ce qui est compris, photos et prix de base.
Un même voyage peut partir **plusieurs fois dans l'année** : chaque départ est une **session** (`TripSession`).
Les clients voient les prochaines dates et choisissent la leur au moment de réserver.

Les types sont dans `src/lib/trips.ts`.

## TripSession

| Champ       | Type                               | Rôle                                                                                   |
| ----------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
| `id`        | `string`                           | Identifiant stable, repris dans `bookings.session_id`. En statique : `<slug>-<AAAA-MM-JJ>`. |
| `startDate` | `string` (AAAA-MM-JJ)              | Jour du départ de Lomé.                                                                |
| `endDate`   | `string` (AAAA-MM-JJ)              | Jour du retour. Le nombre de nuits est calculé (`sessionNights`).                      |
| `price`     | `number?` (FCFA / personne)        | Prix propre à cette date. Absent : prix de base du voyage (`trip.price`).               |
| `seats`     | `number?`                          | Nombre total de places. Absent : sans limite.                                          |
| `seatsLeft` | `number?`                          | Places restantes, calculées par le catalogue (seats - voyageurs des réservations `pending_payment` et `paid`). |
| `status`    | `"open" \| "full" \| "cancelled"?` | Absent : `open`. `full` affiche « Complet », `cancelled` masque la date.               |

Aucun libellé de date n'est stocké : `sessionLabel` produit « Du 8 au 10 janvier 2027 »,
`sessionShortLabel` produit « 8 – 10 janv. ».

## Règles

- **Dates à venir** : `withUpcoming(trips, todayIso)` ajoute à chaque voyage `upcoming`, la liste de ses sessions
  dont `startDate >= aujourd'hui` et qui ne sont pas annulées, triées. Les voyages sont triés par prochain départ ;
  ceux sans date passent à la fin et affichent « Nouvelles dates bientôt ».
- **Réservable** : `isBookable(session)` est vrai si le statut est `open` et qu'il reste des places (`seatsLeft`
  absent ou > 0).
- **Prix** : `sessionPrice(trip, session)` = `session.price ?? trip.price`. Le montant est toujours recalculé côté
  serveur dans `POST /api/bookings`.

## Où les données sont lues

`src/lib/upcoming.ts` est la source unique du site public et de l'API :

- `loadTrips()` renvoie les voyages. Aujourd'hui : les données statiques de `trips.ts`. Pour brancher Supabase,
  il suffit qu'elle renvoie des `Trip[]` de même forme (catalogue de l'espace admin).
- `getUpcomingTrips()` / `getUpcomingTrip(slug)` : voyages avec leurs prochaines dates, mis en cache une heure
  (`"use cache"` + `cacheLife("hours")`) pour que les pages restent statiques.
- L'API de réservation appelle `loadTrips()` sans cache, pour vérifier les places au plus juste.

## Réservation

`POST /api/bookings` attend `tripSlug` **et** `sessionId`. Elle refuse (422) une date absente, passée, annulée,
complète, ou un nombre de voyageurs supérieur à `seatsLeft`. Avec Supabase, la ligne `bookings` reçoit en plus :

| Colonne      | Type   |
| ------------ | ------ |
| `session_id` | `text` |
| `start_date` | `date` |

Les identifiants de session sont du **texte** (et non des uuid) pour accepter aussi les ids statiques de `trips.ts`.

Liens du site : `/reserver?voyage=<slug>&date=<sessionId>` présélectionne une date ; la confirmation reçoit
`?ref&voyage&date&n`.
