import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG, loadCatalog } from "./catalog";
import { withUpcoming, type Trip } from "./trips";

/**
 * Source unique des voyages pour le site public et l'API de réservation.
 * Le catalogue Supabase (géré depuis l'espace admin), ou les voyages de trips.ts
 * tant que Supabase n'est pas branché. Lu sans cache.
 */
export async function loadTrips(): Promise<Trip[]> {
  return loadCatalog();
}

/** Date du jour au format AAAA-MM-JJ (Lomé est à l'heure UTC). */
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Voyages avec leurs prochaines dates. Mis en cache une heure pour garder les pages rapides. */
export async function getUpcomingTrips() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG); // rafraîchi dès qu'on modifie un voyage, une date ou un inscrit dans l'admin
  return withUpcoming(await loadTrips(), todayIso());
}

export async function getUpcomingTrip(slug: string) {
  return (await getUpcomingTrips()).find((t) => t.slug === slug);
}
