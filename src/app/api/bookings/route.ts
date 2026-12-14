import { NextResponse } from "next/server";
import { isBookable, sessionLabel, sessionPrice, withUpcoming } from "@/lib/trips";
import { loadTrips, todayIso } from "@/lib/upcoming";
import { getPaymentProvider } from "@/lib/payments";
import type { PaymentMethod } from "@/lib/payments/types";
import { getSupabaseAdmin } from "@/lib/supabase";

const METHODS: PaymentMethod[] = ["tmoney", "flooz", "card"];
const MAX_TRAVELERS = 10;

function str(v: unknown, max = 120) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  // Lu à chaque requête (pas de cache) pour vérifier les places au plus juste.
  const trip = withUpcoming(await loadTrips(), todayIso()).find((t) => t.slug === str(body.tripSlug));
  const session = trip?.upcoming.find((s) => s.id === str(body.sessionId));
  const travelers = Number(body.travelers);
  const firstName = str(body.firstName);
  const lastName = str(body.lastName);
  const email = str(body.email, 200);
  const phone = str(body.phone, 30);
  const method = str(body.method) as PaymentMethod;
  const notes = str(body.notes, 1000);

  const errors: Record<string, string> = {};
  if (!trip) errors.tripSlug = "Choisissez un voyage.";
  else if (!session) errors.sessionId = "Choisissez une date de départ.";
  else if (!isBookable(session)) errors.sessionId = "Cette date est complète. Choisissez-en une autre.";
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > MAX_TRAVELERS)
    errors.travelers = `Indiquez entre 1 et ${MAX_TRAVELERS} voyageurs.`;
  if (!firstName) errors.firstName = "Indiquez votre prénom.";
  if (!lastName) errors.lastName = "Indiquez votre nom.";
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Indiquez une adresse e-mail valide.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Indiquez un numéro de téléphone valide.";
  if (!METHODS.includes(method)) errors.method = "Choisissez un moyen de paiement.";
  if (session?.seatsLeft !== undefined && Number.isInteger(travelers) && travelers > session.seatsLeft && !errors.sessionId)
    errors.travelers = `Il reste ${session.seatsLeft} ${session.seatsLeft > 1 ? "places" : "place"} à cette date.`;
  if (!trip || !session || Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  // Le montant est toujours recalculé côté serveur.
  const amount = sessionPrice(trip, session) * travelers;
  const reference = `WV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from("bookings").insert({
      reference,
      trip_slug: trip.slug,
      session_id: session.id,
      start_date: session.startDate,
      travelers,
      amount,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      payment_method: method,
      notes,
      status: "pending_payment",
    });
    if (error) {
      console.error("Supabase insert failed", error.message);
      return NextResponse.json({ error: "La réservation n'a pas pu être enregistrée. Réessayez ou écrivez-nous sur WhatsApp." }, { status: 500 });
    }
  }

  try {
    const payment = await getPaymentProvider().createPayment({
      reference,
      amount,
      description: `${trip.title} (${sessionLabel(session)}) x${travelers}`,
      method,
      customer: { firstName, lastName, email, phone },
      returnUrl: `${origin}/reserver/confirmation?ref=${reference}`,
    });
    if (supabase && payment.status === "redirect") {
      await supabase.from("bookings").update({ payment_provider_id: payment.providerId }).eq("reference", reference);
    }
    return NextResponse.json({ reference, amount, payment });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Le paiement n'a pas pu démarrer. Votre place n'est pas encore confirmée : réessayez ou écrivez-nous sur WhatsApp." },
      { status: 502 },
    );
  }
}
