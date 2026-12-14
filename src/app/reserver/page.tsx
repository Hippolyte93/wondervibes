import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking/BookingForm";
import { getUpcomingTrips } from "@/lib/upcoming";

export const metadata: Metadata = { title: "Réserver ma place" };

export default async function ReserverPage() {
  const trips = await getUpcomingTrips();
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="text-5xl font-extrabold md:text-6xl">Réserver ma place</h1>
      <p className="mt-4 max-w-xl text-lg text-ink/75">
        Choisissez votre voyage et votre date, indiquez vos coordonnées et payez par Mobile Money ou carte. Votre place est confirmée dès
        réception du paiement.
      </p>
      <div className="mt-12">
        <Suspense fallback={<p>Chargement du formulaire…</p>}>
          <BookingForm trips={trips} />
        </Suspense>
      </div>
    </div>
  );
}
