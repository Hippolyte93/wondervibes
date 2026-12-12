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
    <div className="space-y-8">
      <blockquote
        className="tiktok-embed"
        cite={site.tiktokUrl}
        data-unique-id={site.tiktokHandle}
        data-embed-type="creator"
        style={{ maxWidth: 780, minWidth: 288, margin: 0 }}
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

export function InstagramEmbed() {
  useEffect(() => {
    if (featuredInstagramPosts.length) loadScript("instagram-embed-script", "https://www.instagram.com/embed.js");
  }, []);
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
