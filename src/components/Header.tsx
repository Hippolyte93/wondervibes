"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";

const nav = [
  { href: "/voyages", label: "Voyages" },
  { href: "/sur-mesure", label: "Sur mesure" },
  { href: "/entreprises-ecoles", label: "Entreprises & écoles" },
  { href: "/reseaux", label: "Réseaux" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-ink/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="WonderVibes Getaway, accueil">
          <Logo />
        </Link>
        <nav aria-label="Navigation principale" className="hidden items-center gap-5 lg:flex xl:gap-7">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`font-medium hover:text-sky ${pathname.startsWith(item.href) ? "text-sky" : "text-ink"}`}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/reserver" className="rounded-full bg-flame px-5 py-2.5 font-semibold text-white hover:bg-[#d94e00]">
            Réserver ma place
          </Link>
        </nav>
        <button
          type="button"
          className="rounded-md p-2 lg:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label="Navigation mobile" className="border-t border-ink/10 px-5 pb-5 lg:hidden">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="block py-3 text-lg font-medium">
              {item.label}
            </Link>
          ))}
          <Link href="/reserver" onClick={() => setOpen(false)} className="mt-2 block rounded-full bg-flame px-5 py-3 text-center font-semibold text-white">
            Réserver ma place
          </Link>
        </nav>
      )}
    </header>
  );
}
