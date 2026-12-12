import Link from "next/link";
import { JourneyHero } from "@/components/home/JourneyHero";
import { TripCard } from "@/components/TripCard";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { trips } from "@/lib/trips";
import { site, whatsappLink } from "@/lib/site";

const steps = [
  { title: "Choisissez votre voyage", text: "Dates, programme et prix sont affichés pour chaque départ." },
  { title: "Réservez votre place", text: "Indiquez le nombre de voyageurs et vos coordonnées, en deux minutes." },
  { title: "Payez par Mobile Money", text: "T-Money, Flooz ou carte bancaire. Vous recevez la confirmation de votre place." },
];

export default function Home() {
  const upcoming = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return (
    <>
      <JourneyHero />

      <section className="mx-auto max-w-6xl px-5 pt-24" aria-labelledby="departs">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="departs" className="text-4xl font-extrabold md:text-5xl">Prochains départs</h2>
          <Link href="/voyages" className="font-semibold text-sky underline underline-offset-4">Tous les voyages</Link>
        </div>
        <div className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {upcoming.map((trip) => (
            <TripCard key={trip.slug} trip={trip} />
          ))}
        </div>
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

      <section className="mx-auto mt-24 grid max-w-6xl gap-10 px-5 md:grid-cols-2" aria-label="Nous suivre et nous écrire">
        <div className="rounded-3xl bg-ink p-8 text-cream md:p-10">
          <h2 className="text-3xl font-extrabold text-sun">Les voyages en vidéo</h2>
          <p className="mt-3 max-w-sm text-cream/80">
            Ambiance, coulisses et souvenirs des derniers groupes sur notre TikTok @{site.tiktokHandle}.
          </p>
          <Link href="/tiktok" className="mt-6 inline-block rounded-full bg-cream px-6 py-3 font-semibold text-ink hover:bg-sun">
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
