/**
 * Photos de l'agence WonderVibes Getaway (prises pendant les voyages), améliorées par agrandissement IA.
 * Les fichiers sont dans public/photos, public/gallery, public/covers et public/clients.
 */

/** `credit` et `creditUrl` ne concernent que les photos d'illustration venues d'Unsplash. */
export type Photo = { src: string; alt: string; width: number; height: number; credit?: string; creditUrl?: string };

/** Ambiance de la destination, par voyage (clé : identifiant du voyage). Sert aussi aux voyages créés dans l'admin. */
export const agencyAmbiance: Record<string, Photo[]> = {
  "safari-valley": [
    { src: "/photos/safari-valley/cascade.jpg", alt: "Cascade dans la forêt, près de Safari Valley", width: 1198, height: 1800 },
    { src: "/photos/safari-valley/accueil.jpg", alt: "Le hall d'accueil de Safari Valley", width: 1350, height: 1800 },
  ],
  "accra-akosombo": [
    { src: "/photos/accra-akosombo/lac-volta-vue-aerienne.jpg", alt: "Le lac Volta et ses îles vus du ciel, à Akosombo", width: 1800, height: 1611 },
    { src: "/photos/accra-akosombo/lac-volta-collines.jpg", alt: "Le lac Volta au pied des collines d'Akosombo", width: 1350, height: 1800 },
    { src: "/photos/accra-akosombo/pont-adomi.jpg", alt: "Le pont Adomi au-dessus de la Volta", width: 1350, height: 1800 },
    { src: "/photos/accra-akosombo/piscine-hotel.jpg", alt: "La piscine de l'hôtel, à Accra", width: 1350, height: 1800 },
    { src: "/photos/accra-akosombo/hotel-nuit.jpg", alt: "L'hôtel d'Accra à la tombée de la nuit", width: 1350, height: 1800 },
  ],
  "axim": [
    { src: "/photos/axim/terrasse-ocean.jpg", alt: "Terrasse face à l'océan, à Axim", width: 1350, height: 1800 },
    { src: "/photos/axim/paillote.jpg", alt: "Paillote au milieu des cocotiers", width: 1350, height: 1800 },
    { src: "/photos/axim/plage-rochers.jpg", alt: "Plage de rochers sous les palmes", width: 1350, height: 1800 },
  ],
  "cape-town": [
    { src: "/photos/cape-town/table-mountain.jpg", alt: "Les lettres Cape Town face à Table Mountain", width: 1012, height: 1800 },
    { src: "/photos/cape-town/lions-head-bateau.jpg", alt: "En bateau face à Lion's Head", width: 1350, height: 1800 },
    { src: "/photos/cape-town/quad-dunes.jpg", alt: "Quads dans les dunes de sable blanc", width: 1350, height: 1800 },
    { src: "/photos/cape-town/grande-roue.jpg", alt: "La grande roue du Waterfront au coucher du soleil", width: 1012, height: 1800 },
  ],
  "abidjan-assinie": [
    { src: "/photos/abidjan-assinie/assinie-hotel-plage.jpg", alt: "Cocotiers et océan depuis l'hôtel, à Assinie", width: 1350, height: 1800 },
    { src: "/photos/abidjan-assinie/pont-nuit.jpg", alt: "Un pont d'Abidjan illuminé la nuit", width: 1012, height: 1800 },
    { src: "/photos/abidjan-assinie/piscine-rooftop-nuit.jpg", alt: "Piscine sur le toit face aux tours d'Abidjan, la nuit", width: 1350, height: 1800 },
    { src: "/photos/abidjan-assinie/balancoires-drapeaux.jpg", alt: "Balançoires et drapeaux ivoiriens sur la plage", width: 1350, height: 1800 },
    { src: "/photos/abidjan-assinie/lagune-nuit.jpg", alt: "Abidjan et la lagune Ébrié, la nuit", width: 1012, height: 1800 },
    { src: "/photos/abidjan-assinie/restaurant-plage.jpg", alt: "Déjeuner sous les parasols, au bord de la plage", width: 1350, height: 1800 },
    { src: "/photos/abidjan-assinie/noix-de-coco.jpg", alt: "Noix de coco fraîches à l'ombre des palmiers", width: 1350, height: 1800 },
  ],
  "zanzibar": [
    { src: "/photos/zanzibar/boutre.jpg", alt: "En boutre sur l'eau turquoise de Zanzibar", width: 1350, height: 1800 },
    { src: "/photos/zanzibar/banc-de-sable.jpg", alt: "Banc de sable à marée basse", width: 1350, height: 1800 },
    { src: "/photos/zanzibar/coucher-de-soleil.jpg", alt: "Coucher de soleil depuis une terrasse", width: 1350, height: 1800 },
    { src: "/photos/zanzibar/piscine-ocean.jpg", alt: "Piscine à débordement face à l'océan Indien", width: 1350, height: 1800 },
    { src: "/photos/zanzibar/plage.jpg", alt: "Plage et balançoires sur le sable", width: 1350, height: 1800 },
  ],
};

