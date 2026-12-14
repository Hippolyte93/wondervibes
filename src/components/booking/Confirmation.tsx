"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { sessionLabel, sessionPrice, type TripWithUpcoming } from "@/lib/trips";
import { formatFcfa, whatsappLink } from "@/lib/site";

export function Confirmation({ trips }: { trips: TripWithUpcoming[] }) {
  const params = useSearchParams();
  const ref = params.get("ref") ?? "";
  const trip = trips.find((t) => t.slug === params.get("voyage"));
  const session = trip?.sessions.find((s) => s.id === params.get("date"));
  const n = Number(params.get("n")) || 1;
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
        </p>
      )}
      {demo ? (
        <p className="mt-6 rounded-xl bg-sun/25 p-4">
          Le paiement en ligne n&apos;est pas encore activé sur ce site. Envoyez-nous votre référence sur WhatsApp pour
          finaliser le paiement par T-Money ou Flooz.
        </p>
      ) : (
        <p className="mt-6">Merci ! Nous vous confirmons votre place par WhatsApp ou e-mail dès réception du paiement.</p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={whatsappLink(`Bonjour, voici ma référence de réservation : ${ref}${trip ? ` (${trip.title}${session ? `, ${sessionLabel(session).toLowerCase()}` : ""})` : ""}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]"
        >
          Envoyer ma référence sur WhatsApp
        </a>
        <Link href="/voyages" className="rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-cream">
          Voir les autres voyages
        </Link>
      </div>
    </div>
  );
}
