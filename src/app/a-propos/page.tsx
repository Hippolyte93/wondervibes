import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { groupPhotos, travelerPhotos } from "@/lib/photos";

export const metadata: Metadata = {
  title: "À propos",
  description: "WonderVibes Getaway, agence de voyages en groupe basée à Lomé : nos promesses et les souvenirs de nos voyageurs.",
};

const promises = [
  { title: "Tout est organisé", text: "Transport, hébergement, petits déjeuners et activités sont réservés avant le départ." },
  { title: "Une assistance sur place", text: "Un membre de l'équipe vous accompagne et reste joignable pendant tout le séjour." },
  { title: "Des prix clairs", text: "Le tarif affiché est par personne, avec la liste de ce qui est compris. Les suppléments sont indiqués." },
];

// Emplacements des trois photos de groupe du haut de page.
const collage = ["left-0 top-0 w-[48%] -rotate-3", "right-0 top-[8%] w-[48%] rotate-2", "bottom-0 left-[24%] z-10 w-[46%] rotate-1"];

export default function AProposPage() {
  const [solo, ...wall] = travelerPhotos;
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
        <div className="relative mx-auto aspect-square w-full max-w-lg">
          {groupPhotos.map((p, k) => (
            <div key={p.src} className={`torn-photo absolute aspect-[3/4] overflow-hidden shadow-xl ${collage[k]}`}>
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover" priority={k === 0} />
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
      </section>

      <section className="mt-24" aria-labelledby="voyageurs">
        <h2 id="voyageurs" className="text-4xl font-extrabold">Ils sont partis avec nous</h2>
        <p className="mt-3 max-w-2xl text-lg text-ink/75">
          Quelques souvenirs de nos derniers groupes, au Ghana, en Côte d&apos;Ivoire, au Sénégal, à Zanzibar et en Afrique du Sud.
        </p>
        <div className="mt-10 columns-2 gap-5 md:columns-3">
          {wall.map((p, k) => (
            <figure
              key={p.src}
              className={`mb-6 break-inside-avoid bg-white p-2.5 pb-3 shadow-lg shadow-ink/10 ${k % 3 === 0 ? "-rotate-1" : k % 3 === 1 ? "rotate-1" : ""}`}
            >
              <Image src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="(min-width: 768px) 360px, 45vw" className="h-auto w-full" />
              <figcaption className="mt-2 px-1 font-script text-lg text-ink/80">{p.place}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="mt-20 grid items-center gap-10 rounded-[2rem] bg-sand/70 p-6 md:grid-cols-[2fr_3fr] md:p-10" aria-labelledby="solo">
        <div className="torn-photo relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden shadow-xl">
          <Image src={solo.src} alt={solo.alt} fill sizes="(min-width: 768px) 384px, 90vw" className="object-cover" />
        </div>
        <div>
          <h2 id="solo" className="text-4xl font-extrabold">Venir en solo, repartir avec un groupe d&apos;amis</h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink/80">
            Beaucoup de nos voyageurs s&apos;inscrivent seuls. Sur place, ils partagent les activités et les repas avec le
            groupe, et notre équipe reste joignable du départ de Lomé jusqu&apos;au retour.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/voyages" className="inline-block rounded-full bg-sky px-6 py-3 font-semibold text-white hover:bg-sky-deep">
              Voir les prochains voyages
            </Link>
            <Link href="/contact" className="inline-block rounded-full border-2 border-ink/15 px-6 py-3 font-semibold text-ink hover:border-ink">
              Nous contacter
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
