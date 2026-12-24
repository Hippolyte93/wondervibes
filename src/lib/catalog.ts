import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { agencyAmbiance, agencyGallery, cleanAmbiance, type Photo } from "@/lib/photos";
import { cleanTripPayment } from "@/lib/payments/pricing";
import { trips as staticTrips, type Trip, type TripSession } from "@/lib/trips";

/** Tag de cache du catalogue : l'admin l'invalide à chaque modification. */
export const CATALOG_TAG = "catalog";

export type TripRow = {
  slug: string;
  title: string;
  country: string;
  price_fcfa: number;
  pitch: string;
  included: string[];
  programme: string[];
  note: string | null;
  poster_url: string | null;
  cover_url: string | null;
  gallery: string[];
  /** Photos d'ambiance ; absent tant que la colonne n'existe pas, null si jamais renseigné (photos du code). */
  ambiance?: Photo[] | null;
  /** Réglages de paiement propres au voyage ; null = réglages par défaut. Absent tant que la colonne n'existe pas. */
  payment?: unknown;
  lat: number | null;
  lon: number | null;
  published: boolean;
};

export type SessionRow = {
  id: string;
  trip_slug: string;
  start_date: string;
  end_date: string;
  price_fcfa: number | null;
  seats_total: number | null;
  status: "open" | "full" | "cancelled";
};

export type FillRow = { session_id: string; paid: number; pending: number };

const FALLBACK_IMAGE = "/covers/safari-valley.jpg";

export function sessionFromRow(s: SessionRow, fill?: FillRow): TripSession {
  const taken = fill ? fill.paid + fill.pending : 0;
  return {
    id: s.id,
    startDate: s.start_date,
    endDate: s.end_date,
    price: s.price_fcfa ?? undefined,
    seats: s.seats_total ?? undefined,
    seatsLeft: s.seats_total == null ? undefined : Math.max(0, s.seats_total - taken),
    status: s.status,
  };
}

/** Photos d'ambiance prévues dans le code pour un voyage (src/lib/photos.ts), utilisées tant que l'admin n'en a pas enregistré. */
export function codeAmbiance(slug: string): Photo[] {
  return staticTrips.find((s) => s.slug === slug)?.ambiance ?? agencyAmbiance[slug] ?? [];
}

/** Galerie prévue dans le code pour un voyage, utilisée quand la base n'en a pas. */
export function codeGallery(slug: string): string[] {
  return staticTrips.find((s) => s.slug === slug)?.gallery ?? agencyGallery[slug] ?? [];
}

/** Transforme une ligne Supabase en voyage du site. */
export function tripFromRow(t: TripRow, sessions: TripSession[]): Trip {
  const known = staticTrips.find((s) => s.slug === t.slug);
  const cover = t.cover_url || known?.cover || t.poster_url || FALLBACK_IMAGE;
  return {
    slug: t.slug,
    title: t.title,
    country: t.country,
    price: t.price_fcfa,
    pitch: t.pitch,
    included: t.included,
    programme: t.programme,
    note: t.note ?? undefined,
    poster: t.poster_url || known?.poster || cover,
    cover,
    gallery: t.gallery.length ? t.gallery : codeGallery(t.slug),
    coords: t.lat != null && t.lon != null ? { lat: t.lat, lon: t.lon } : (known?.coords ?? { lat: 6.13, lon: 1.22 }),
    ambiance: cleanAmbiance(t.ambiance) ?? codeAmbiance(t.slug),
    payment: cleanTripPayment(t.payment) ?? undefined,
    sessions: [...sessions].sort((a, b) => a.startDate.localeCompare(b.startDate)),
  };
}

/**
 * Lit le catalogue sans cache : voyages publiés et toutes leurs dates, avec les places restantes.
 * Sans Supabase configuré, ou s'il n'y a encore aucun voyage dans la base, renvoie les voyages écrits dans le code.
 */
export async function loadCatalog(): Promise<Trip[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return staticTrips;

  const [tripsRes, sessionsRes, fillRes] = await Promise.all([
    supabase.from("trips").select("*").eq("published", true),
    supabase.from("trip_sessions").select("*"),
    supabase.from("session_fill").select("*"),
  ]);
  if (tripsRes.error || sessionsRes.error || fillRes.error) {
    console.error("Catalogue Supabase illisible", tripsRes.error ?? sessionsRes.error ?? fillRes.error);
    return staticTrips;
  }
  const rows = tripsRes.data as TripRow[];
  if (!rows.length) return staticTrips;

  const fill = new Map((fillRes.data as FillRow[]).map((f) => [f.session_id, f]));
  const sessions = sessionsRes.data as SessionRow[];
  return rows.map((t) =>
    tripFromRow(
      t,
      sessions.filter((s) => s.trip_slug === t.slug).map((s) => sessionFromRow(s, fill.get(s.id))),
    ),
  );
}
