import { NextResponse } from "next/server";
import { balanceDeadline, depositAllowed, planAmount, quote, settingsForTrip } from "@/lib/payments/pricing";
import { capToMax, startPayment, siteOrigin, type BookingForPayment } from "@/lib/payments/service";
import { getPaymentProvider } from "@/lib/payments";
import { loadPaymentSettings } from "@/lib/payments/settings";
import type { PaymentMethod } from "@/lib/payments/types";
import { getSupabaseAdmin } from "@/lib/supabase";
import { loadTrips } from "@/lib/upcoming";

const METHODS: PaymentMethod[] = ["mobile_money", "card"];
const str = (v: unknown, max = 60) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** Les 8 derniers chiffres suffisent à comparer deux numéros, avec ou sans indicatif. */
const lastDigits = (phone: string) => phone.replace(/\D/g, "").slice(-8);

/**
 * Paiement du solde d'une réservation. Le client donne sa référence et son numéro de téléphone :
 * sans « method », on renvoie le reste à payer ; avec, on lance le paiement.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const reference = str(body?.reference).toUpperCase();
  const phone = str(body?.phone, 30);
  const method = str(body?.method) as PaymentMethod | "";

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Le paiement en ligne n'est pas encore activé. Écrivez-nous sur WhatsApp." }, { status: 503 });

  const notFound = NextResponse.json(
    { error: "Aucune réservation ne correspond à cette référence et ce numéro. Vérifiez-les ou écrivez-nous sur WhatsApp." },
    { status: 404 },
  );
  if (!/^WV-[0-9A-F]{8}$/.test(reference) || lastDigits(phone).length < 8) return notFound;

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, reference, amount, paid_amount, fees_paid, status, first_name, last_name, email, phone, trip_slug, session_id, start_date, travelers, payment_plan")
    .eq("reference", reference)
    .maybeSingle<BookingForPayment & { trip_slug: string; session_id: string | null; start_date: string | null; travelers: number; payment_plan: string | null }>();
  if (!booking || lastDigits(booking.phone) !== lastDigits(phone)) return notFound;

  const remaining = Math.max(0, booking.amount - (booking.paid_amount ?? 0));
  const trip = (await loadTrips()).find((t) => t.slug === booking.trip_slug);
  const settings = settingsForTrip(await loadPaymentSettings(), trip);
  const session = trip?.sessions.find((s) => s.id === booking.session_id);
  // Date limite du solde (inconnue si la date du voyage a été supprimée).
  const deadline = session ? balanceDeadline(session.startDate, session.endDate, settings.balance) : null;
  // Premier paiement d'une réservation avec acompte (ex. le paiement précédent a échoué) : on redemande l'acompte,
  // sauf si la date limite du solde est passée entre-temps.
  const firstDeposit =
    (booking.paid_amount ?? 0) === 0 && booking.payment_plan === "deposit" && (!session || depositAllowed(session.startDate, session.endDate, settings));
  const provider = getPaymentProvider();
  const dueNow = firstDeposit ? planAmount(booking.amount, "deposit", settings) : remaining;
  // Plafond du prestataire : le reste se paie alors en plusieurs fois (frais Mobile Money comptés, les plus élevés possibles).
  const maxFee = Math.max(...provider.methods.map((m) => settings.feePercent[m]));
  const payable = capToMax(dueNow, maxFee, provider.maxAmount);
  const summary = {
    reference,
    firstName: booking.first_name,
    trip: trip?.title ?? booking.trip_slug,
    startDate: booking.start_date,
    travelers: booking.travelers,
    total: booking.amount,
    paid: booking.paid_amount ?? 0,
    remaining,
    deadline,
    dueNow: payable,
    isDeposit: firstDeposit && dueNow < remaining,
    isPartial: payable < dueNow,
    methods: provider.methods,
    feePercent: settings.feePercent,
  };
  if (booking.status === "cancelled" || booking.status === "refunded")
    return NextResponse.json({ error: "Cette réservation est annulée. Écrivez-nous sur WhatsApp." }, { status: 409 });
  if (remaining === 0) return NextResponse.json({ summary, done: true });
  if (!method) return NextResponse.json({ summary });
  if (!METHODS.includes(method) || !provider.methods.includes(method)) return NextResponse.json({ error: "Choisissez un moyen de paiement." }, { status: 422 });

  const { fee, charged } = quote(payable, method, settings);
  try {
    const payment = await startPayment(supabase, {
      booking,
      kind: booking.paid_amount > 0 ? "balance" : payable < remaining ? "deposit" : "full",
      method,
      amount: payable,
      fee,
      charged,
      description: `${booking.paid_amount > 0 ? "Solde" : firstDeposit ? "Acompte" : "Paiement"} ${summary.trip} ${reference}`,
      origin: siteOrigin(request),
    });
    return NextResponse.json({ summary, payment });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Le paiement n'a pas pu démarrer. Réessayez ou écrivez-nous sur WhatsApp." }, { status: 502 });
  }
}
