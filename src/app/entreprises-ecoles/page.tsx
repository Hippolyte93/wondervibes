import type { Metadata } from "next";
import Image from "next/image";
import { ProRequestForm } from "@/components/requests/ProRequestForm";
import { OpenRequestButton, RequestDialog } from "@/components/requests/RequestDialog";
import { getUpcomingTrips } from "@/lib/upcoming";

export const metadata: Metadata = {
  title: "Entreprises et écoles",
  description:
    "Team building, séminaires, voyages de récompense, sorties scolaires : WonderVibes Getaway organise des packages clé en main pour les entreprises et les écoles.",
};

const cta = "mt-8 inline-block rounded-full bg-flame px-7 py-4 text-lg font-semibold text-white hover:bg-[#d94e00]";

const audiences = [
  {
    id: "entreprises",
    title: "Pour les entreprises",
    intro: "Renforcer une équipe, récompenser ses collaborateurs ou réunir tout le monde loin du bureau.",
    photo: { src: "/gallery/accra-akosombo-2.jpg", alt: "Jet ski sur le lac Volta, à Akosombo" },
    packages: [
      { title: "Team building", text: "Une journée ou un week-end d'activités en équipe, au bord de l'eau ou en pleine nature." },
      { title: "Séminaire ou retraite", text: "Un hôtel au calme, une salle de réunion et des moments de détente entre les sessions." },
      { title: "Voyage de récompense", text: "Remerciez vos meilleurs éléments avec une escapade organisée de A à Z." },
      { title: "Sortie de fin d'année", text: "Une parenthèse festive pour clôturer l'année avec tout le personnel." },
    ],
  },
  {
    id: "ecoles",
    title: "Pour les écoles",
    intro: "Des sorties qui complètent les cours, avec un encadrement pensé pour les élèves.",
    photo: { src: "/gallery/safari-valley-2.jpg", alt: "Véhicule de safari dans la savane, à Safari Valley" },
    packages: [
      { title: "Sortie pédagogique", text: "Sites historiques, parcs naturels, visites culturelles : un programme construit avec les enseignants." },
      { title: "Voyage de fin d'année", text: "Un séjour de quelques jours pour finir l'année scolaire sur un beau souvenir." },
      { title: "Excursion nature et culture", text: "Une journée de découverte au Togo ou dans un pays voisin, transport compris." },
    ],
  },
];

const handled = [
  { title: "Transport", text: "Bus, minibus ou vols selon la destination, au départ de Lomé ou de votre établissement." },
  { title: "Hébergement et repas", text: "Des hôtels adaptés à la taille du groupe et des repas prévus à chaque étape." },
  { title: "Activités et encadrement", text: "Les activités sont réservées et notre équipe accompagne le groupe sur place." },
  { title: "Un devis clair", text: "Un prix par participant, avec le détail de ce qui est compris, ajusté à votre budget." },
];

export default async function EntreprisesEcolesPage() {
  // Les destinations proposées viennent du catalogue (Supabase quand il est branché).
  const destinations = (await getUpcomingTrips()).map((t) => ({ title: t.title, country: t.country }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <div className="max-w-3xl">
        <h1 className="text-5xl font-extrabold md:text-6xl">Entreprises et écoles</h1>
        <p className="mt-6 text-lg leading-relaxed text-ink/85">
          Des sorties et des voyages de groupe clé en main, pour vos équipes comme pour vos élèves. Vous nous donnez l&apos;objectif,
          l&apos;effectif et le budget ; nous construisons le package et gérons toute l&apos;organisation.
        </p>
        <OpenRequestButton target="devis" className={cta}>
          Demander un devis
        </OpenRequestButton>
      </div>

      {audiences.map((a, k) => (
        <section key={a.id} id={a.id} className="mt-24 grid items-start gap-10 scroll-mt-24 lg:grid-cols-2" aria-labelledby={`${a.id}-titre`}>
          <div className={`relative aspect-[3/2] w-full ${k % 2 ? "lg:order-2" : ""}`}>
            <div className={`torn-photo absolute inset-0 overflow-hidden shadow-lg ${k % 2 ? "rotate-1" : "-rotate-1"}`}>
              <Image src={a.photo.src} alt={a.photo.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          </div>
          <div>
            <h2 id={`${a.id}-titre`} className="text-4xl font-extrabold">{a.title}</h2>
            <p className="mt-3 text-lg text-ink/75">{a.intro}</p>
            <dl className="mt-8 space-y-6">
              {a.packages.map((p) => (
                <div key={p.title} className="border-l-4 border-sun pl-5">
                  <dt className="text-xl font-bold text-ink">{p.title}</dt>
                  <dd className="mt-1 text-ink/75">{p.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ))}

      <section className="-mx-5 mt-24 bg-sand/60 px-5 py-16 md:rounded-3xl md:px-12" aria-labelledby="inclus">
        <h2 id="inclus" className="text-4xl font-extrabold">Nous prenons tout en charge</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {handled.map((h) => (
            <div key={h.title} className="border-t-4 border-flame pt-5">
              <h3 className="text-xl font-bold text-ink">{h.title}</h3>
              <p className="mt-2 text-ink/75">{h.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-24 rounded-3xl bg-sky px-6 py-12 text-cream md:px-12" aria-labelledby="devis-titre">
        <h2 id="devis-titre" className="text-4xl font-extrabold text-sun!">Un projet pour votre équipe ou vos élèves ?</h2>
        <p className="mt-3 max-w-2xl text-lg text-cream/85">
          Décrivez-le en quelques lignes. Nous revenons vers vous avec une proposition de package et un tarif par participant.
        </p>
        <OpenRequestButton target="devis" className={cta}>
          Demander un devis
        </OpenRequestButton>
      </section>

      <RequestDialog
        id="devis"
        title="Votre sortie de groupe"
        intro="Quatre étapes pour présenter votre projet, et nous construisons le package adapté."
        photo={{ src: "/destinations/ada-treasure-island-2.jpg", alt: "Balade en bateau sur la rivière, à Ada" }}
      >
        <ProRequestForm destinations={destinations} />
      </RequestDialog>
    </div>
  );
}
