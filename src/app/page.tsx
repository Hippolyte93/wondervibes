import Image from "next/image";
import Link from "next/link";
import { JourneyHero } from "@/components/home/JourneyHero";
import { TripCard } from "@/components/TripCard";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { departureSummary } from "@/lib/trips";
import { getUpcomingTrips } from "@/lib/upcoming";
import { whatsappLink } from "@/lib/site";

const steps = [
  { title: "Choisissez votre voyage", text: "Dates, programme et prix sont affichés pour chaque départ." },
  { title: "Réservez votre place", text: "Indiquez le nombre de voyageurs et vos coordonnées, en deux minutes." },
  { title: "Payez par Mobile Money", text: "T-Money, Flooz ou carte bancaire. Vous recevez la confirmation de votre place." },
];

const offers = [
  {
    href: "/sur-mesure",
    photo: "/gallery/axim-3.jpg",
    title: "Un voyage sur mesure",
    text: "En famille, entre amis ou en couple : vous choisissez les destinations, nous planifions tout, avec ou sans guide.",
    cta: "Composer mon voyage",
  },
  {
    href: "/entreprises-ecoles",
    photo: "/gallery/accra-akosombo-2.jpg",
    title: "Entreprises et écoles",
    text: "Team building, séminaires, voyages de récompense ou sorties scolaires : des packages clé en main pour vos groupes.",
    cta: "Découvrir les packages",
  },
];

export default async function Home() {
  const upcoming = await getUpcomingTrips();
  // Déjà triés par date de départ : on garde les 3 prochains (les voyages sans date passent en dernier).
  const nextTrips = upcoming.slice(0, 3);
  const departures = Object.fromEntries(upcoming.map((t) => [t.slug, departureSummary(t)]));
  return (
    <>
      <JourneyHero departures={departures} />

      <section className="mx-auto max-w-6xl px-5 pt-24" aria-labelledby="departs">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="departs" className="text-4xl font-extrabold md:text-5xl">Prochains départs</h2>
          <Link href="/voyages" className="font-semibold text-sky underline underline-offset-4">Tous les voyages</Link>
        </div>
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {nextTrips.map((trip) => (
            <TripCard key={trip.slug} trip={trip} />
          ))}
        </div>
        {upcoming.length > nextTrips.length && (
          <div className="mt-14 text-center">
            <Link href="/voyages" className="inline-block rounded-full bg-ink px-7 py-3 font-semibold text-cream hover:bg-sky">
              Voir les {upcoming.length} voyages
            </Link>
          </div>
        )}
      </section>

      <section className="mt-28 bg-sand/60 py-20" aria-labelledby="comment">
        <div className="mx-auto max-w-6xl px-5">
          <h2 id="comment" className="text-4xl font-extrabold md:text-5xl">Réserver en trois étapes</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((s, k) => (
              <li key={s.title} className="flex gap-4">
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sun font-display text-xl font-extrabold">
                  {k + 1}
                </span>
                <div>
                  <h3 className="text-xl font-bold text-ink">{s.title}</h3>
                  <p className="mt-1 text-ink/75">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-5" aria-labelledby="autrement">
        <h2 id="autrement" className="text-4xl font-extrabold md:text-5xl">Voyager autrement avec nous</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {offers.map((o) => (
            <Link key={o.href} href={o.href} className="group block">
              <div className="torn-photo relative aspect-[16/9] overflow-hidden shadow-lg">
                <Image src={o.photo} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-ink group-hover:text-sky">{o.title}</h3>
              <p className="mt-2 max-w-md text-ink/75">{o.text}</p>
              <span className="mt-3 inline-block font-semibold text-sky underline underline-offset-4">{o.cta}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 grid max-w-6xl gap-10 px-5 md:grid-cols-2" aria-label="Nous suivre et nous écrire">
        <div className="rounded-3xl bg-ink p-8 text-cream md:p-10">
          <h2 className="text-3xl font-extrabold text-sun">Les voyages en vidéo</h2>
          <p className="mt-3 max-w-sm text-cream/80">
            Ambiance, coulisses et souvenirs des derniers groupes sur TikTok et Instagram.
          </p>
          <Link href="/reseaux" className="mt-6 inline-block rounded-full bg-cream px-6 py-3 font-semibold text-ink hover:bg-sun">
            Voir nos vidéos
          </Link>
        </div>
        <div className="rounded-3xl border-2 border-ink/10 p-8 md:p-10">
          <h2 className="text-3xl font-extrabold">Une question avant de partir ?</h2>
          <p className="mt-3 max-w-sm text-ink/75">
            Écrivez-nous sur WhatsApp, on vous répond rapidement pour les places, les paiements ou le programme.
          </p>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]"
          >
            <WhatsAppIcon className="h-5 w-5" /> Écrire sur WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
