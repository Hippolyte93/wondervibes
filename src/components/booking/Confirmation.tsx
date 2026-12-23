"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { sessionLabel, sessionPrice, type TripWithUpcoming } from "@/lib/trips";
import { formatFcfa, whatsappLink } from "@/lib/site";
import { longDate } from "@/lib/payments/pricing";

const btnWhatsapp = "rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]";
const btnOutline = "rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-cream";
const btnFlame = "rounded-full bg-flame px-6 py-3 font-semibold text-white hover:bg-[#d94e00]";

/** Mode démo : le paiement en ligne n'est pas actif, on affiche ce que le formulaire a transmis. */
export function Confirmation({ trips }: { trips: TripWithUpcoming[] }) {
  const params = useSearchParams();
  const ref = params.get("ref") ?? "";
  const trip = trips.find((t) => t.slug === params.get("voyage"));
  const session = trip?.sessions.find((s) => s.id === params.get("date"));
  const n = Number(params.get("n")) || 1;
  const due = Number(params.get("du")) || 0;
  const demo = params.get("demo") === "1";

  return (
    <div className="rounded-3xl bg-white p-8 shadow-xl shadow-ink/10">
      <h1 className="text-4xl font-extrabold md:text-5xl">Réservation enregistrée</h1>
      {ref && (
        <p className="mt-4 text-lg">
          Votre référence : <strong className="font-display">{ref}</strong>
        </p>
      )}
      {trip && session && (
        <p className="mt-2 text-ink/80">
          {trip.title}, {sessionLabel(session).toLowerCase()}, {n} {n > 1 ? "voyageurs" : "voyageur"} : {formatFcfa(sessionPrice(trip, session) * n)}
          {due > 0 && due < sessionPrice(trip, session) * n && <>, dont {formatFcfa(due)} à payer maintenant</>}
        </p>
      )}
      {demo ? (
        <p className="mt-6 rounded-xl bg-sun/25 p-4">
          Le paiement en ligne n&apos;est pas encore activé sur ce site. Envoyez-nous votre référence sur WhatsApp pour finaliser le
          paiement par Mobile Money.
        </p>
      ) : (
        <p className="mt-6">Merci ! Nous vous confirmons votre place par WhatsApp ou e-mail dès réception du paiement.</p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappLink(`Bonjour, voici ma référence de réservation : ${ref}${trip ? ` (${trip.title}${session ? `, ${sessionLabel(session).toLowerCase()}` : ""})` : ""}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className={btnWhatsapp}
        >
          Envoyer ma référence sur WhatsApp
        </a>
        <Link href="/voyages" className={btnOutline}>
          Voir les autres voyages
        </Link>
      </div>
    </div>
  );
}

/** État réel d'une réservation après un paiement en ligne. */
export function PaymentStatus(props: {
  reference: string;
  firstName: string;
  tripTitle: string;
  dateLabel: string | null;
  travelers: number;
  total: number;
  paid: number;
  status: string;
  /** Date limite du solde (AAAA-MM-JJ), si elle est connue. */
  balanceDeadline: string | null;
}) {
  const { reference, tripTitle, dateLabel, travelers, total, paid, status } = props;
  const remaining = Math.max(0, total - paid);
  const title =
    status === "paid" ? "Votre voyage est réglé !" : status === "deposit_paid" ? "Votre place est réservée !" : status === "cancelled" ? "Réservation annulée" : "Paiement en attente";
  const wa = whatsappLink(`Bonjour, voici ma référence de réservation : ${reference} (${tripTitle}${dateLabel ? `, ${dateLabel.toLowerCase()}` : ""}).`);

  return (
    <div className="rounded-3xl bg-white p-8 shadow-xl shadow-ink/10">
      <h1 className="text-4xl font-extrabold md:text-5xl">{title}</h1>
      <p className="mt-4 text-lg">
        Votre référence : <strong className="font-display">{reference}</strong>
      </p>
      <p className="mt-2 text-ink/80">
        {tripTitle}
        {dateLabel && `, ${dateLabel.toLowerCase()}`}, {travelers} {travelers > 1 ? "voyageurs" : "voyageur"}
      </p>

      <dl className="mt-6 space-y-1 rounded-2xl bg-cream/60 p-4">
        <div className="flex justify-between">
          <dt>Total du voyage</dt>
          <dd>{formatFcfa(total)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Déjà payé</dt>
          <dd>{formatFcfa(paid)}</dd>
        </div>
        <div className="flex justify-between font-display text-lg font-extrabold">
          <dt>Reste à payer</dt>
          <dd>{formatFcfa(remaining)}</dd>
        </div>
        {status === "deposit_paid" && props.balanceDeadline && (
          <div className="flex justify-between gap-3 border-t border-ink/10 pt-2 text-[#b42318]">
            <dt className="font-semibold">Date limite du solde</dt>
            <dd className="font-semibold">{longDate(props.balanceDeadline)}</dd>
          </div>
        )}
      </dl>

      {status === "paid" && <p className="mt-6">Merci {props.firstName} ! Nous vous envoyons les détails du voyage sur WhatsApp.</p>}
      {status === "deposit_paid" && (
        <p className="mt-6">
          Merci {props.firstName} ! Votre acompte est bien reçu et votre place est bloquée.{" "}
          {props.balanceDeadline ? (
            <>
              Le solde de <strong>{formatFcfa(remaining)}</strong> est à régler au plus tard le <strong>{longDate(props.balanceDeadline)}</strong>
            </>
          ) : (
            <>Le solde de {formatFcfa(remaining)} est à régler avant le départ</>
          )}
          , avec votre référence et votre numéro de téléphone.
        </p>
      )}
      {status === "pending_payment" && (
        <p className="mt-6 rounded-xl bg-sun/25 p-4">
          Nous n&apos;avons pas encore reçu la confirmation de votre paiement. Si vous venez de payer, actualisez cette page dans une minute.
          Si le paiement a échoué, vous pouvez réessayer ci-dessous.
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {remaining > 0 && status !== "cancelled" && status !== "refunded" && (
          <Link href={`/reserver/solde?ref=${reference}`} className={btnFlame}>
            {status === "deposit_paid" ? "Solder" : "Payer maintenant"}
          </Link>
        )}
        <a href={wa} target="_blank" rel="noopener noreferrer" className={btnWhatsapp}>
          WhatsApp
        </a>
        <Link href="/voyages" className={btnOutline}>
          Autres voyages
        </Link>
      </div>
    </div>
  );
}
