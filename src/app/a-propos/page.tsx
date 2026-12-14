import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { trips } from "@/lib/trips";

export const metadata: Metadata = { title: "À propos" };

const promises = [
  { title: "Tout est organisé", text: "Transport, hébergement, petits déjeuners et activités sont réservés avant le départ." },
  { title: "Une assistance sur place", text: "Un membre de l'équipe vous accompagne et reste joignable pendant tout le séjour." },
  { title: "Des prix clairs", text: "Le tarif affiché est par personne, avec la liste de ce qui est compris. Les suppléments sont indiqués." },
];

export default function AProposPage() {
  const collage = trips.slice(0, 3);
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <h1 className="text-5xl font-extrabold md:text-6xl">Voyager ensemble, depuis Lomé</h1>
          <div className="mt-6 max-w-xl space-y-4 text-lg leading-relaxed text-ink/85">
            <p>
              WonderVibes Getaway est une agence de voyages basée à Lomé. Nous organisons des escapades en groupe, d&apos;un
              week-end au Ghana à une semaine à Cape Town, pour celles et ceux qui veulent découvrir sans passer des heures
              à tout organiser.
            </p>
            <p>
              Chaque voyage est pensé comme une parenthèse : de beaux hôtels, des activités qui changent du quotidien et une
              équipe présente du départ au retour.
            </p>
          </div>
        </div>
        <div className="relative h-96">
          {collage.map((t, k) => (
            <div
              key={t.slug}
              className="torn-photo absolute aspect-[33/16] w-3/4 overflow-hidden shadow-lg"
              style={{ top: `${k * 30}%`, left: `${[0, 25, 8][k]}%`, rotate: `${[-2, 2, -1][k]}deg` }}
            >
              <Image src={t.cover} alt={t.title} fill sizes="40vw" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <section className="mt-24" aria-labelledby="promesses">
        <h2 id="promesses" className="text-4xl font-extrabold">Ce que nous vous promettons</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {promises.map((p) => (
            <div key={p.title} className="border-t-4 border-sun pt-5">
              <h3 className="text-xl font-bold text-ink">{p.title}</h3>
              <p className="mt-2 text-ink/75">{p.text}</p>
            </div>
          ))}
        </div>
        <Link href="/voyages" className="mt-12 inline-block rounded-full bg-sky px-6 py-3 font-semibold text-white hover:bg-sky-deep">
          Voir les prochains voyages
        </Link>
      </section>
    </div>
  );
}
