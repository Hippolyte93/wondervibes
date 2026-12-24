import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { balanceDeadline, longDate, settingsForTrip, todayIso } from "@/lib/payments/pricing";
import type { PaymentRow } from "@/lib/payments/service";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { formatFcfa, whatsappLink } from "@/lib/site";
import { sessionLabel } from "@/lib/trips";
import { loadTrips } from "@/lib/upcoming";
import { emailConfig, sendEmails, type EmailMessage } from "./send";
import { render, type Content } from "./template";

type Booking = {
  reference: string;
  trip_slug: string;
  session_id: string | null;
  start_date: string | null;
  travelers: number;
  amount: number;
  paid_amount: number;
  status: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
};

/**
 * Prévient le client et l'agence qu'un paiement en ligne vient d'être confirmé.
 * À appeler une seule fois par paiement. Ne lève jamais d'erreur : un e-mail en échec ne doit pas gêner le paiement.
 */
export async function sendPaymentEmails(supabase: SupabaseClient, payment: PaymentRow, origin: string) {
  try {
    const config = emailConfig();
    if (!config) return;

    const { data: b, error } = await supabase
      .from("bookings")
      .select("reference, trip_slug, session_id, start_date, travelers, amount, paid_amount, status, first_name, last_name, email, phone")
      .eq("id", payment.booking_id)
      .maybeSingle<Booking>();
    if (!b) {
      console.error("E-mail non envoyé : réservation introuvable", payment.transaction_id, error?.message ?? "");
      return;
    }

    const trip = (await loadTrips()).find((t) => t.slug === b.trip_slug);
    const session = trip?.sessions.find((s) => s.id === b.session_id);
    const tripTitle = trip?.title ?? b.trip_slug;
    const remaining = Math.max(0, b.amount - b.paid_amount);
    // Même calcul que la page de confirmation, avec les réglages du voyage (ou ceux par défaut).
    const deadline =
      session && b.status === "deposit_paid" ? balanceDeadline(session.startDate, session.endDate, settingsForTrip(await loadPaymentSettings(), trip).balance) : null;
    const deadlineText = !deadline
      ? ""
      : deadline < todayIso()
        ? `La date limite du solde était le ${longDate(deadline)} : réglez-le au plus vite. `
        : `Réglez le solde au plus tard le ${longDate(deadline)}. `;
    const closed = b.status === "cancelled" || b.status === "refunded";

    const rows: [string, string][] = [
      ["Référence", b.reference],
      ["Voyage", tripTitle],
      ...(session ? ([["Dates", sessionLabel(session)]] as [string, string][]) : []),
      ["Voyageurs", String(b.travelers)],
      ["Paiement reçu", formatFcfa(payment.amount)],
      ...(payment.fee > 0 ? ([["Frais de paiement", formatFcfa(payment.fee)]] as [string, string][]) : []),
      ["Total du voyage", formatFcfa(b.amount)],
      ["Déjà payé", formatFcfa(b.paid_amount)],
      ["Reste à payer", formatFcfa(remaining)],
      ...(deadline ? ([["Date limite du solde", longDate(deadline)]] as [string, string][]) : []),
    ];
    const messages: EmailMessage[] = [];

    if (b.email) {
      const whatsapp = { label: "Nous écrire sur WhatsApp", url: whatsappLink(`Bonjour, voici ma référence de réservation : ${b.reference} (${tripTitle}).`) };
      const balance = { label: "Payer le solde", url: `${origin}/reserver/solde?ref=${encodeURIComponent(b.reference)}` };
      const content: Content = closed
        ? {
            title: "Paiement reçu",
            intro: `Bonjour ${b.first_name}, nous avons reçu votre paiement, mais cette réservation est annulée.`,
            rows,
            outro: "Écrivez-nous sur WhatsApp ou répondez à cet e-mail pour la suite.",
            links: [whatsapp],
          }
        : remaining > 0
          ? {
              title: "Votre place est réservée !",
              intro: `Merci ${b.first_name} ! Votre paiement est bien reçu et votre place est bloquée.`,
              rows,
              outro: `${deadlineText}Pour payer, il vous faudra votre référence et votre numéro de téléphone.`,
              links: [balance, whatsapp],
            }
          : {
              title: "Votre voyage est réglé !",
              intro: `Merci ${b.first_name} ! Votre paiement est bien reçu et votre voyage est entièrement réglé.`,
              rows,
              outro: "Nous vous envoyons les détails du voyage sur WhatsApp.",
              links: [whatsapp],
            };
      messages.push({ to: b.email, subject: `${content.title} ${tripTitle}, ${b.reference}`, ...render(content) });
    }

    messages.push({
      to: config.agency,
      replyTo: b.email || undefined,
      subject: `Paiement reçu : ${formatFcfa(payment.amount)}, ${tripTitle}, ${b.reference}`,
      ...render({
        title: closed ? "Paiement reçu sur une réservation annulée" : "Nouveau paiement reçu",
        intro: `${b.first_name} ${b.last_name} vient de payer ${formatFcfa(payment.amount)} en ligne.`,
        rows: [["Client", `${b.first_name} ${b.last_name}`], ["Téléphone", b.phone], ["E-mail", b.email || "non renseigné"], ...rows],
        outro: "",
        links: [{ label: "Ouvrir l'admin", url: `${origin}/admin` }],
      }),
    });

    await sendEmails(config, messages);
  } catch (e) {
    console.error("E-mails de paiement", payment.transaction_id, e);
  }
}
