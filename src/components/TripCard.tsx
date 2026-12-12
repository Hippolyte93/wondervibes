import Image from "next/image";
import Link from "next/link";
import type { Trip } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";

export function TripTag() {
  return <span className="font-script text-2xl text-ink">Trip</span>;
}

export function TripCard({ trip }: { trip: Trip }) {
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
        <p className="mt-1 font-semibold">{trip.datesLabel}</p>
        <p className="text-ink/70">
          {trip.country}, {trip.nights} {trip.nights > 1 ? "nuits" : "nuit"}
        </p>
        <p className="price-badge mt-4 self-start px-4 py-1.5 font-display text-lg font-extrabold">
          {formatFcfa(trip.price)}
          <span className="ml-1 text-sm font-semibold">/ pers.</span>
        </p>
      </div>
    </article>
  );
}
