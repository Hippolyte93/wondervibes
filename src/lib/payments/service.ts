import "server-only";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPaymentEmails } from "@/lib/email/payment";
import { getPaymentProvider } from "./index";
import type { PaymentKind, PaymentMethod, PaymentResult } from "./types";

export type BookingForPayment = {
  id: string;
  reference: string;
  amount: number;
  paid_amount: number;
  fees_paid: number;
  status: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
};

export type PaymentRow = {
  id: string;
  booking_id: string;
  transaction_id: string;
  kind: PaymentKind;
  method: string;
  amount: number;
  fee: number;
  charged: number;
  provider: string;
  provider_id: string | null;
  status: "pending" | "paid" | "failed";
  detail: string | null;
  created_at: string;
  paid_at: string | null;
};

/**
 * Part du voyage qu'on peut régler en un paiement quand le prestataire a un plafond
 * (le montant débité, frais compris, doit rester sous le plafond).
 */
export function capToMax(amount: number, feePercent: number, max?: number) {
  if (!max) return amount;
  const room = Math.floor(max / (1 + feePercent / 100) / 5) * 5 - 5;
  return Math.min(amount, Math.max(0, room));
}

/** Origine publique du site, pour les liens de retour et de notification. */
export function siteOrigin(request: Request) {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
}

/** Statut d'une réservation d'après ce qui a été payé. Une réservation annulée ou remboursée garde son statut. */
export function bookingStatusAfter(status: string, paid: number, total: number) {
  if (status === "cancelled" || status === "refunded") return status;
  if (paid >= total) return "paid";
  if (paid > 0) return "deposit_paid";
  return status;
}

/**
 * Crée une transaction chez le prestataire pour une réservation et l'enregistre dans la table payments.
 * `amount` est la part du voyage réglée, `fee` les frais de paiement ajoutés, `charged` le montant débité.
 */
export async function startPayment(
  supabase: SupabaseClient,
  opts: {
    booking: BookingForPayment;
    kind: Exclude<PaymentKind, "manual">;
    method: PaymentMethod;
    amount: number;
    fee: number;
    charged: number;
    description: string;
    origin: string;
  },
): Promise<PaymentResult> {
  const provider = getPaymentProvider();
  const { booking } = opts;
  const transactionId = `${booking.reference}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;

  const { data: row, error } = await supabase
    .from("payments")
    .insert({
      booking_id: booking.id,
      transaction_id: transactionId,
      kind: opts.kind,
      method: opts.method,
      amount: opts.amount,
      fee: opts.fee,
      charged: opts.charged,
      provider: provider.name,
      status: "pending",
    })
    .select("id")
    .single();
  if (error || !row) throw new Error(`Paiement non enregistré : ${error?.message ?? "inconnu"}`);

  const result = await provider.createPayment({
    transactionId,
    amount: opts.charged,
    description: opts.description,
    method: opts.method,
    customer: { firstName: booking.first_name, lastName: booking.last_name, email: booking.email, phone: booking.phone },
    // Adresse courte : la nouvelle API CinetPay limite les URL à 120 caractères.
    returnUrl: `${opts.origin}/api/payments/retour?tx=${encodeURIComponent(transactionId)}`,
    notifyUrl: `${opts.origin}/api/payments/webhook`,
  });
  if (result.status === "redirect") {
    await supabase.from("payments").update({ provider_id: result.providerId }).eq("id", row.id);
  }
  return result;
}

/**
 * Relit une transaction chez le prestataire et met à jour la base. Peut être appelé plusieurs fois sans risque :
 * un paiement déjà confirmé n'est jamais compté deux fois.
 */
export async function confirmPayment(supabase: SupabaseClient, find: { transactionId?: string; providerId?: string }, origin: string) {
  let query = supabase.from("payments").select("*");
  if (find.transactionId) query = query.eq("transaction_id", find.transactionId);
  else if (find.providerId) query = query.eq("provider_id", find.providerId);
  else return null;
  const { data: payment } = await query.maybeSingle<PaymentRow>();
  if (!payment) return null;
  if (payment.status === "paid" || payment.provider === "manual") return payment;

  const provider = getPaymentProvider();
  if (provider.name !== payment.provider) return payment; // prestataire changé entre-temps : on ne peut pas vérifier
  const check = await provider.checkPayment({ transactionId: payment.transaction_id, providerId: payment.provider_id });

  if (check.status === "failed") {
    await supabase.from("payments").update({ status: "failed", detail: check.detail ?? null }).eq("id", payment.id).neq("status", "paid");
    return { ...payment, status: "failed" as const };
  }
  if (check.status !== "paid") return payment;
  if (check.amount !== undefined && check.amount < payment.charged) {
    await supabase.from("payments").update({ detail: `Montant reçu ${check.amount} inférieur au montant attendu ${payment.charged}` }).eq("id", payment.id);
    console.error("Paiement incomplet", payment.transaction_id, check.amount, payment.charged);
    return payment;
  }

  // Passage à « payé » conditionné à l'ancien statut : si deux notifications arrivent en même temps, une seule l'emporte.
  const { data: updated } = await supabase
    .from("payments")
    .update({ status: "paid", paid_at: new Date().toISOString(), detail: check.detail ?? null })
    .eq("id", payment.id)
    .neq("status", "paid")
    .select("id");
  if (!updated?.length) return { ...payment, status: "paid" as const };

  await addToBooking(supabase, payment.booking_id, payment.amount, payment.fee);
  after(() => sendPaymentEmails(supabase, payment, origin)); // après la réponse : l'envoi ne ralentit pas le client
  return { ...payment, status: "paid" as const };
}

/** Ajoute un paiement reçu au total payé de la réservation et met son statut à jour. */
export async function addToBooking(supabase: SupabaseClient, bookingId: string, amount: number, fee: number) {
  const { data: booking } = await supabase.from("bookings").select("amount, paid_amount, fees_paid, status").eq("id", bookingId).maybeSingle();
  if (!booking) return;
  const paid = (booking.paid_amount ?? 0) + amount;
  await supabase
    .from("bookings")
    .update({ paid_amount: paid, fees_paid: (booking.fees_paid ?? 0) + fee, status: bookingStatusAfter(booking.status, paid, booking.amount) })
    .eq("id", bookingId);
}
