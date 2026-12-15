"use client";

import { useEffect, useRef } from "react";
import { site } from "@/lib/site";

// Reels Instagram mis de côté pour l'instant (à réafficher plus tard si besoin) :
// https://www.instagram.com/reel/DXzC_TtIbba/, https://www.instagram.com/reel/DY7iXbIoWU7/,
// https://www.instagram.com/reel/DW9iJ5ICEMg/, https://www.instagram.com/reel/DXMx6ieiIAD/

/**
 * Charge le script d'un réseau quand le bloc approche de l'écran, pour ne pas alourdir
 * l'arrivée sur la page d'accueil. Le script est réinjecté à chaque affichage pour que
 * TikTok et Instagram retraitent le bloc après une navigation dans le site.
 */
function useEmbedScript(id: string, src: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const load = () => {
      document.getElementById(id)?.remove();
      const s = document.createElement("script");
      s.id = id;
      s.src = src;
      s.async = true;
      document.body.appendChild(s);
    };
    if (!("IntersectionObserver" in window)) return load();
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          load();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [id, src]);
  return ref;
}

export function TikTokLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.8A4.3 4.3 0 0115.5 3h-3.2v12.4a2.6 2.6 0 11-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 105 5.7V9.1a7.4 7.4 0 004.3 1.4V7.3a4.3 4.3 0 01-3.2-1.5z" />
    </svg>
  );
}

export function InstagramLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Carte affichée tant que le profil n'est pas chargé (ou si le réseau est bloqué). */
function Placeholder({ href, handle, text, cta, ring, button, children }: {
  href: string;
  handle: string;
  text: string;
  cta: string;
  ring: string;
  button: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-4 px-6 py-12 text-center no-underline">
      <span className={`flex h-20 w-20 items-center justify-center rounded-full p-[3px] ${ring}`}>
        <span className="flex h-full w-full items-center justify-center rounded-full bg-white">{children}</span>
      </span>
      <span className="font-display text-xl font-extrabold text-ink sm:text-2xl">@{handle}</span>
      <span className="max-w-xs text-ink/70">{text}</span>
      <span className={`rounded-full px-6 py-3 font-semibold text-white ${button}`}>{cta}</span>
    </a>
  );
}

/** Profil TikTok complet (en-tête + dernières vidéos). */
export function TikTokProfileEmbed() {
  const ref = useEmbedScript("tiktok-embed-script", "https://www.tiktok.com/embed.js");
  return (
    <div ref={ref} className="w-full">
      <blockquote
        className="tiktok-embed"
        cite={site.tiktokUrl}
        data-unique-id={site.tiktokHandle}
        data-embed-type="creator"
        style={{ maxWidth: 780, minWidth: 288, margin: "0 auto" }}
      >
        <section>
          <Placeholder
            href={`${site.tiktokUrl}?refer=creator_embed`}
            handle={site.tiktokHandle}
            text="Les ambiances et les coulisses de nos voyages, en vidéo."
            cta="Voir le profil sur TikTok"
            ring="bg-linear-to-br from-[#25f4ee] via-ink to-[#fe2c55]"
            button="bg-ink"
          >
            <TikTokLogo className="h-9 w-9 text-ink" />
          </Placeholder>
        </section>
      </blockquote>
    </div>
  );
}

/** Profil Instagram complet (en-tête + grille de publications). */
export function InstagramProfileEmbed() {
  const ref = useEmbedScript("instagram-embed-script", "https://www.instagram.com/embed.js");
  const url = `${site.instagramUrl}?utm_source=ig_embed&utm_campaign=loading`;
  return (
    <div ref={ref} className="w-full">
      <blockquote
        className="instagram-media"
        data-instgrm-permalink={url}
        data-instgrm-version="14"
        style={{ maxWidth: 540, minWidth: 288, width: "100%", margin: "0 auto", background: "#fff", border: 0, padding: 0, boxShadow: "none" }}
      >
        <Placeholder
          href={site.instagramUrl}
          handle={site.instagramHandle}
          text="Photos, reels et souvenirs de nos voyages en groupe."
          cta="Voir le profil sur Instagram"
          ring="bg-linear-to-br from-sun via-flame to-[#d62976]"
          button="bg-linear-to-br from-flame to-[#d62976]"
        >
          <InstagramLogo className="h-9 w-9 text-[#d62976]" />
        </Placeholder>
      </blockquote>
    </div>
  );
}
