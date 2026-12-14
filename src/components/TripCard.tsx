import Image from "next/image";
import Link from "next/link";
import { departureSummary, nightsLabel, sessionPrice, type TripWithUpcoming } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";

export function TripTag() {
  return <span className="font-script text-2xl text-ink">Trip</span>;
}

export function TripCard({ trip }: { trip: TripWithUpcoming }) {
  const next = departureSummary(trip);
  const prices = new Set(trip.upcoming.map((s) => sessionPrice(trip, s)));
  return (
    <article className="group relative flex flex-col">
      <div className="torn-photo relative aspect-[33/16] overflow-hidden bg-sand">
        <Image
          src={trip.cover}
          alt={`${trip.title}, ${trip.country}`}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <TripTag />
        <h3 className="-mt-1 text-2xl font-extrabold uppercase">
          <Link href={`/voyages/${trip.slug}`} className="after:absolute after:inset-0">
            {trip.title}
          </Link>
        </h3>
        {next ? (
          <>
            <p className="mt-1 font-semibold">{next.label}</p>
            <p className="text-ink/70">
              {trip.country}, {nightsLabel(next.nights)}
            </p>
            {next.others > 0 && (
              <p className="mt-2 self-start rounded-full bg-sky/10 px-3 py-1 text-sm font-semibold text-sky">
                + {next.others} {next.others > 1 ? "autres dates" : "autre date"}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="mt-1 font-semibold">Nouvelles dates bientôt</p>
            <p className="text-ink/70">{trip.country}</p>
          </>
        )}
        <p className="price-badge mt-4 self-start px-4 py-1.5 font-display text-lg font-extrabold">
          {prices.size > 1 && "dès "}
          {formatFcfa(prices.size ? Math.min(...prices) : trip.price)}
          <span className="ml-1 text-sm font-semibold">/ pers.</span>
        </p>
      </div>
    </article>
  );
}
