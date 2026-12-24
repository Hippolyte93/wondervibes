import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { FillRow, SessionRow, TripRow } from "@/lib/catalog";
import type { PaymentRow } from "@/lib/payments/service";

export type BookingRow = {
  id: string;
  reference: string;
  trip_slug: string;
  session_id: string | null;
  travelers: number;
  amount: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  payment_method: string;
  payment_plan: "deposit" | "full";
  paid_amount: number;
  fees_paid: number;
  notes: string | null;
  status: "pending_payment" | "deposit_paid" | "paid" | "cancelled" | "refunded";
  source: "site" | "admin";
  created_at: string;
};

export type RequestRow = {
  id: string;
  reference: string;
  kind: "sur-mesure" | "entreprise-ecole";
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  details: Record<string, string | number>;
  status: "new" | "contacted" | "quoted" | "won" | "lost";
  created_at: string;
};

export type AdminSession = SessionRow & { paid: number; pending: number };
export type AdminTrip = TripRow & { sessions: AdminSession[] };

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function db() {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase n'est pas configuré.");
  return supabase;
}

type DbErr = { message?: string; code?: string; details?: string; hint?: string };

/** Message lisible pour une erreur Supabase (le code, le message et l'indice quand il y en a). */
function describe(e: DbErr, status?: number) {
  const parts = [e.code, e.message, e.details, e.hint].filter((x) => x && String(x).trim());
  return parts.length ? parts.join(" · ") : `Erreur ${status ?? "inconnue"} de la base de données`;
}

function check<T>(res: { data: T | null; error: DbErr | null; status?: number }): T {
  if (res.error) throw new Error(describe(res.error, res.status));
  return res.data as T;
}

/** Charge des données de l'admin ; en cas d'échec, renvoie le message d'erreur au lieu de planter la page. */
export async function attempt<T>(load: () => Promise<T>): Promise<{ data: T; error: null } | { data: null; error: string }> {
  try {
    return { data: await load(), error: null };
  } catch (e) {
    console.error("Admin : lecture Supabase impossible", e);
    return { data: null, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Tous les voyages (publiés ou non) avec leurs dates et le remplissage de chaque date. */
export async function listTrips(): Promise<AdminTrip[]> {
  const supabase = db();
  const [trips, sessions, fill] = await Promise.all([
    supabase.from("trips").select("*").order("title"),
    supabase.from("trip_sessions").select("*").order("start_date"),
    supabase.from("session_fill").select("*"),
  ]);
  const fillMap = new Map(check<FillRow[]>(fill).map((f) => [f.session_id, f]));
  const all = check<SessionRow[]>(sessions).map((s) => ({
    ...s,
    paid: fillMap.get(s.id)?.paid ?? 0,
    pending: fillMap.get(s.id)?.pending ?? 0,
  }));
  return check<TripRow[]>(trips).map((t) => ({ ...t, sessions: all.filter((s) => s.trip_slug === t.slug) }));
}

/** SQL à lancer une fois dans Supabase pour activer les photos d'ambiance dans l'admin. */
export const AMBIANCE_SQL = "alter table public.trips add column if not exists ambiance jsonb;";

/** Vrai si la colonne `ambiance` existe (sinon l'admin affiche la marche à suivre au lieu du champ). */
export async function hasAmbianceColumn(): Promise<boolean> {
  const { error } = await db().from("trips").select("ambiance").limit(1);
  return !(error && (error.code === "42703" || /ambiance/.test(error.message ?? "")));
}

/** SQL à lancer une fois dans Supabase pour régler l'acompte et la date limite du solde voyage par voyage. */
export const PAYMENT_SQL = "alter table public.trips add column if not exists payment jsonb;";

/** Vrai si la colonne `payment` existe. */
export async function hasPaymentColumn(): Promise<boolean> {
  const { error } = await db().from("trips").select("payment").limit(1);
  return !(error && (error.code === "42703" || /payment/.test(error.message ?? "")));
}

/** Lien vers l'éditeur SQL du projet Supabase (déduit de SUPABASE_URL), ou null. */
export function sqlEditorUrl(): string | null {
  const ref = process.env.SUPABASE_URL?.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  return ref ? `https://supabase.com/dashboard/project/${ref}/sql/new` : null;
}

export async function getTrip(slug: string): Promise<AdminTrip | null> {
  return (await listTrips()).find((t) => t.slug === slug) ?? null;
}

export async function getSessionDetail(id: string) {
  const supabase = db();
  const session = check<SessionRow | null>(await supabase.from("trip_sessions").select("*").eq("id", id).maybeSingle());
  if (!session) return null;
  const [trip, bookings] = await Promise.all([
    supabase.from("trips").select("*").eq("slug", session.trip_slug).maybeSingle(),
    supabase.from("bookings").select("*").eq("session_id", id).order("created_at"),
  ]);
  return { session, trip: check<TripRow | null>(trip), bookings: check<BookingRow[]>(bookings) };
}

export type AdminPayment = PaymentRow & { bookings: Pick<BookingRow, "reference" | "first_name" | "last_name" | "trip_slug"> | null };

/** Derniers paiements (en ligne ou reçus à la main), avec la réservation concernée. */
export async function listPayments(limit = 100): Promise<AdminPayment[]> {
  return check<AdminPayment[]>(
    await db().from("payments").select("*, bookings(reference, first_name, last_name, trip_slug)").order("created_at", { ascending: false }).limit(limit),
  );
}

/** Paiements des réservations données, regroupés par réservation. */
export async function paymentsByBooking(ids: string[]): Promise<Map<string, PaymentRow[]>> {
  const map = new Map<string, PaymentRow[]>();
  if (!ids.length) return map;
  const rows = check<PaymentRow[]>(await db().from("payments").select("*").in("booking_id", ids).order("created_at"));
  for (const p of rows) map.set(p.booking_id, [...(map.get(p.booking_id) ?? []), p]);
  return map;
}

export async function listRequests(): Promise<RequestRow[]> {
  return check<RequestRow[]>(await db().from("requests").select("*").order("created_at", { ascending: false }).limit(200));
}

export async function recentBookings(limit = 8): Promise<BookingRow[]> {
  return check<BookingRow[]>(await db().from("bookings").select("*").order("created_at", { ascending: false }).limit(limit));
}

export async function countNewRequests(): Promise<number> {
  // Requête GET (et non HEAD) pour que Supabase renvoie le détail en cas d'erreur.
  const res = await db().from("requests").select("id", { count: "exact" }).eq("status", "new").limit(1);
  if (res.error) throw new Error(describe(res.error, res.status));
  return res.count ?? 0;
}
