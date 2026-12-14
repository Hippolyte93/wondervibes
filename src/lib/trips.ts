// Données des voyages, reprises des affiches WonderVibes Getaway.
// Plus tard, elles pourront venir de la table `trips` de Supabase (voir supabase/schema.sql).

export type Trip = {
  slug: string;
  title: string;
  country: string;
  /** Prix de base en FCFA par personne (une date peut avoir son propre prix). */
  price: number;
  /** Les dates de départ du voyage : un même voyage peut être proposé plusieurs fois dans l'année. */
  sessions: TripSession[];
  pitch: string;
  included: string[];
  programme: string[];
  note?: string;
  poster: string;
  cover: string;
  gallery: string[];
  coords: { lat: number; lon: number };
  /** Photos d'ambiance de la destination (Unsplash, licence libre). */
  ambiance: Photo[];
};

export type SessionStatus = "open" | "full" | "cancelled";

/** Une date de départ d'un voyage. */
export type TripSession = {
  /** Identifiant stable, repris dans bookings.session_id. Ici : « <slug>-<AAAA-MM-JJ> ». */
  id: string;
  startDate: string; // AAAA-MM-JJ
  endDate: string; // AAAA-MM-JJ
  /** Prix en FCFA par personne pour cette date ; absent = prix de base du voyage. */
  price?: number;
  /** Nombre total de places ; absent = sans limite. */
  seats?: number;
  /** Places restantes, calculées à partir des réservations (fourni par le catalogue Supabase). */
  seatsLeft?: number;
  /** Absent = "open". */
  status?: SessionStatus;
};

export type Photo = { src: string; alt: string; width: number; height: number; credit: string; creditUrl: string };

const img = (slug: string) => ({
  poster: `/posters/${slug}.jpg`,
  cover: `/covers/${slug}.jpg`,
  gallery: [1, 2, 3].map((n) => `/gallery/${slug}-${n}.jpg`),
});

export const departure = { name: "Lomé", coords: { lat: 6.13, lon: 1.22 } };

