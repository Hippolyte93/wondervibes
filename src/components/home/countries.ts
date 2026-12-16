import type { Photo } from "@/lib/photos";

/**
 * Escales du globe d'accueil : un pays par escale, dans l'ordre du vol depuis Lomé.
 * Les voyages du catalogue s'y rangent d'après leur champ « pays » (voir `countryOf`).
 * Pour ajouter un pays : une entrée ici, puis son code dans scripts/generate-world.mjs (contour sur le globe).
 */
export type Country = {
  id: string;
  name: string;
  /** Villes et lieux, affichés sous le nom du pays. */
  places: string;
  pitch: string;
  /** Position de l'escale sur le globe. */
  coords: { lat: number; lon: number };
  /** Façons d'écrire le pays dans la fiche d'un voyage (comparées sans accents ni majuscules). */
  match: string[];
  /** Photos de l'escale, la première en grand. */
  photos: Photo[];
};

const p = (src: string, alt: string, width: number, height: number): Photo => ({ src, alt, width, height });

export const countries: Country[] = [
  {
    id: "ghana",
    name: "Ghana",
    places: "Accra, Akosombo, Axim, Aburi, Cape Coast, Safari Valley, Ada",
    pitch: "À quelques heures de Lomé : l'énergie d'Accra, le lac Volta, la forêt de Kakum et les plages de l'Ouest.",
    coords: { lat: 7.9, lon: -1.0 },
    match: ["ghana"],
    photos: [
      p("/photos/ghana/kakum-canopee.jpg", "Le pont suspendu de Kakum, au-dessus de la forêt, près de Cape Coast", 1012, 1800),
      p("/photos/accra-akosombo/lac-volta-vue-aerienne.jpg", "Le lac Volta et ses îles vus du ciel, à Akosombo", 1800, 1611),
      p("/photos/ghana/aburi-allee-palmiers.jpg", "L'allée de palmiers royaux du jardin botanique d'Aburi", 1201, 1800),
      p("/photos/axim/terrasse-ocean.jpg", "Terrasse face à l'océan, à Axim", 1350, 1800),
    ],
  },
  {
    id: "cote-d-ivoire",
    name: "Côte d'Ivoire",
    places: "Abidjan, Assinie",
    pitch: "Les nuits d'Abidjan, puis les cocotiers, la plage et la lagune d'Assinie.",
    coords: { lat: 7.6, lon: -5.5 },
    match: ["cote d ivoire", "cote divoire", "ivory coast"],
    photos: [
      p("/photos/abidjan-assinie/assinie-hotel-plage.jpg", "Cocotiers et océan depuis l'hôtel, à Assinie", 1350, 1800),
      p("/photos/abidjan-assinie/piscine-rooftop-nuit.jpg", "Piscine sur le toit face aux tours d'Abidjan, la nuit", 1350, 1800),
      p("/photos/abidjan-assinie/balancoires-drapeaux.jpg", "Balançoires et drapeaux ivoiriens sur la plage", 1350, 1800),
      p("/photos/abidjan-assinie/noix-de-coco.jpg", "Noix de coco fraîches à l'ombre des palmiers", 1350, 1800),
    ],
  },
  {
    id: "senegal",
    name: "Sénégal",
    places: "Dakar, île de Gorée",
    pitch: "La teranga sénégalaise, les ruelles colorées de Gorée et l'énergie de Dakar.",
    coords: { lat: 14.5, lon: -14.6 },
    match: ["senegal"],
    photos: [
      p("/photos/senegal/goree-port.jpg", "Le petit port de l'île de Gorée et ses maisons colorées", 1350, 1800),
      p("/photos/senegal/monument-renaissance.jpg", "Le monument de la Renaissance africaine, à Dakar, la nuit", 1012, 1800),
      p("/photos/senegal/goree-ruelle.jpg", "Une ruelle fleurie de l'île de Gorée", 1274, 1800),
      p("/photos/senegal/girafes.jpg", "Girafes dans la savane sénégalaise", 1350, 1800),
    ],
  },
  {
    id: "maroc",
    name: "Maroc",
    places: "Marrakech et le désert",
    pitch: "Les souks, le jardin Majorelle, une balade dans les dunes et la montgolfière au lever du jour.",
    coords: { lat: 31.8, lon: -7.1 },
    match: ["maroc", "morocco"],
    photos: [
      p("/photos/maroc/desert-dromadaires.jpg", "Balade à dos de dromadaire dans les dunes", 1350, 1800),
      p("/photos/maroc/souk-epices.jpg", "Épices et tissus dans un souk", 1200, 1800),
      p("/photos/maroc/montgolfieres.jpg", "Montgolfières au-dessus du désert, au lever du jour", 1201, 1800),
      p("/photos/maroc/jardin-majorelle.jpg", "Le jardin Majorelle, à Marrakech", 1043, 1800),
    ],
  },
  {
    id: "dubai",
    name: "Dubaï",
    places: "Émirats arabes unis",
    pitch: "Gratte-ciel, piscines à débordement et couchers de soleil sur le golfe.",
    coords: { lat: 25.2, lon: 55.3 },
    match: ["dubai", "emirats"],
    photos: [
      p("/photos/dubai/burj-al-arab.jpg", "Le Burj Al Arab au coucher du soleil", 1012, 1800),
      p("/photos/dubai/burj-khalifa-fontaines.jpg", "La Burj Khalifa et ses fontaines, au crépuscule", 1012, 1800),
      p("/photos/dubai/piscine-skyline.jpg", "Piscine à débordement face aux tours de Dubaï", 1012, 1800),
      p("/photos/dubai/palmiers-tours.jpg", "Palmiers et gratte-ciel au bord de la piscine", 1046, 1800),
    ],
  },
  {
    id: "thailande",
    name: "Thaïlande",
    places: "Bangkok, Phuket et les îles",
    pitch: "Temples dorés, falaises calcaires et eau turquoise de la mer d'Andaman.",
    coords: { lat: 15.0, lon: 101.0 },
    match: ["thailande", "thailand"],
    photos: [
      p("/photos/thailande/coucher-soleil-andaman.jpg", "Coucher de soleil sur les falaises et la mer d'Andaman", 1004, 1800),
      p("/photos/thailande/bouddha-bangkok.jpg", "Un bouddha géant doré au bord d'un canal, à Bangkok", 1012, 1800),
      p("/photos/thailande/fruits-falaises.jpg", "Plateau de mangues et de pastèque face aux falaises", 1350, 1800),
      p("/photos/thailande/bateaux-longue-queue.jpg", "Bateaux à longue queue dans une crique turquoise", 971, 1800),
    ],
  },
  {
    id: "seychelles",
    name: "Seychelles",
    places: "Océan Indien",
    pitch: "Sable blanc, rochers de granit et tortues dans une eau transparente.",
    coords: { lat: -4.68, lon: 55.49 },
    match: ["seychelles"],
    photos: [
      p("/photos/seychelles/tortue-granit.jpg", "Une tortue dans l'eau claire, entre les rochers de granit", 1004, 1800),
      p("/photos/seychelles/drapeau-plage.jpg", "Le drapeau des Seychelles sur une plage de sable blanc", 1012, 1800),
      p("/photos/seychelles/parachute-ascensionnel.jpg", "Parachute ascensionnel au coucher du soleil", 1012, 1800),
    ],
  },
  {
    id: "kenya",
    name: "Kenya",
    places: "Safari et côte de l'océan Indien",
    pitch: "Le safari au milieu des éléphants et des girafes, puis les plages de l'océan Indien.",
    coords: { lat: 0.2, lon: 37.9 },
    match: ["kenya"],
    photos: [
      p("/photos/kenya/safari-elephants.jpg", "Safari en 4x4 au milieu des éléphants", 1013, 1800),
      p("/photos/kenya/girafes.jpg", "Girafes au bord de la piste", 1012, 1800),
      p("/photos/kenya/montgolfieres.jpg", "Montgolfières au lever du soleil sur la savane", 1350, 1800),
      p("/photos/kenya/plage.jpg", "Plage de sable blanc sur la côte kényane", 1012, 1800),
    ],
  },
  {
    id: "zanzibar",
    name: "Zanzibar",
    places: "Tanzanie",
    pitch: "Boutres, bancs de sable à marée basse et couchers de soleil sur l'océan Indien.",
    coords: { lat: -6.16, lon: 39.2 },
    match: ["zanzibar", "tanzanie", "tanzania"],
    photos: [
      p("/photos/zanzibar/boutre.jpg", "En boutre sur l'eau turquoise de Zanzibar", 1350, 1800),
      p("/photos/zanzibar/piscine-ocean.jpg", "Piscine à débordement face à l'océan Indien", 1350, 1800),
      p("/photos/zanzibar/banc-de-sable.jpg", "Banc de sable à marée basse", 1350, 1800),
      p("/photos/zanzibar/coucher-de-soleil.jpg", "Coucher de soleil depuis une terrasse", 1350, 1800),
    ],
  },
  {
    id: "afrique-du-sud",
    name: "Afrique du Sud",
    places: "Cape Town",
    pitch: "Table Mountain, le Waterfront et les dunes de sable blanc : le grand voyage.",
    coords: { lat: -33.9, lon: 18.4 },
    match: ["afrique du sud", "south africa"],
    photos: [
      p("/photos/cape-town/table-mountain.jpg", "Les lettres Cape Town face à Table Mountain", 1012, 1800),
      p("/photos/cape-town/lions-head-bateau.jpg", "En bateau face à Lion's Head", 1350, 1800),
      p("/photos/cape-town/quad-dunes.jpg", "Quads dans les dunes de sable blanc", 1350, 1800),
      p("/photos/cape-town/grande-roue.jpg", "La grande roue du Waterfront au coucher du soleil", 1012, 1800),
    ],
  },
  {
    id: "sao-tome",
    name: "São Tomé",
    places: "São Tomé-et-Príncipe",
    pitch: "Criques cachées, forêt tropicale et côte volcanique, loin de tout.",
    coords: { lat: 0.33, lon: 6.73 },
    match: ["sao tome"],
    photos: [
      p("/photos/sao-tome/crique.jpg", "Une crique de sable sous les cocotiers", 1800, 1800),
      p("/photos/sao-tome/cote-rochers.jpg", "Rochers volcaniques et vagues sur la côte", 1350, 1800),
      p("/photos/sao-tome/route-tunnel.jpg", "La route côtière et son tunnel, entre falaise et cocotiers", 1350, 1800),
    ],
  },
];

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Pays du globe correspondant au champ « pays » d'un voyage (ex. « Côte d'Ivoire », « Tanzanie »), ou undefined. */
export function countryOf(country: string): Country | undefined {
  const c = normalize(country);
  return countries.find((k) => k.match.some((m) => c.includes(m)));
}
