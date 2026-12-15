import type { Photo } from "@/lib/photos";

/**
 * Photos de l'animation d'accueil (globe), figées telles qu'elles étaient le 15 décembre 2026,
 * en attendant la refonte de l'animation. Les fiches voyages utilisent désormais les vraies photos de l'agence.
 */
export const heroAmbiance: Record<string, Photo[]> = {
  "safari-valley": [
    { src: "/destinations/safari-valley-1.jpg", alt: "Zèbres au coucher du soleil", width: 1400, height: 933, credit: "Edmund Loh", creditUrl: "https://unsplash.com/photos/gloMjPyIzWo" },
    { src: "/destinations/safari-valley-2.jpg", alt: "Cascade dans la forêt ghanéenne", width: 1400, height: 933, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/photos/ZvxWuHQ7VKA" },
    { src: "/destinations/safari-valley-3.jpg", alt: "Troupeau de zèbres dans la savane", width: 1400, height: 933, credit: "Hendrik Cornelissen", creditUrl: "https://unsplash.com/photos/qs4E9t0hJc0" },
  ],
  "ada-treasure-island": [
    { src: "/destinations/ada-treasure-island-1.jpg", alt: "Cabanes sur pilotis au bord de l'eau", width: 933, height: 1400, credit: "Oswald Elsaboath", creditUrl: "https://unsplash.com/photos/nVIiAADLSCM" },
    { src: "/destinations/ada-treasure-island-2.jpg", alt: "Balade en bateau sur la rivière", width: 933, height: 1400, credit: "Oswald Elsaboath", creditUrl: "https://unsplash.com/photos/_ywxFPS0kq4" },
    { src: "/destinations/ada-treasure-island-3.jpg", alt: "Palmiers au bord de l'estuaire", width: 1400, height: 1050, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/photos/qF2yJYOqDYA" },
  ],
  "accra-akosombo": [
    { src: "/destinations/accra-akosombo-1.jpg", alt: "La Porte de l'Étoile noire, Accra", width: 1400, height: 986, credit: "Ifeoluwa B.", creditUrl: "https://unsplash.com/photos/-CgUhaShACE" },
    { src: "/destinations/accra-akosombo-2.jpg", alt: "Village au bord du lac, au pied des collines", width: 1400, height: 933, credit: "Yoel Winkler", creditUrl: "https://unsplash.com/s/photos/akosombo" },
    { src: "/destinations/accra-akosombo-3.jpg", alt: "Mémorial Kwame Nkrumah, Accra", width: 933, height: 1400, credit: "Nana Kwandoh", creditUrl: "https://unsplash.com/photos/PdVOmgYoMfU" },
  ],
  "cape-town": [
    { src: "/destinations/cape-town-1.jpg", alt: "Camps Bay au coucher du soleil", width: 1400, height: 873, credit: "Jaman Asad", creditUrl: "https://unsplash.com/photos/FQ03xcur9As" },
    { src: "/destinations/cape-town-2.jpg", alt: "Plage et Douze Apôtres", width: 1400, height: 947, credit: "Asher Pardey", creditUrl: "https://unsplash.com/photos/KdQLF1p2YUM" },
    { src: "/destinations/cape-town-3.jpg", alt: "Table Mountain depuis Bloubergstrand", width: 1400, height: 787, credit: "Janan", creditUrl: "https://unsplash.com/photos/OoW1DMDCV1Y" },
    { src: "/destinations/cape-town-4.jpg", alt: "Vignobles du Cap", width: 1400, height: 933, credit: "Omar", creditUrl: "https://unsplash.com/photos/oEh8PEZr5Pc" },
  ],
  "axim": [
    { src: "/destinations/axim-1.jpg", alt: "Palmiers face à l'océan", width: 1050, height: 1400, credit: "Owen OJ", creditUrl: "https://unsplash.com/photos/n8is7rTXrbE" },
    { src: "/destinations/axim-2.jpg", alt: "Fort colonial au bord de la plage", width: 1400, height: 1050, credit: "Andrew Molo", creditUrl: "https://unsplash.com/photos/xB_6jCXUa34" },
    { src: "/destinations/axim-3.jpg", alt: "Pirogues sur une plage ghanéenne", width: 1400, height: 786, credit: "The Artboard", creditUrl: "https://unsplash.com/photos/eBEi9TFRGY8" },
  ],
  "abidjan-assinie": [
    { src: "/destinations/abidjan-assinie-1.jpg", alt: "Tissus wax colorés, comme à l'atelier batik", width: 1400, height: 933, credit: "Eva Blue", creditUrl: "https://unsplash.com/photos/SfPOkp6-2eA" },
    { src: "/destinations/abidjan-assinie-2.jpg", alt: "Cocotiers face à l'océan", width: 1050, height: 1400, credit: "Adams Banjo", creditUrl: "https://unsplash.com/photos/35uJSh3sxiY" },
    { src: "/destinations/abidjan-assinie-3.jpg", alt: "La lagune et les tours d'Abidjan", width: 1050, height: 1400, credit: "djebi abraham philippe", creditUrl: "https://unsplash.com/photos/e514SZzfpfM" },
    { src: "/destinations/abidjan-assinie-4.jpg", alt: "Vagues sur une plage de sable doré", width: 1050, height: 1400, credit: "Adams Banjo", creditUrl: "https://unsplash.com/photos/nQniEDZ1uL8" },
  ],
};

/** Couvertures affichées par la version légère de l'animation (mobile, mouvement réduit). */
export const heroCover: Record<string, string> = Object.fromEntries(
  Object.keys(heroAmbiance).map((slug) => [slug, `/hero/covers/${slug}.jpg`]),
);
