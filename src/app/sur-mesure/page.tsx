import type { Metadata } from "next";
import Image from "next/image";
import { CustomTripForm } from "@/components/requests/CustomTripForm";
import { OpenRequestButton, RequestDialog } from "@/components/requests/RequestDialog";
import { getUpcomingTrips } from "@/lib/upcoming";

export const metadata: Metadata = {
  title: "Voyage sur mesure",
  description:
    "En famille, entre amis ou en couple : choisissez vos destinations, WonderVibes Getaway organise tout le voyage, avec ou sans guide.",
};

const cta = "mt-8 inline-block rounded-full bg-flame px-7 py-4 text-lg font-semibold text-white hover:bg-[#d94e00]";

const photos = [
  { src: "/photos/axim/terrasse-ocean.jpg", alt: "Terrasse face à l'océan, à Axim", pos: "top-0 left-0 w-[70%] -rotate-2" },
  { src: "/gallery/cape-town-2.jpg", alt: "Balade en quad dans les dunes de sable blanc, au Cap", pos: "top-[38%] right-0 w-[62%] rotate-2" },
  { src: "/photos/accra-akosombo/piscine-hotel.jpg", alt: "Piscine d'un hôtel entourée de palmiers, à Accra", pos: "bottom-0 left-[6%] w-[52%] -rotate-1" },
];

const audiences = [
  { title: "En famille", text: "Un rythme adapté aux enfants comme aux grands-parents, des hôtels où tout le monde se sent bien." },
  { title: "Entre amis", text: "Activités, sorties et bonnes adresses : on construit le séjour autour de ce que votre bande aime." },
  { title: "En couple", text: "Lune de miel, anniversaire ou simple escapade : un voyage intime, sans rien à organiser." },
];

const formulas = [
  {
    title: "Avec guide",
    text: "Un guide WonderVibes voyage avec vous, du départ au retour.",
    points: [
      "Visites et activités accompagnées",
      "Un interlocuteur sur place pour chaque imprévu",
      "Idéal pour une première fois dans le pays",
    ],
    tone: "bg-sky text-cream",
  },
  {
    title: "Sans guide",
    text: "Vous voyagez à votre rythme, en toute liberté.",
    points: [
      "Transport, hébergement et activités réservés à l'avance",
      "Un programme détaillé jour par jour",
      "Notre équipe reste joignable sur WhatsApp pendant le séjour",
    ],
    tone: "bg-sand text-ink",
  },
];

const steps = [
  { title: "Vous nous décrivez votre projet", text: "Qui part, quand, où et ce qui vous fait envie, via le formulaire ci-dessous." },
  { title: "Nous construisons votre programme", text: "Itinéraire, hôtels, activités et devis détaillé, que l'on ajuste ensemble." },
  { title: "Vous partez, on s'occupe du reste", text: "Une fois le programme validé, nous réservons tout. Vous n'avez plus qu'à faire vos valises." },
];

export default async function SurMesurePage() {
  const destinations = (await getUpcomingTrips()).map((t) => ({ title: t.title, country: t.country, photo: t.ambiance[0]?.src ?? t.cover }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-5xl font-extrabold md:text-6xl">Votre voyage, rien que pour vous</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/85">
            En famille, entre amis ou en couple, vivez une expérience unique et personnalisée. Choisissez vos destinations ou
            laissez-vous guider par nos propositions : nous nous occupons de toute la planification.
          </p>
          <OpenRequestButton target="demande" className={cta}>
            Personnaliser mon voyage
          </OpenRequestButton>
        </div>
        <div className="relative h-80 md:h-[26rem]">
          {photos.map((p) => (
            <div key={p.src} className={`torn-photo absolute aspect-[3/2] overflow-hidden shadow-lg ${p.pos}`}>
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 30vw, 70vw" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <section className="mt-24" aria-labelledby="pour-qui">
        <h2 id="pour-qui" className="text-4xl font-extrabold">Pour les petits groupes</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {audiences.map((a) => (
            <div key={a.title} className="border-t-4 border-sun pt-5">
              <h3 className="text-xl font-bold text-ink">{a.title}</h3>
              <p className="mt-2 text-ink/75">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-24" aria-labelledby="formules">
        <h2 id="formules" className="text-4xl font-extrabold">Avec ou sans guide, à vous de choisir</h2>
        <p className="mt-3 max-w-2xl text-lg text-ink/75">
          Dans les deux cas, nous planifions tout le voyage : transport, hébergement, activités et devis clair par personne.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {formulas.map((f) => (
            <div key={f.title} className={`rounded-3xl p-8 md:p-10 ${f.tone}`}>
              <h3 className={`text-3xl font-extrabold ${f.tone.includes("bg-sky") ? "text-sun!" : "text-sky"}`}>{f.title}</h3>
              <p className="mt-2 text-lg opacity-90">{f.text}</p>
              <ul className="mt-6 space-y-3">
                {f.points.map((p) => (
                  <li key={p} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-flame" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-24" aria-labelledby="etapes">
        <h2 id="etapes" className="text-4xl font-extrabold">Comment ça se passe</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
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
      </section>

      <section className="mt-24 rounded-3xl bg-sky px-6 py-12 text-cream md:px-12" aria-labelledby="demande-titre">
        <h2 id="demande-titre" className="text-4xl font-extrabold text-sun!">Parlez-nous de votre voyage</h2>
        <p className="mt-3 max-w-2xl text-lg text-cream/85">
          Quelques informations suffisent pour commencer. Nous vous recontactons pour affiner le programme et vous envoyer un devis.
        </p>
        <OpenRequestButton target="demande" className={cta}>
          Personnaliser mon voyage
        </OpenRequestButton>
      </section>

      <RequestDialog
        id="demande"
        title="Votre voyage"
        intro="Quatre petites étapes, et notre équipe construit le programme pour vous."
        photo={{ src: "/gallery/cape-town-3.jpg", alt: "Deux voyageuses dans les rues colorées de Bo-Kaap, au Cap" }}
      >
        <CustomTripForm destinations={destinations} />
      </RequestDialog>
    </div>
  );
}
