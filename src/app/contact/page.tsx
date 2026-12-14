import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-14 px-5 pt-14 lg:grid-cols-2">
      <div>
        <h1 className="text-5xl font-extrabold md:text-6xl">Nous contacter</h1>
        <p className="mt-4 max-w-md text-lg text-ink/75">
          Une question sur un voyage, un paiement ou un groupe privé ? Le plus rapide reste WhatsApp.
        </p>
        <p className="mt-3 max-w-md text-ink/75">
          Pour un projet précis, passez par nos formulaires{" "}
          <Link href="/sur-mesure" className="font-semibold text-sky underline underline-offset-4">voyage sur mesure</Link> ou{" "}
          <Link href="/entreprises-ecoles" className="font-semibold text-sky underline underline-offset-4">entreprises et écoles</Link>.
        </p>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#1fa855] px-7 py-4 text-lg font-semibold text-white hover:bg-[#178a45]"
        >
          <WhatsAppIcon /> Écrire sur WhatsApp
        </a>
        <dl className="mt-10 space-y-5">
          <div>
            <dt className="font-display font-bold text-sky">Téléphone</dt>
            <dd><a className="text-lg hover:underline" href={`tel:+${site.phoneRaw}`}>{site.phone}</a></dd>
          </div>
          <div>
            <dt className="font-display font-bold text-sky">E-mail</dt>
            <dd><a className="text-lg hover:underline" href={`mailto:${site.email}`}>{site.email}</a></dd>
          </div>
          <div>
            <dt className="font-display font-bold text-sky">TikTok</dt>
            <dd><a className="text-lg hover:underline" href={site.tiktokUrl} target="_blank" rel="noopener noreferrer">@{site.tiktokHandle}</a></dd>
          </div>
          <div>
            <dt className="font-display font-bold text-sky">Instagram</dt>
            <dd><a className="text-lg hover:underline" href={site.instagramUrl} target="_blank" rel="noopener noreferrer">@{site.instagramHandle}</a></dd>
          </div>
          <div>
            <dt className="font-display font-bold text-sky">Ville</dt>
            <dd className="text-lg">{site.city}</dd>
          </div>
        </dl>
      </div>
      <div className="rounded-3xl bg-white p-8 shadow-xl shadow-ink/10">
        <h2 className="text-3xl font-extrabold">Laissez-nous un message</h2>
        <div className="mt-6">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
