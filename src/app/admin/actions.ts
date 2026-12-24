"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, signIn, signOut } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { getSupabaseAdmin } from "@/lib/supabase";
import { cleanAmbiance } from "@/lib/photos";
import { trips as staticTrips } from "@/lib/trips";
import { cleanSettings, cleanTripPayment, type TripPaymentRules } from "@/lib/payments/pricing";
import { addToBooking } from "@/lib/payments/service";
import { PAYMENT_SETTINGS_TAG } from "@/lib/payments/settings";

export type FormState = { error?: string; errors?: Record<string, string>; ok?: string } | undefined;

function db() {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase n'est pas configuré.");
  return supabase;
}

const text = (fd: FormData, name: string, max = 200) => String(fd.get(name) ?? "").trim().slice(0, max);
const lines = (fd: FormData, name: string) =>
  String(fd.get(name) ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 30);
const optInt = (v: string) => (v === "" ? null : Number(v));
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

// ─── Connexion ──────────────────────────────────────────────────────────────

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email");
  const error = await signIn(email, String(fd.get("password") ?? ""));
  if (error) return { error };
  redirect("/admin");
}

export async function logout() {
  await signOut();
  redirect("/admin/connexion");
}

// ─── Voyages ────────────────────────────────────────────────────────────────

function parseAmbiance(value: FormDataEntryValue | null) {
  try {
    return cleanAmbiance(JSON.parse(String(value ?? "[]"))) ?? [];
  } catch {
    return [];
  }
}

export async function saveTrip(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const original = text(fd, "original_slug");
  const title = text(fd, "title");
  const slug = original || slugify(text(fd, "slug") || title);
  const country = text(fd, "country");
  const price = Number(text(fd, "price"));
  const lat = text(fd, "lat");
  const lon = text(fd, "lon");

  const errors: Record<string, string> = {};
  if (!title) errors.title = "Donnez un nom au voyage.";
  if (!slug) errors.title = "Donnez un nom au voyage.";
  if (!country) errors.country = "Indiquez le pays.";
  if (!Number.isInteger(price) || price <= 0) errors.price = "Indiquez un prix en FCFA, sans espace ni point.";
  if ((lat || lon) && (isNaN(Number(lat)) || isNaN(Number(lon)))) errors.lat = "Latitude et longitude doivent être des nombres.";
  // Réglages de paiement propres au voyage (champ envoyé seulement si la colonne existe).
  let payment: TripPaymentRules | null = null;
  if (fd.has("payment_ready")) {
    // Champ vide = réglage par défaut.
    const deposit = text(fd, "pay_deposit").replace(",", ".");
    const days = text(fd, "pay_days");
    if (deposit && !(Number(deposit) >= 1 && Number(deposit) <= 100)) errors.pay_deposit = "Entre 1 et 100 %, ou vide.";
    if (days && !(Number.isInteger(Number(days)) && Number(days) >= 0 && Number(days) <= 90)) errors.pay_days = "Un nombre de jours entre 0 et 90, ou vide.";
    payment = cleanTripPayment({ depositPercent: deposit || null, balanceDaysBefore: days || null });
  }
  if (Object.keys(errors).length) return { errors };

  const row = {
    slug,
    title,
    country,
    price_fcfa: price,
    pitch: text(fd, "pitch", 1500),
    included: lines(fd, "included"),
    programme: lines(fd, "programme"),
    note: text(fd, "note", 500) || null,
    poster_url: text(fd, "poster_url", 500) || null,
    cover_url: text(fd, "cover_url", 500) || null,
    gallery: lines(fd, "gallery"),
    lat: lat ? Number(lat) : null,
    lon: lon ? Number(lon) : null,
    published: fd.get("published") === "on",
    updated_at: new Date().toISOString(),
    // Le champ n'est envoyé que si la colonne existe dans la base (voir hasAmbianceColumn).
    ...(fd.has("ambiance") ? { ambiance: parseAmbiance(fd.get("ambiance")) } : {}),
    ...(fd.has("payment_ready") ? { payment } : {}),
  };

  const supabase = db();
  if (original) {
    const { error } = await supabase.from("trips").update(row).eq("slug", original);
    if (error) return { error: error.message };
  } else {
    const exists = await supabase.from("trips").select("slug").eq("slug", slug).maybeSingle();
    if (exists.data) return { errors: { title: "Un voyage porte déjà ce nom. Choisissez-en un autre." } };
    const { error } = await supabase.from("trips").insert(row);
    if (error) return { error: error.message };
  }
  updateTag(CATALOG_TAG);
  if (!original) redirect(`/admin/voyages/${slug}?nouveau=1`);
  return { ok: "Voyage enregistré." };
}

