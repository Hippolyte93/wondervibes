import { cacheLife } from "next/cache";
import { trips, withUpcoming, type Trip } from "./trips";

/**
 * Source unique des voyages pour le site public et l'API de réservation.
 * Aujourd'hui : les données statiques de trips.ts. Demain : le catalogue Supabase
 * (src/lib/catalog.ts, espace admin), qui renvoie des `Trip` de même forme.
 */
export async function loadTrips(): Promise<Trip[]> {
  return trips;
}

/** Date du jour au format AAAA-MM-JJ (Lomé est à l'heure UTC). */
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Voyages avec leurs prochaines dates. Mis en cache une heure pour garder les pages rapides. */
export async function getUpcomingTrips() {
  "use cache";
  cacheLife("hours");
  return withUpcoming(await loadTrips(), todayIso());
}

export async function getUpcomingTrip(slug: string) {
  return (await getUpcomingTrips()).find((t) => t.slug === slug);
}
