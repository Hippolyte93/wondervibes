import type { Metadata } from "next";
import { TripCard } from "@/components/TripCard";
import { getUpcomingTrips } from "@/lib/upcoming";

export const metadata: Metadata = {
  title: "Prochains voyages",
  description: "Tous les départs WonderVibes Getaway depuis Lomé : Ghana, Côte d'Ivoire, Afrique du Sud.",
};

export default async function VoyagesPage() {
  const upcoming = await getUpcomingTrips();
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="text-5xl font-extrabold md:text-6xl">Prochains voyages</h1>
      <p className="mt-4 max-w-xl text-lg text-ink/75">
        Tous nos départs ont lieu depuis Lomé. Certains voyages reviennent plusieurs fois dans l&apos;année : choisissez la
        date qui vous convient. Les prix sont par personne et incluent le transport, l&apos;hébergement et l&apos;assistance.
      </p>
      <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {upcoming.map((trip) => (
          <TripCard key={trip.slug} trip={trip} />
        ))}
      </div>
    </div>
  );
}