export async function setTripPublished(slug: string, published: boolean) {
  await requireAdmin();
  await db().from("trips").update({ published }).eq("slug", slug);
  updateTag(CATALOG_TAG);
}

/**
 * Supprime un voyage et ses dates (suppression en cascade dans la base).
 * Refusé si des voyageurs ont réservé : dans ce cas on masque le voyage au lieu de l'effacer.
 */
export async function deleteTrip(slug: string): Promise<FormState> {
  await requireAdmin();
  const supabase = db();
  const { count, error } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("trip_slug", slug)
    .in("status", ["pending_payment", "paid"]);
  if (error) return { error: error.message };
  if (count) return { error: "Des voyageurs ont réservé ce voyage : décochez plutôt « Visible sur le site » pour le masquer." };
  const res = await supabase.from("trips").delete().eq("slug", slug);
  if (res.error) return { error: res.error.message };
  updateTag(CATALOG_TAG);
  redirect("/admin/voyages?supprime=1");
}

/** Prépare l'envoi d'une photo : le navigateur l'envoie ensuite directement à Supabase. */
export async function prepareUpload(slug: string, fileName: string) {
  await requireAdmin();
  const ext = (fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${slugify(slug) || "voyage"}/${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
  const storage = db().storage.from("voyages");
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error || !data) return { error: error?.message ?? "Envoi impossible." };
  return { signedUrl: data.signedUrl, publicUrl: storage.getPublicUrl(path).data.publicUrl };
}

// Dates d'exemple ajoutées dans trips.ts pour la démo des départs multiples : on ne les importe pas.
const EXAMPLE_SESSION_IDS = ["ada-treasure-island-2027-03-20", "accra-akosombo-2027-04-23"];

/** Copie dans la base les voyages écrits dans le code du site (une fois, au démarrage). */
/** Retire la clé (et non seulement la valeur) : supabase-js liste les colonnes à partir des clés des lignes. */
function withoutAmbiance<T extends { ambiance?: unknown }>(row: T): Omit<T, "ambiance"> {
  const copy: Partial<T> = { ...row };
  delete copy.ambiance;
  return copy as Omit<T, "ambiance">;
}

export async function importStaticTrips(): Promise<FormState> {
  await requireAdmin();
  const supabase = db();
  const rows = staticTrips.map((t) => ({
    slug: t.slug,
    title: t.title,
    country: t.country,
    price_fcfa: t.price,
    pitch: t.pitch,
    included: t.included,
    programme: t.programme,
    note: t.note ?? null,
    poster_url: t.poster,
    cover_url: t.cover,
    gallery: t.gallery,
    lat: t.coords.lat,
    lon: t.coords.lon,
    published: true,
    ambiance: t.ambiance,
  }));
  let { error } = await supabase.from("trips").upsert(rows, { onConflict: "slug", ignoreDuplicates: true });
  if (error && /ambiance/.test(error.message)) {
    // Colonne pas encore créée : on importe sans les photos d'ambiance (le site garde celles du code).
    ({ error } = await supabase.from("trips").upsert(rows.map((r) => withoutAmbiance(r)), { onConflict: "slug", ignoreDuplicates: true }));
  }
  if (error) return { error: error.message };
  const sessions = staticTrips.flatMap((t) =>
    t.sessions.filter((s) => !EXAMPLE_SESSION_IDS.includes(s.id)).map((s) => ({
      id: s.id,
      trip_slug: t.slug,
      start_date: s.startDate,
      end_date: s.endDate,
      price_fcfa: s.price ?? null,
      seats_total: s.seats ?? null,
      status: s.status ?? "open",
    })),
  );
  if (sessions.length) {
    const res = await supabase.from("trip_sessions").upsert(sessions, { onConflict: "id", ignoreDuplicates: true });
    if (res.error) return { error: res.error.message };
  }
  updateTag(CATALOG_TAG);
  return { ok: `${staticTrips.length} voyages et ${sessions.length} dates importés.` };
}

// ─── Dates ──────────────────────────────────────────────────────────────────

export async function saveSession(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = text(fd, "id");
  const tripSlug = text(fd, "trip_slug");
  const start = text(fd, "start_date");
  const end = text(fd, "end_date");
  const seats = optInt(text(fd, "seats_total"));
  const price = optInt(text(fd, "price_fcfa"));
  const status = text(fd, "status") || "open";

  const errors: Record<string, string> = {};
  if (!isDate(start)) errors.start_date = "Choisissez la date de départ.";
  if (!isDate(end)) errors.end_date = "Choisissez la date de retour.";
  else if (isDate(start) && end < start) errors.end_date = "Le retour doit être après le départ.";
  if (seats !== null && (!Number.isInteger(seats) || seats < 1)) errors.seats_total = "Nombre de places invalide.";
  if (price !== null && (!Number.isInteger(price) || price < 1)) errors.price_fcfa = "Prix invalide.";
  if (!["open", "full", "cancelled"].includes(status)) errors.status = "Statut inconnu.";
  if (Object.keys(errors).length) return { errors };

  const row = { trip_slug: tripSlug, start_date: start, end_date: end, seats_total: seats, price_fcfa: price, status };
  const supabase = db();
  const { error } = id
    ? await supabase.from("trip_sessions").update(row).eq("id", id)
    : await supabase.from("trip_sessions").insert(row);
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  return { ok: id ? "Date mise à jour." : "Date ajoutée." };
}

export async function deleteSession(id: string, tripSlug: string) {
  await requireAdmin();
  const supabase = db();
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("session_id", id)
    .in("status", ["pending_payment", "paid"]);
  if (count) {
    // Des voyageurs sont inscrits : on annule la date au lieu de l'effacer.
    await supabase.from("trip_sessions").update({ status: "cancelled" }).eq("id", id);
  } else {
    await supabase.from("trip_sessions").delete().eq("id", id);
  }
  updateTag(CATALOG_TAG);
  redirect(`/admin/voyages/${tripSlug}`);
}

// ─── Inscrits ───────────────────────────────────────────────────────────────

const STATUSES = ["pending_payment", "deposit_paid", "paid", "cancelled", "refunded"];
const METHODS = ["mobile_money", "tmoney", "flooz", "card", "cash", "virement", "autre"];

export async function addParticipant(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const sessionId = text(fd, "session_id");
  const supabase = db();
  const { data: session } = await supabase.from("trip_sessions").select("*, trips(price_fcfa)").eq("id", sessionId).maybeSingle();
  if (!session) return { error: "Cette date n'existe plus." };

  const firstName = text(fd, "first_name");
  const lastName = text(fd, "last_name");
  const phone = text(fd, "phone", 30);
  const email = text(fd, "email");
  const travelers = Number(text(fd, "travelers"));
  const method = text(fd, "payment_method");
  const status = text(fd, "status");

  const errors: Record<string, string> = {};
  if (!firstName) errors.first_name = "Prénom requis.";
  if (!lastName) errors.last_name = "Nom requis.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Numéro invalide.";
  if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.email = "E-mail invalide.";
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 50) errors.travelers = "Entre 1 et 50.";
  if (!METHODS.includes(method)) errors.payment_method = "Choisissez un moyen de paiement.";
  if (!["pending_payment", "paid"].includes(status)) errors.status = "Statut inconnu.";
  if (Object.keys(errors).length) return { errors };

  const unit = session.price_fcfa ?? (session.trips as { price_fcfa: number } | null)?.price_fcfa ?? 0;
  const { error } = await supabase.from("bookings").insert({
    reference: `WV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    trip_slug: session.trip_slug,
    session_id: sessionId,
    start_date: session.start_date,
    travelers,
    amount: unit * travelers,
    paid_amount: status === "paid" ? unit * travelers : 0,
    first_name: firstName,
    last_name: lastName,
    email,
    phone,
    payment_method: method,
    notes: text(fd, "notes", 1000) || null,
    status,
    source: "admin",
  });
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  return { ok: `${firstName} ${lastName} est inscrit(e).` };
}

export async function setBookingStatus(id: string, status: string) {
  await requireAdmin();
  if (!STATUSES.includes(status)) return;
  await db().from("bookings").update({ status }).eq("id", id);
  updateTag(CATALOG_TAG);
}

// ─── Paiements ──────────────────────────────────────────────────────────────

/** Enregistre un paiement reçu hors du site (espèces, virement, Mobile Money direct…). */
export async function recordManualPayment(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const bookingId = text(fd, "booking_id", 60);
  const amount = Number(text(fd, "amount").replace(/\s/g, ""));
  const method = text(fd, "method");
  if (!Number.isInteger(amount) || amount <= 0) return { error: "Indiquez un montant en FCFA." };
  if (!METHODS.includes(method)) return { error: "Choisissez un moyen de paiement." };
  const supabase = db();
  const { data: booking } = await supabase.from("bookings").select("id, reference").eq("id", bookingId).maybeSingle();
  if (!booking) return { error: "Réservation introuvable." };
  const { error } = await supabase.from("payments").insert({
    booking_id: booking.id,
    transaction_id: `${booking.reference}-M${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    kind: "manual",
    method,
    amount,
    fee: 0,
    charged: amount,
    provider: "manual",
    status: "paid",
    paid_at: new Date().toISOString(),
    detail: text(fd, "note", 300) || null,
  });
  if (error) return { error: error.message };
  await addToBooking(supabase, booking.id, amount, 0);
  updateTag(CATALOG_TAG);
  return { ok: `Paiement de ${amount.toLocaleString("fr-FR")} FCFA enregistré.` };
}

/** Pourcentage d'acompte et frais de paiement répercutés au client. */
export async function savePaymentSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const num = (name: string) => Number(text(fd, name).replace(",", "."));
  const deposit = num("deposit_percent");
  const mm = num("fee_mobile_money");
  const card = num("fee_card");
  const errors: Record<string, string> = {};
  if (!Number.isFinite(deposit) || deposit < 1 || deposit > 100) errors.deposit_percent = "Entre 1 et 100 %.";
  if (!Number.isFinite(mm) || mm < 0 || mm > 20) errors.fee_mobile_money = "Entre 0 et 20 %.";
  if (!Number.isFinite(card) || card < 0 || card > 20) errors.fee_card = "Entre 0 et 20 %.";
  const longTripDays = num("long_trip_days");
  const shortDaysBefore = num("short_days_before");
  const longDaysBefore = num("long_days_before");
  const whole = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
  if (!whole(longTripDays, 2, 60)) errors.long_trip_days = "Un nombre de jours entre 2 et 60.";
  if (!whole(shortDaysBefore, 0, 90)) errors.short_days_before = "Un nombre de jours entre 0 et 90.";
  if (!whole(longDaysBefore, 0, 90)) errors.long_days_before = "Un nombre de jours entre 0 et 90.";
  if (Object.keys(errors).length) return { errors };
  const value = cleanSettings({
    depositPercent: deposit,
    feePercent: { mobile_money: mm, card },
    balance: { longTripDays, shortDaysBefore, longDaysBefore },
  });
  const { error } = await db().from("settings").upsert({ key: "payments", value, updated_at: new Date().toISOString() });
  if (error) return { error: `${error.message}. Avez-vous relancé supabase/schema.sql après la mise à jour du site ?` };
  updateTag(PAYMENT_SETTINGS_TAG);
  return { ok: "Réglages enregistrés. Ils s'appliquent aux prochaines réservations." };
}

// ─── Demandes de devis ──────────────────────────────────────────────────────

export async function setRequestStatus(id: string, status: string) {
  await requireAdmin();
  if (!["new", "contacted", "quoted", "won", "lost"].includes(status)) return;
  await db().from("requests").update({ status }).eq("id", id);
  refresh();
}
