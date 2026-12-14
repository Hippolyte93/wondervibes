"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";
import { featuredInstagramPosts, featuredTikTokIds } from "@/lib/social";

function loadScript(id: string, src: string) {
  document.getElementById(id)?.remove();
  const s = document.createElement("script");
  s.id = id;
  s.src = src;
  s.async = true;
  document.body.appendChild(s);
}

export function TikTokEmbed() {
  useEffect(() => loadScript("tiktok-embed-script", "https://www.tiktok.com/embed.js"), []);
  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <blockquote
        className="tiktok-embed"
        cite={site.tiktokUrl}
        data-unique-id={site.tiktokHandle}
        data-embed-type="creator"
        style={{ maxWidth: 780, minWidth: 288, margin: "0 auto" }}
      >
        <section>
          <a target="_blank" rel="noopener noreferrer" href={`${site.tiktokUrl}?refer=creator_embed`}>
            @{site.tiktokHandle}
          </a>
        </section>
      </blockquote>
      {featuredTikTokIds.map((vid) => (
        <blockquote
          key={vid}
          className="tiktok-embed"
          cite={`${site.tiktokUrl}/video/${vid}`}
          data-video-id={vid}
          style={{ maxWidth: 605, minWidth: 288, margin: 0 }}
        >
          <section />
        </blockquote>
      ))}
    </div>
  );
}

/** Profil Instagram complet (en-tête + grille de publications), comme le bloc TikTok. */
export function InstagramProfileEmbed() {
  const url = `${site.instagramUrl}?utm_source=ig_embed&utm_campaign=loading`;
  // Le script Instagram transforme tous les blocs de la page (profil et reels).
  useEffect(() => loadScript("instagram-embed-script", "https://www.instagram.com/embed.js"), []);
  return (
    <blockquote
      className="instagram-media"
      data-instgrm-permalink={url}
      data-instgrm-version="14"
      style={{ maxWidth: 540, minWidth: 288, width: "100%", margin: "0 auto", background: "#fff", borderRadius: 16, border: 0, padding: 0, boxShadow: "0 10px 30px rgba(16, 38, 63, 0.12)" }}
    >
      {/* Carte affichée tant que le script Instagram n'a pas chargé le profil (ou s'il est bloqué). */}
      <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-4 px-6 py-10 text-center no-underline">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sun via-flame to-[#d62976] p-[3px]">
          <span className="flex h-full w-full items-center justify-center rounded-full bg-white">
            <svg viewBox="0 0 24 24" className="h-9 w-9 text-[#d62976]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </span>
        </span>
        <span className="font-display text-2xl font-extrabold text-ink">@{site.instagramHandle}</span>
        <span className="max-w-xs text-ink/70">Photos, reels et souvenirs de nos voyages en groupe.</span>
        <span className="rounded-full bg-gradient-to-br from-flame to-[#d62976] px-6 py-3 font-semibold text-white">Voir le profil sur Instagram</span>
      </a>
    </blockquote>
  );
}

export function InstagramEmbed() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {featuredInstagramPosts.map((url) => (
        <blockquote
          key={url}
          className="instagram-media"
          data-instgrm-permalink={url}
          data-instgrm-version="14"
          style={{ maxWidth: 540, minWidth: 240, width: "100%", margin: 0, background: "#fff", borderRadius: 12 }}
        >
          <a href={url} target="_blank" rel="noopener noreferrer">
            Voir cette publication sur Instagram
          </a>
        </blockquote>
      ))}
    </div>
  );
}