/** Photos de séjour pour les voyages créés dans l'admin sans galerie (les autres utilisent public/gallery). */
export const agencyGallery: Record<string, string[]> = {
  zanzibar: ["/photos/zanzibar/voyageuse-tortues.jpg", "/photos/zanzibar/voyageurs-baignade.jpg"],
};

export type ClientPhoto = Photo & { place: string };

/** Nos voyageurs, pour la page À propos. La première est la voyageuse partie en solo. */
export const travelerPhotos: ClientPhoto[] = [
  { src: "/clients/voyageuse-solo-cape-town.jpg", alt: "Une voyageuse face aux lumières du Cap, la nuit", width: 1350, height: 1800, place: "Cape Town, Afrique du Sud" },
  { src: "/clients/cape-town-quads.jpg", alt: "Le groupe en quad dans les dunes de sable blanc", width: 1800, height: 1350, place: "Cape Town, Afrique du Sud" },
  { src: "/clients/akosombo-bateau.jpg", alt: "Le groupe en bateau sur le lac Volta", width: 1012, height: 1800, place: "Akosombo, Ghana" },
  { src: "/photos/zanzibar/voyageurs-baignade.jpg", alt: "Baignade entre voyageurs dans l'eau turquoise", width: 1036, height: 1800, place: "Zanzibar, Tanzanie" },
  { src: "/clients/axim-dejeuner.jpg", alt: "Déjeuner entre voyageuses, à Axim", width: 1350, height: 1800, place: "Axim, Ghana" },
  { src: "/clients/senegal-galerie.jpg", alt: "Le groupe dans une galerie d'art", width: 1350, height: 1800, place: "Sénégal" },
  { src: "/clients/akosombo-pirogue.jpg", alt: "En pirogue sur la Volta", width: 1800, height: 1013, place: "Akosombo, Ghana" },
  { src: "/gallery/abidjan-assinie-1.jpg", alt: "Pause à l'ombre d'une paillote", width: 1350, height: 1800, place: "Côte d'Ivoire" },
  { src: "/clients/axim-fort.jpg", alt: "Visite d'un fort, à Axim", width: 1800, height: 831, place: "Axim, Ghana" },
  { src: "/clients/akosombo-jardin.jpg", alt: "Balade du groupe, tout de blanc vêtu", width: 1350, height: 1800, place: "Akosombo, Ghana" },
  { src: "/photos/zanzibar/voyageuse-tortues.jpg", alt: "Baignade avec les tortues", width: 1350, height: 1800, place: "Zanzibar, Tanzanie" },
];

/** Trois photos de groupe pour le haut de la page À propos. */
export const groupPhotos: Photo[] = [
  { src: "/gallery/accra-akosombo-1.jpg", alt: "Selfie du groupe, tout de blanc vêtu, à Akosombo", width: 1012, height: 1800 },
  { src: "/gallery/cape-town-1.jpg", alt: "Le groupe dans le cadre face à Table Mountain, au Cap", width: 1350, height: 1800 },
  { src: "/gallery/axim-1.jpg", alt: "Les voyageuses au coucher du soleil, à Axim", width: 1010, height: 1800 },
];

const MAX_AMBIANCE = 24;
/** Image du site (/...) ou envoyée depuis l'admin (Supabase Storage) : les seules sources que next/image accepte ici. */
const isImage = (v: unknown): v is string =>
  typeof v === "string" && v.length < 600 && (/^\/(?!\/)/.test(v) || /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//.test(v));
const isLink = (v: unknown): v is string => typeof v === "string" && v.length < 600 && v.startsWith("https://");
const dim = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : fallback);

/**
 * Nettoie une liste de photos d'ambiance venue de la base ou du formulaire de l'admin.
 * Renvoie null si la valeur n'est pas une liste (colonne absente ou jamais remplie : on garde alors les photos du code).
 */
export function cleanAmbiance(value: unknown): Photo[] | null {
  if (!Array.isArray(value)) return null;
  const seen = new Set<string>();
  return value
    .filter((p): p is Record<string, unknown> => {
      const src = !!p && typeof p === "object" ? (p as Record<string, unknown>).src : null;
      if (!isImage(src) || seen.has(src)) return false;
      seen.add(src);
      return true;
    })
    .slice(0, MAX_AMBIANCE)
    .map((p) => ({
      src: p.src as string,
      alt: typeof p.alt === "string" ? p.alt.trim().slice(0, 200) : "",
      width: dim(p.width, 1200),
      height: dim(p.height, 900),
      ...(typeof p.credit === "string" && isLink(p.creditUrl) ? { credit: p.credit.slice(0, 80), creditUrl: p.creditUrl } : {}),
    }));
}
