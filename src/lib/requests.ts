// Demandes de devis : voyages sur mesure (petits groupes) et sorties entreprises / écoles.
// Fichier partagé entre le navigateur (formulaires) et le serveur (validation de l'API).

export type RequestKind = "sur-mesure" | "entreprise-ecole";

type Option = { value: string; label: string };

export const groupTypes: Option[] = [
  { value: "famille", label: "En famille" },
  { value: "amis", label: "Entre amis" },
  { value: "couple", label: "En couple" },
  { value: "autre", label: "Autre petit groupe" },
];

export const guideOptions: Option[] = [
  { value: "avec-guide", label: "Avec guide" },
  { value: "sans-guide", label: "Sans guide" },
  { value: "a-voir", label: "Je ne sais pas encore" },
];

export const budgetRanges: Option[] = [
  { value: "moins-150k", label: "Moins de 150 000 FCFA par personne" },
  { value: "150-400k", label: "150 000 à 400 000 FCFA par personne" },
  { value: "400-800k", label: "400 000 à 800 000 FCFA par personne" },
  { value: "plus-800k", label: "Plus de 800 000 FCFA par personne" },
  { value: "a-definir", label: "À définir ensemble" },
];

export const durations: Option[] = [
  { value: "journee", label: "Une journée" },
  { value: "week-end", label: "Un week-end" },
  { value: "3-5-jours", label: "3 à 5 jours" },
  { value: "semaine", label: "Une semaine ou plus" },
];

export const orgTypes: Option[] = [
  { value: "entreprise", label: "Une entreprise" },
  { value: "ecole", label: "Une école" },
];

export const proActivities: Record<string, Option[]> = {
  entreprise: [
    { value: "team-building", label: "Team building" },
    { value: "seminaire", label: "Séminaire ou retraite d'équipe" },
    { value: "incentive", label: "Voyage de récompense" },
    { value: "fin-annee", label: "Sortie de fin d'année" },
    { value: "autre", label: "Autre projet" },
  ],
  ecole: [
    { value: "pedagogique", label: "Sortie pédagogique" },
    { value: "fin-annee", label: "Voyage de fin d'année" },
    { value: "decouverte", label: "Excursion nature et culture" },
    { value: "autre", label: "Autre projet" },
  ],
};

export const SMALL_GROUP_MAX = 20;
export const PRO_GROUP_MAX = 2000;

export function labelOf(options: Option[], value: string) {
  return options.find((o) => o.value === value)?.label ?? value;
}

/** Texte prêt à envoyer sur WhatsApp, construit à partir des champs du formulaire. */
export function requestSummary(kind: RequestKind, d: Record<string, string>, reference?: string) {
  const ref = reference ? ` (réf. ${reference})` : "";
  const lines =
    kind === "sur-mesure"
      ? [
          `Bonjour WonderVibes Getaway, je souhaite un voyage sur mesure${ref}.`,
          `Nom : ${d.name}`,
          `Groupe : ${labelOf(groupTypes, d.groupType)}, ${d.people} personne(s)`,
          d.destinations && `Destinations : ${d.destinations}`,
          d.period && `Période : ${d.period}`,
          d.duration && `Durée : ${labelOf(durations, d.duration)}`,
          `Formule : ${labelOf(guideOptions, d.guide)}`,
          d.budget && `Budget : ${labelOf(budgetRanges, d.budget)}`,
          d.message && `Nos envies : ${d.message}`,
        ]
      : [
          `Bonjour WonderVibes Getaway, je souhaite un devis pour ${labelOf(orgTypes, d.orgType).toLowerCase()}${ref}.`,
          `Structure : ${d.orgName}`,
          `Contact : ${d.name}${d.role ? `, ${d.role}` : ""}`,
          `Activité : ${labelOf(proActivities[d.orgType] ?? [], d.activity)}`,
          `Participants : environ ${d.people}`,
          d.period && `Période : ${d.period}`,
          d.duration && `Durée : ${labelOf(durations, d.duration)}`,
          d.destinations && `Destination ou idée : ${d.destinations}`,
          d.message && `Précisions : ${d.message}`,
        ];
  return lines.filter(Boolean).join("\n");
}
