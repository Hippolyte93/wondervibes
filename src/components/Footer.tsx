import Link from "next/link";
import { site, whatsappLink } from "@/lib/site";
import { LogoMark } from "./Logo";

async function CurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

export function Footer() {
  return (
    <footer className="mt-24 bg-sky-deep text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <LogoMark className="h-12 w-12" />
            <p className="font-display text-2xl font-extrabold">WonderVibes Getaway</p>
          </div>
          <p className="mt-4 max-w-sm text-cream/80">
            Des voyages en groupe au départ de Lomé, pensés pour s&apos;évader sans se soucier de l&apos;organisation.
          </p>
        </div>
        <div>
          <p className="font-display text-lg font-bold text-sun">Nous joindre</p>
          <ul className="mt-3 space-y-2 text-cream/90">
            <li><a className="hover:underline" href={`tel:+${site.phoneRaw}`}>{site.phone}</a></li>
            <li><a className="hover:underline" href={`mailto:${site.email}`}>{site.email}</a></li>
            <li><a className="hover:underline" href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li><a className="hover:underline" href={site.tiktokUrl} target="_blank" rel="noopener noreferrer">TikTok @{site.tiktokHandle}</a></li>
            <li><a className="hover:underline" href={site.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram @{site.instagramHandle}</a></li>
          </ul>
        </div>
        <div>
          <p className="font-display text-lg font-bold text-sun">Le site</p>
          <ul className="mt-3 space-y-2 text-cream/90">
            <li><Link className="hover:underline" href="/voyages">Prochains voyages</Link></li>
            <li><Link className="hover:underline" href="/reserver">Réserver</Link></li>
            <li><Link className="hover:underline" href="/sur-mesure">Voyage sur mesure</Link></li>
            <li><Link className="hover:underline" href="/entreprises-ecoles">Entreprises et écoles</Link></li>
            <li><Link className="hover:underline" href="/#reseaux">Réseaux</Link></li>
            <li><Link className="hover:underline" href="/a-propos">À propos</Link></li>
            <li><Link className="hover:underline" href="/contact">Contact</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-cream/15 px-5 py-5 text-center text-sm text-cream/60">
        © <CurrentYear /> WonderVibes Getaway, {site.city}
      </p>
    </footer>
  );
}
