import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { TripTag } from "@/components/TripCard";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { isBookable, nightsLabel, sessionLabel, sessionNights, sessionPrice, trips } from "@/lib/trips";
import { getUpcomingTrip } from "@/lib/upcoming";
import { formatFcfa, whatsappLink } from "@/lib/site";

export function generateStaticParams() {
  return trips.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/voyages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const trip = trips.find((t) => t.slug === slug);
  if (!trip) return {};
  return { title: `${trip.title}, ${trip.country}`, description: trip.pitch, openGraph: { images: [trip.poster] } };
}

export default async function TripPage({ params }: PageProps<"/voyages/[slug]">) {
  const { slug } = await params;
  const trip = await getUpcomingTrip(slug);
  if (!trip) notFound();
  const dates = trip.upcoming;
  const unsplash = trip.ambiance.filter((p) => p.creditUrl);

  return (
    <article>
      <div className="mx-auto max-w-6xl px-5 pt-6">
        <div className="torn-photo relative h-[50vh] min-h-64 max-h-[34rem] overflow-hidden">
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

          {trip.ambiance.length > 0 && (
            <section aria-labelledby="ambiance" className="mt-14">
              <h2 id="ambiance" className="text-3xl font-extrabold">L&apos;ambiance de la destination</h2>
              <Gallery
                className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3"
                photos={trip.ambiance.map((p, k) => ({
                  ...p,
                  alt: p.alt || `${trip.title}, photo d'ambiance ${k + 1}`,
                  // Photos en hauteur (téléphone) : vignettes verticales. Une photo en largeur en tête prend deux colonnes.
                  thumbClass: p.height > p.width ? "aspect-[4/5]" : k === 0 ? "col-span-2 aspect-[16/10] sm:aspect-auto sm:min-h-64" : "aspect-[4/5]",
                }))}
              />
              {unsplash.length > 0 && (
                <p className="mt-3 text-sm text-ink/60">
                  Photos d&apos;illustration :{" "}
                  {unsplash.map((p, k) => (
                    <span key={p.src}>
                      {k > 0 && ", "}
                      <a href={p.creditUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                        {p.credit}
                      </a>
                    </span>
                  ))}{" "}
                  sur Unsplash.
                </p>
              )}
            </section>
          )}

          <section aria-labelledby="galerie" className="mt-14">
            <h2 id="galerie" className="text-3xl font-extrabold">Le séjour en images</h2>
            <Gallery
              className="mt-6 grid gap-5 sm:grid-cols-2"
              photos={[
                { src: trip.cover, alt: `${trip.title}, ${trip.country}`, width: 1600, height: 770, thumbClass: "aspect-[2/1] sm:col-span-2" },
                ...trip.gallery.map((src, k) => ({ src, alt: `${trip.title}, photo ${k + 1}`, width: 900, height: 1200, thumbClass: "aspect-square", position: "50% 30%" })),
                ...(trip.poster !== trip.cover
                  ? [{ src: trip.poster, alt: `Affiche du voyage ${trip.title}`, width: 905, height: 1280, thumbClass: "aspect-[905/1280]", contain: true }]
                  : []),
              ]}
            />
          </section>
        </div>

        <aside className="lg:pt-24">
          <div className="sticky top-24 rounded-3xl bg-white p-6 shadow-xl shadow-ink/10">
            <h2 className="font-display text-2xl font-extrabold">
              {dates.length > 1 ? "Prochains départs" : dates.length ? "Prochain départ" : "Nouvelles dates bientôt"}
            </h2>
            <p className="text-ink/70">{trip.country}, départ de Lomé</p>
            {dates.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {dates.map((s) => {
                  const open = isBookable(s);
                  return (
                    <li key={s.id} className={`rounded-2xl border-2 p-4 ${open ? "border-ink/10" : "border-ink/5 bg-ink/[0.03]"}`}>
                      <p className="font-semibold">{sessionLabel(s)}</p>
                      <p className="text-sm text-ink/65">
                        {nightsLabel(sessionNights(s))}
                        {open && s.seatsLeft !== undefined && s.seatsLeft <= 5 && `, plus que ${s.seatsLeft} ${s.seatsLeft > 1 ? "places" : "place"}`}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="price-badge px-3 py-1 font-display text-lg font-extrabold">{formatFcfa(sessionPrice(trip, s))}</span>
                        {open ? (
                          <Link
                            href={`/reserver?voyage=${trip.slug}&date=${s.id}`}
                            className="rounded-full bg-sky px-5 py-2 font-semibold text-white hover:bg-sky-deep"
                            aria-label={`Réserver, ${sessionLabel(s)}`}
                          >
                            Réserver
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink/50">Complet</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-4 text-ink/80">Écrivez-nous pour être prévenu dès que les prochaines dates seront fixées.</p>
            )}
            <p className="mt-3 text-sm text-ink/60">Tarif par personne.</p>
            <a
              href={whatsappLink(`Bonjour, j'ai une question sur le voyage ${trip.title}.`)}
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
