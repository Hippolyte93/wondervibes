import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TripTag } from "@/components/TripCard";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { getTrip, trips } from "@/lib/trips";
import { formatFcfa, whatsappLink } from "@/lib/site";

export function generateStaticParams() {
  return trips.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/voyages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const trip = getTrip(slug);
  if (!trip) return {};
  return { title: `${trip.title}, ${trip.datesLabel.toLowerCase()}`, description: trip.pitch, openGraph: { images: [trip.poster] } };
}

export default async function TripPage({ params }: PageProps<"/voyages/[slug]">) {
  const { slug } = await params;
  const trip = getTrip(slug);
  if (!trip) notFound();

  return (
    <article>
      <div className="mx-auto max-w-6xl px-5 pt-6">
        <div className="torn-photo relative h-[38vh] min-h-56 max-h-[26rem] overflow-hidden">
          <Image src={trip.cover} alt={`${trip.title}, ${trip.country}`} fill priority sizes="(min-width: 1152px) 1152px, 100vw" className="object-cover" />
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <Link href="/voyages" className="text-sm font-semibold text-sky underline underline-offset-4">Tous les voyages</Link>
          <div className="mt-4">
            <TripTag />
            <h1 className="-mt-1 text-4xl font-extrabold uppercase sm:text-5xl md:text-6xl">{trip.title}</h1>
          </div>
          <p className="mt-6 max-w-2xl text-xl leading-relaxed text-ink/85">{trip.pitch}</p>

          <div className="mt-12 grid gap-10 md:grid-cols-2">
            <section aria-labelledby="programme">
              <h2 id="programme" className="text-3xl font-extrabold">Au programme</h2>
              <ul className="mt-4 space-y-3">
                {trip.programme.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-flame" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="inclus">
              <h2 id="inclus" className="text-3xl font-extrabold">Compris dans le prix</h2>
              <ul className="mt-4 space-y-3">
                {trip.included.map((item) => (
                  <li key={item} className="flex gap-3">
                    <svg viewBox="0 0 20 20" className="mt-0.5 h-5 w-5 shrink-0 text-sky" fill="currentColor" aria-hidden="true">
                      <path d="M8 14.6L3.4 10l1.4-1.4L8 11.8l7.2-7.2 1.4 1.4z" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
              {trip.note && <p className="mt-4 text-sm text-ink/70">{trip.note}</p>}
            </section>
          </div>

          <section aria-labelledby="galerie" className="mt-14">
            <h2 id="galerie" className="text-3xl font-extrabold">En images</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
              {trip.gallery.map((src, k) => (
                <div key={src} className={`torn-photo relative aspect-[4/3] overflow-hidden ${k === 1 ? "md:rotate-1" : k === 2 ? "md:-rotate-1" : ""}`}>
                  <Image src={src} alt={`${trip.title}, photo ${k + 1}`} fill sizes="(min-width: 768px) 30vw, 50vw" className="object-cover" />
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="affiche" className="mt-14">
            <h2 id="affiche" className="text-3xl font-extrabold">L&apos;affiche du voyage</h2>
            <Image src={trip.poster} alt={`Affiche du voyage ${trip.title}`} width={905} height={1280} className="mt-6 w-full max-w-md rounded-xl shadow-xl shadow-ink/15" />
          </section>
        </div>

        <aside className="lg:pt-24">
          <div className="sticky top-24 rounded-3xl bg-white p-6 shadow-xl shadow-ink/10">
            <p className="font-display text-xl font-bold">{trip.datesLabel}</p>
            <p className="text-ink/70">
              {trip.country}, {trip.nights} {trip.nights > 1 ? "nuits" : "nuit"}, départ de Lomé
            </p>
            <p className="price-badge mt-5 px-5 py-3 text-center">
              <span className="block text-sm font-semibold">Tarif par personne</span>
              <span className="font-display text-3xl font-extrabold">{formatFcfa(trip.price)}</span>
            </p>
            <Link href={`/reserver?voyage=${trip.slug}`} className="mt-6 block rounded-full bg-sky px-6 py-3.5 text-center font-semibold text-white hover:bg-sky-deep">
              Réserver ma place
            </Link>
            <a
              href={whatsappLink(`Bonjour, j'ai une question sur le voyage ${trip.title} (${trip.datesLabel.toLowerCase()}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-center gap-2 rounded-full border-2 border-ink/15 px-6 py-3 font-semibold hover:border-[#1fa855]"
            >
              <WhatsAppIcon className="h-5 w-5 text-[#1fa855]" /> Poser une question
            </a>
            <p className="mt-4 text-sm text-ink/60">Paiement par T-Money, Flooz ou carte bancaire.</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
