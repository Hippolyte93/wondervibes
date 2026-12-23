export const site = {
  name: "WonderVibes Getaway",
  city: "Lomé, Togo",
  phone: "+228 91 89 48 18",
  phoneRaw: "22891894818",
  // Adresse affichée sur le site. NEXT_PUBLIC_CONTACT_EMAIL la remplace sans toucher au code.
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "wondervibesgetaway@gmail.com",
  tiktokHandle: "wondervibesgetaway",
  tiktokUrl: "https://www.tiktok.com/@wondervibesgetaway",
  instagramHandle: "wondervibesgetaway_",
  instagramUrl: "https://www.instagram.com/wondervibesgetaway_/",
  // facebookUrl: à ajouter quand la page sera prête
};

export function whatsappLink(message?: string) {
  const text = message ?? "Bonjour WonderVibes Getaway, j'aimerais des infos sur vos prochains voyages.";
  return `https://wa.me/${site.phoneRaw}?text=${encodeURIComponent(text)}`;
}

export function formatFcfa(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount).replace(/ | /g, " ")} FCFA`;
}