export const trips: Trip[] = [
  {
    slug: "safari-valley",
    title: "Safari Valley",
    country: "Ghana",
    sessions: [
      { id: "safari-valley-2027-01-08", startDate: "2027-01-08", endDate: "2027-01-10" },
    ],
    price: 250_000,
    pitch:
      "Un week-end de pure détente dans l'un des complexes les plus luxueux du Ghana. Une aventure entre safari, cascades, activités récréatives, visites guidées et repos.",
    included: [
      "Le déplacement aller-retour depuis Lomé",
      "Deux nuitées à Safari Valley",
      "Les petits déjeuners",
      "L'accès à la piscine",
      "Une assistance durant tout le séjour",
    ],
    programme: [
      "Safari dans trois parcs animaliers",
      "Golf, badminton et volley",
      "Visite des chutes d'Asenema",
      "Visite guidée du complexe",
    ],
    ...img("safari-valley"),
    ambiance: [
      { src: "/destinations/safari-valley-1.jpg", alt: "Zèbres au coucher du soleil", width: 1400, height: 933, credit: "Edmund Loh", creditUrl: "https://unsplash.com/photos/gloMjPyIzWo" },
      { src: "/destinations/safari-valley-2.jpg", alt: "Cascade dans la forêt ghanéenne", width: 1400, height: 933, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/photos/ZvxWuHQ7VKA" },
      { src: "/destinations/safari-valley-3.jpg", alt: "Troupeau de zèbres dans la savane", width: 1400, height: 933, credit: "Hendrik Cornelissen", creditUrl: "https://unsplash.com/photos/qs4E9t0hJc0" },
    ],
    coords: { lat: 6.25, lon: 0.0 },
  },
  {
    slug: "ada-treasure-island",
    title: "Ada × Treasure Island",
    country: "Ghana",
    sessions: [
      { id: "ada-treasure-island-2027-01-16", startDate: "2027-01-16", endDate: "2027-01-17" },
      // EXEMPLE à confirmer : deuxième date ajoutée pour montrer les départs multiples.
      { id: "ada-treasure-island-2027-03-20", startDate: "2027-03-20", endDate: "2027-03-21" },
    ],
    price: 95_000,
    pitch:
      "Deux jours pour s'évader, respirer et profiter autrement : les paysages paisibles d'Ada, la détente au bord de l'eau et un day trip à Treasure Island.",
    included: [
      "Le déplacement aller-retour depuis Lomé",
      "Une nuitée à Ada",
      "Le petit déjeuner",
      "Une assistance durant tout le séjour",
    ],
    programme: [
      "Day trip à Treasure Island",
      "Accès à la piscine et aux activités récréatives",
      "Balade en bateau",
      "Visite d'un parc animalier",
      "Jetski (en supplément)",
    ],
    note: "Le jetski est proposé avec des frais supplémentaires.",
    ...img("ada-treasure-island"),
    ambiance: [
      { src: "/destinations/ada-treasure-island-1.jpg", alt: "Cabanes sur pilotis au bord de l'eau", width: 933, height: 1400, credit: "Oswald Elsaboath", creditUrl: "https://unsplash.com/photos/nVIiAADLSCM" },
      { src: "/destinations/ada-treasure-island-2.jpg", alt: "Balade en bateau sur la rivière", width: 933, height: 1400, credit: "Oswald Elsaboath", creditUrl: "https://unsplash.com/photos/_ywxFPS0kq4" },
      { src: "/destinations/ada-treasure-island-3.jpg", alt: "Palmiers au bord de l'estuaire", width: 1400, height: 1050, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/photos/qF2yJYOqDYA" },
    ],
    coords: { lat: 5.78, lon: 0.63 },
  },
  {
    slug: "accra-akosombo",
    title: "Accra × Akosombo",
    country: "Ghana",
    sessions: [
      { id: "accra-akosombo-2027-01-29", startDate: "2027-01-29", endDate: "2027-01-31" },
      // EXEMPLE à confirmer : deuxième date ajoutée pour montrer les départs multiples.
      { id: "accra-akosombo-2027-04-23", startDate: "2027-04-23", endDate: "2027-04-25" },
    ],
    price: 150_000,
    pitch:
      "Accra pour son énergie, Akosombo pour sa sérénité. Deux escales, de belles découvertes et une nouvelle façon de profiter du Ghana.",
    included: [
      "Le déplacement aller-retour depuis Lomé",
      "Deux nuitées à Accra",
      "Les petits déjeuners",
      "Une assistance durant tout le séjour",
    ],
    programme: [
      "Day trip à Akosombo",
      "Kayak à Senchi",
      "Balade en bateau",
      "Visite de sites touristiques",
      "Accra by night",
    ],
    ...img("accra-akosombo"),
    ambiance: [
      { src: "/destinations/accra-akosombo-1.jpg", alt: "La Porte de l'Étoile noire, Accra", width: 1400, height: 986, credit: "Ifeoluwa B.", creditUrl: "https://unsplash.com/photos/-CgUhaShACE" },
      { src: "/destinations/accra-akosombo-2.jpg", alt: "Village au bord du lac, au pied des collines", width: 1400, height: 933, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/s/photos/akosombo" },
      { src: "/destinations/accra-akosombo-3.jpg", alt: "Mémorial Kwame Nkrumah, Accra", width: 933, height: 1400, credit: "Nana Kwandoh", creditUrl: "https://unsplash.com/photos/PdVOmgYoMfU" },
    ],
    coords: { lat: 5.6, lon: -0.19 },
  },
  {
    slug: "cape-town",
    title: "Cape Town",
    country: "Afrique du Sud",
    sessions: [
      { id: "cape-town-2027-04-06", startDate: "2027-04-06", endDate: "2027-04-14" },
    ],
    price: 1_500_000,
    pitch:
      "Là où les horizons inspirent. Entre océan, montagnes majestueuses et adresses pleines de charme, une ville qui ne ressemble à aucune autre.",
    included: [
      "Le billet d'avion aller-retour",
      "L'hébergement en hôtel 4 étoiles",
      "Les frais de visa",
      "Les frais d'assurance",
      "Les petits déjeuners",
      "Un guide et une assistance durant le séjour",
    ],
    programme: [
      "Tours dans les vignobles",
      "Téléphérique de Table Mountain",
      "Kayak avec les dauphins",
      "Balade en quad dans les dunes",
      "Visite de sites touristiques",
    ],
    ...img("cape-town"),
    ambiance: [
      { src: "/destinations/cape-town-1.jpg", alt: "Camps Bay au coucher du soleil", width: 1400, height: 873, credit: "Jaman Asad", creditUrl: "https://unsplash.com/photos/FQ03xcur9As" },
      { src: "/destinations/cape-town-2.jpg", alt: "Plage et Douze Apôtres", width: 1400, height: 947, credit: "Asher Pardey", creditUrl: "https://unsplash.com/photos/KdQLF1p2YUM" },
      { src: "/destinations/cape-town-3.jpg", alt: "Table Mountain depuis Bloubergstrand", width: 1400, height: 787, credit: "Janan", creditUrl: "https://unsplash.com/photos/OoW1DMDCV1Y" },
      { src: "/destinations/cape-town-4.jpg", alt: "Vignobles du Cap", width: 1400, height: 933, credit: "Omar", creditUrl: "https://unsplash.com/photos/oEh8PEZr5Pc" },
    ],
    coords: { lat: -33.92, lon: 18.42 },
  },
  {
    slug: "axim",
    title: "Axim",
    country: "Ghana",
    sessions: [
      { id: "axim-2027-07-22", startDate: "2027-07-22", endDate: "2027-07-25" },
    ],
    price: 350_000,
    pitch:
      "La perle de la côte ghanéenne, où plages de sable fin et eaux turquoise vous invitent à la détente.",
    included: [
      "Le déplacement aller-retour depuis Lomé",
      "Le billet d'avion aller-retour Accra – Takoradi",
      "Deux nuitées à Axim",
      "Une nuitée à Accra",
      "Les petits déjeuners",
      "Une assistance durant le séjour",
    ],
    programme: [
      "Visite du Fort Antonio",
      "Day trip à Lou Moon Beach Resort",
      "Balade en bateau",
    ],
    ...img("axim"),
    ambiance: [
      { src: "/destinations/axim-1.jpg", alt: "Palmiers face à l'océan", width: 1050, height: 1400, credit: "Owen OJ", creditUrl: "https://unsplash.com/photos/n8is7rTXrbE" },
      { src: "/destinations/axim-2.jpg", alt: "Fort colonial au bord de la plage", width: 1400, height: 1050, credit: "Andrew Molo", creditUrl: "https://unsplash.com/photos/xB_6jCXUa34" },
      { src: "/destinations/axim-3.jpg", alt: "Pirogues sur une plage ghanéenne", width: 1400, height: 786, credit: "The Artboard", creditUrl: "https://unsplash.com/photos/eBEi9TFRGY8" },
    ],
    coords: { lat: 4.87, lon: -2.24 },
  },
  {
    slug: "abidjan-assinie",
    title: "Abidjan × Assinie",
    country: "Côte d'Ivoire",
    sessions: [
      { id: "abidjan-assinie-2027-08-18", startDate: "2027-08-18", endDate: "2027-08-23" },
    ],
    price: 700_000,
    pitch:
      "Un voyage, deux ambiances. L'énergie d'Abidjan et les plages paradisiaques d'Assinie, avec des expériences premium.",
    included: [
      "Le billet d'avion aller-retour",
      "Trois nuitées à Abidjan",
      "Deux nuitées à Assinie",
      "Les déplacements durant le séjour",
      "Une assistance durant tout le séjour",
    ],
    programme: [
      "Atelier batik",
      "Visite de sites touristiques",
      "Visite du Centre artisanal d'Abidjan",
      "Brunch d'Akoula",
      "Balade en bateau",
    ],
    ...img("abidjan-assinie"),
    ambiance: [
      { src: "/destinations/abidjan-assinie-1.jpg", alt: "Tissus wax colorés, comme à l'atelier batik", width: 1400, height: 933, credit: "Eva Blue", creditUrl: "https://unsplash.com/photos/SfPOkp6-2eA" },
      { src: "/destinations/abidjan-assinie-2.jpg", alt: "Cocotiers face à l'océan", width: 1050, height: 1400, credit: "Adams Banjo", creditUrl: "https://unsplash.com/photos/35uJSh3sxiY" },
      { src: "/destinations/abidjan-assinie-3.jpg", alt: "La lagune et les tours d'Abidjan", width: 1050, height: 1400, credit: "djebi abraham philippe", creditUrl: "https://unsplash.com/photos/e514SZzfpfM" },
      { src: "/destinations/abidjan-assinie-4.jpg", alt: "Vagues sur une plage de sable doré", width: 1050, height: 1400, credit: "Adams Banjo", creditUrl: "https://unsplash.com/photos/nQniEDZ1uL8" },
    ],
    coords: { lat: 5.36, lon: -4.01 },
  },
];

export function getTrip(slug: string) {
  return trips.find((t) => t.slug === slug);
}

/** Ordre du parcours sur le globe : petits sauts depuis Lomé, puis le grand vol vers Cape Town. */
export const journeyOrder = [
  "ada-treasure-island",
  "safari-valley",
  "accra-akosombo",
  "axim",
  "abidjan-assinie",
  "cape-town",
];

const at = (iso: string) => new Date(`${iso}T12:00:00Z`);
const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...opts, timeZone: "UTC" });

export function shortDate(iso: string) {
  return fmt({ day: "numeric", month: "short" }).format(at(iso));
}

/** « Du 8 au 10 janvier 2027 », « Du 29 janvier au 2 février 2027 », « Du 30 décembre 2026 au 2 janvier 2027 ». */
export function sessionLabel(s: Pick<TripSession, "startDate" | "endDate">) {
  const a = at(s.startDate);
  const b = at(s.endDate);
  const end = fmt({ day: "numeric", month: "long", year: "numeric" }).format(b);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `Du ${fmt({ day: "numeric", month: "long", year: "numeric" }).format(a)} au ${end}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `Du ${fmt({ day: "numeric", month: "long" }).format(a)} au ${end}`;
  if (s.startDate === s.endDate) return `Le ${end}`;
  return `Du ${a.getUTCDate()} au ${end}`;
}

/** Version courte pour les listes : « 8 – 10 janv. ». */
export function sessionShortLabel(s: Pick<TripSession, "startDate" | "endDate">) {
  const a = at(s.startDate);
  const b = at(s.endDate);
  const end = fmt({ day: "numeric", month: "short" }).format(b);
  return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()} – ${end}` : `${shortDate(s.startDate)} – ${end}`;
}

export function sessionNights(s: Pick<TripSession, "startDate" | "endDate">) {
  return Math.round((at(s.endDate).getTime() - at(s.startDate).getTime()) / 86_400_000);
}

export function sessionPrice(trip: Pick<Trip, "price">, s: Pick<TripSession, "price">) {
  return s.price ?? trip.price;
}

/** Une date est réservable si elle n'est ni complète ni annulée et qu'il reste des places. */
export function isBookable(s: TripSession) {
  return (s.status ?? "open") === "open" && (s.seatsLeft === undefined || s.seatsLeft > 0);
}

/** Voyage avec ses dates à venir (non annulées), triées. `upcoming[0]` est le prochain départ. */
export type TripWithUpcoming = Trip & { upcoming: TripSession[] };

export function withUpcoming(list: Trip[], todayIso: string): TripWithUpcoming[] {
  return list
    .map((t) => ({
      ...t,
      upcoming: t.sessions
        .filter((s) => s.startDate >= todayIso && s.status !== "cancelled")
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    }))
    .sort((a, b) => (a.upcoming[0]?.startDate ?? "9999").localeCompare(b.upcoming[0]?.startDate ?? "9999"));
}

/** Prochain départ réservable, sinon prochain départ tout court. */
export function nextSession(t: TripWithUpcoming) {
  return t.upcoming.find(isBookable) ?? t.upcoming[0];
}

/** Résumé du prochain départ, pour les cartes et le globe. `null` si aucune date n'est programmée. */
export type DepartureSummary = { label: string; shortLabel: string; price: number; nights: number; others: number };

export function departureSummary(t: TripWithUpcoming): DepartureSummary | null {
  const s = nextSession(t);
  if (!s) return null;
  return {
    label: sessionLabel(s),
    shortLabel: sessionShortLabel(s),
    price: sessionPrice(t, s),
    nights: sessionNights(s),
    others: t.upcoming.length - 1,
  };
}

export function nightsLabel(n: number) {
  return `${n} ${n > 1 ? "nuits" : "nuit"}`;
}
