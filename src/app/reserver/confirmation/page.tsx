import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "@/components/booking/Confirmation";
import { getUpcomingTrips } from "@/lib/upcoming";

export const metadata: Metadata = { title: "Réservation enregistrée", robots: { index: false } };

export default async function ConfirmationPage() {
  const trips = await getUpcomingTrips();
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16">
      <Suspense fallback={<p>Chargement…</p>}>
        <Confirmation trips={trips} />
      </Suspense>
    </div>
  );
}
