import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { FillRow, SessionRow, TripRow } from "@/lib/catalog";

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
  notes: string | null;
  status: "pending_payment" | "paid" | "cancelled" | "refunded";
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

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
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

export async function listRequests(): Promise<RequestRow[]> {
  return check<RequestRow[]>(await db().from("requests").select("*").order("created_at", { ascending: false }).limit(200));
}

export async function recentBookings(limit = 8): Promise<BookingRow[]> {
  return check<BookingRow[]>(await db().from("bookings").select("*").order("created_at", { ascending: false }).limit(limit));
}

export async function countNewRequests(): Promise<number> {
  const res = await db().from("requests").select("id", { count: "exact", head: true }).eq("status", "new");
  if (res.error) throw new Error(res.error.message);
  return res.count ?? 0;
}
