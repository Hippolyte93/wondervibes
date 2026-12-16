import Image from "next/image";
import Link from "next/link";
import { JourneyHero } from "@/components/home/JourneyHero";
import { TripCard } from "@/components/TripCard";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { departureSummary } from "@/lib/trips";
import { getUpcomingTrips } from "@/lib/upcoming";
import { InstagramLogo, InstagramProfileEmbed, TikTokLogo, TikTokProfileEmbed } from "@/components/SocialEmbeds";
import { site, whatsappLink } from "@/lib/site";

const steps = [
  { title: "Choisissez votre voyage", text: "Dates, programme et prix sont affichés pour chaque départ." },
  { title: "Réservez votre place", text: "Indiquez le nombre de voyageurs et vos coordonnées, en deux minutes." },
  { title: "Payez par Mobile Money", text: "T-Money, Flooz ou carte bancaire. Vous recevez la confirmation de votre place." },
];

const offers = [
  {
    href: "/sur-mesure",
    photo: "/photos/axim/terrasse-ocean.jpg",
    title: "Un voyage sur mesure",
    text: "En famille, entre amis ou en couple : vous choisissez les destinations, nous planifions tout, avec ou sans guide.",
    cta: "Personnaliser mon voyage",
  },
  {
    href: "/entreprises-ecoles",
    photo: "/gallery/accra-akosombo-2.jpg",
    title: "Entreprises et écoles",
    text: "Team building, séminaires, voyages de récompense ou sorties scolaires : des packages clé en main pour vos groupes.",
    cta: "Découvrir les packages",
  },
];

/** Une carte blanche par réseau : en-tête cliquable, puis le profil intégré. */
function SocialPanel({ name, handle, href, badge, logo, children }: {
  name: string;
  handle: string;
  href: string;
  badge: string;
  logo: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]">
      <a href={href} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 border-b border-ink/10 px-5 py-4">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${badge}`}>{logo}</span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-extrabold leading-tight">{name}</span>
          <span className="block truncate text-sm text-ink/60">@{handle}</span>
        </span>
        <span className="ml-auto shrink-0 rounded-full border border-ink/15 px-4 py-1.5 text-sm font-semibold transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-cream">
          S&apos;abonner
        </span>
      </a>
      <div className="flex flex-1 items-center justify-center p-2 sm:p-5">{children}</div>
    </div>
  );
}

export default async function Home() {
  const upcoming = await getUpcomingTrips();
  // Déjà triés par date de départ : on garde les 3 prochains (les voyages sans date passent en dernier).
  const nextTrips = upcoming.slice(0, 3);
  const heroTrips = upcoming.map((t) => ({ slug: t.slug, title: t.title, country: t.country, price: t.price, next: departureSummary(t) }));
  return (
    <>
      <JourneyHero trips={heroTrips} />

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
              Plus de destinations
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

      <section id="reseaux" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-3 sm:px-5" aria-labelledby="reseaux-titre">
        <div className="rounded-[2rem] bg-ink px-3 py-10 text-cream sm:px-8 md:px-10 md:py-14">
          <div className="px-2 sm:px-0">
            <h2 id="reseaux-titre" className="font-script! text-5xl font-normal tracking-normal text-sun! md:text-6xl">Suivez l&apos;aventure</h2>
            <p className="mt-4 max-w-lg text-lg text-cream/80">
              Ambiances, coulisses et souvenirs des derniers groupes : retrouvez-nous sur TikTok et Instagram.
            </p>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <SocialPanel name="TikTok" handle={site.tiktokHandle} href={site.tiktokUrl} badge="bg-black" logo={<TikTokLogo className="h-5 w-5" />}>
              <TikTokProfileEmbed />
            </SocialPanel>
            <SocialPanel
              name="Instagram"
              handle={site.instagramHandle}
              href={site.instagramUrl}
              badge="bg-linear-to-br from-sun via-flame to-[#d62976]"
              logo={<InstagramLogo className="h-5 w-5" />}
            >
              <InstagramProfileEmbed />
            </SocialPanel>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-6xl px-5" aria-labelledby="question">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border-2 border-ink/10 p-8 md:flex-row md:items-center md:p-10">
          <div>
            <h2 id="question" className="text-3xl font-extrabold">Une question avant de partir ?</h2>
            <p className="mt-3 max-w-lg text-ink/75">
              Écrivez-nous sur WhatsApp, on vous répond rapidement pour les places, les paiements ou le programme.
            </p>
          </div>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]"
          >
            <WhatsAppIcon className="h-5 w-5" /> Écrire sur WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
