"use client";

import { useEffect } from "react";
import { site } from "@/lib/site";

// Pour afficher des vidéos précises, ajoutez leurs identifiants (le nombre à la fin de l'URL TikTok).
export const featuredVideoIds: string[] = [];

export function TikTokEmbeds() {
  useEffect(() => {
    const id = "tiktok-embed-script";
    document.getElementById(id)?.remove();
    const s = document.createElement("script");
    s.id = id;
    s.src = "https://www.tiktok.com/embed.js";
    s.async = true;
    document.body.appendChild(s);
  }, []);

  return (
    <div className="space-y-12">
      <blockquote
        className="tiktok-embed mx-auto"
        cite={site.tiktokUrl}
        data-unique-id={site.tiktokHandle}
        data-embed-type="creator"
        style={{ maxWidth: 780, minWidth: 288 }}
      >
        <section>
          <a target="_blank" rel="noopener noreferrer" href={`${site.tiktokUrl}?refer=creator_embed`}>
            @{site.tiktokHandle}
          </a>
        </section>
      </blockquote>
      {featuredVideoIds.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredVideoIds.map((vid) => (
            <blockquote
              key={vid}
              className="tiktok-embed"
              cite={`${site.tiktokUrl}/video/${vid}`}
              data-video-id={vid}
              style={{ maxWidth: 605, minWidth: 288 }}
            >
              <section />
            </blockquote>
          ))}
        </div>
      )}
    </div>
  );
}
