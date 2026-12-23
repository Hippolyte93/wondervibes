import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { isBookable, sessionLabel, sessionPrice, withUpcoming } from "@/lib/trips";
import { loadTrips, todayIso } from "@/lib/upcoming";
import { getPaymentProvider } from "@/lib/payments";
import { planAmount, quote } from "@/lib/payments/pricing";
import { startPayment, siteOrigin, type BookingForPayment } from "@/lib/payments/service";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { depositAllowed } from "@/lib/payments/pricing";
import type { PaymentMethod, PaymentPlan } from "@/lib/payments/types";
import { getSupabaseAdmin } from "@/lib/supabase";
import { formatFcfa } from "@/lib/site";

const METHODS: PaymentMethod[] = ["mobile_money", "card"];
const PLANS: PaymentPlan[] = ["deposit", "full"];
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
  const plan = str(body.plan) as PaymentPlan;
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
  const provider = getPaymentProvider();
  if (!METHODS.includes(method) || !provider.methods.includes(method)) errors.method = "Choisissez un moyen de paiement.";
  if (!PLANS.includes(plan)) errors.plan = "Choisissez l'acompte ou le paiement total.";
  if (session?.seatsLeft !== undefined && Number.isInteger(travelers) && travelers > session.seatsLeft && !errors.sessionId)
    errors.travelers = `Il reste ${session.seatsLeft} ${session.seatsLeft > 1 ? "places" : "place"} à cette date.`;
  if (!trip || !session || Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  // Les montants sont toujours recalculés côté serveur.
  const total = sessionPrice(trip, session) * travelers;
  const settings = await loadPaymentSettings();
  // Passé la date limite du solde, l'acompte n'est plus proposé.
  const canDeposit = depositAllowed(session.startDate, session.endDate, settings);
  if (plan === "deposit" && !canDeposit)
    return NextResponse.json({ errors: { plan: "Le départ est proche : le voyage se règle en une seule fois." } }, { status: 422 });
  const due = planAmount(total, plan, settings);
  const { fee, charged } = quote(due, method, settings);
  if (provider.maxAmount && charged > provider.maxAmount) {
    const limit = formatFcfa(provider.maxAmount);
    return NextResponse.json(
      { errors: { plan: plan === "full" && canDeposit ? `Un paiement en ligne est limité à ${limit}. Choisissez l'acompte, le solde pourra se payer en plusieurs fois.` : `Un paiement en ligne est limité à ${limit}. Réduisez le nombre de voyageurs ou écrivez-nous sur WhatsApp.` } },
      { status: 422 },
    );
  }
  const reference = `WV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const description = `${trip.title} (${sessionLabel(session)}) x${travelers}`;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    // Sans base de données, impossible de suivre un vrai paiement : on reste en mode démo.
    if (provider.name !== "demo") {
      console.error("Paiement en ligne activé mais Supabase n'est pas configuré.");
      return NextResponse.json({ error: "Le paiement en ligne est momentanément indisponible. Écrivez-nous sur WhatsApp." }, { status: 503 });
    }
    return NextResponse.json({ reference, amount: total, due, fee, charged, payment: { mode: "demo", status: "pending" } });
  }

  const { data: booking, error } = await supabase
    .from("bookings")
    .insert({
      reference,
      trip_slug: trip.slug,
      session_id: session.id,
      start_date: session.startDate,
      travelers,
      amount: total,
      payment_plan: plan,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      payment_method: method,
      notes,
      status: "pending_payment",
    })
    .select("id, reference, amount, paid_amount, fees_paid, status, first_name, last_name, email, phone")
    .single<BookingForPayment>();
  if (error || !booking) {
    console.error("Supabase insert failed", error?.message);
    return NextResponse.json({ error: "La réservation n'a pas pu être enregistrée. Réessayez ou écrivez-nous sur WhatsApp." }, { status: 500 });
  }
  revalidateTag(CATALOG_TAG, "max"); // places restantes

  try {
    const payment = await startPayment(supabase, {
      booking,
      kind: plan,
      method,
      amount: due,
      fee,
      charged,
      description: plan === "deposit" ? `Acompte ${description}` : description,
      origin: siteOrigin(request),
    });
    return NextResponse.json({ reference, amount: total, due, fee, charged, payment });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Le paiement n'a pas pu démarrer. Votre place n'est pas encore confirmée : réessayez ou écrivez-nous sur WhatsApp." },
      { status: 502 },
    );
  }
}
