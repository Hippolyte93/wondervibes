import type { Metadata } from "next";
import { InstagramEmbed, InstagramProfileEmbed, TikTokEmbed } from "@/components/SocialEmbeds";
import { site } from "@/lib/site";
import { featuredInstagramPosts } from "@/lib/social";

export const metadata: Metadata = {
  title: "Nos réseaux",
  description: "Suivez WonderVibes Getaway sur TikTok et Instagram : vidéos, photos et souvenirs de nos voyages.",
};

function TikTokLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
      <path d="M16.6 5.8A4.3 4.3 0 0115.5 3h-3.2v12.4a2.6 2.6 0 11-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 105 5.7V9.1a7.4 7.4 0 004.3 1.4V7.3a4.3 4.3 0 01-3.2-1.5z" />
    </svg>
  );
}

function InstagramLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function ReseauxPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="text-5xl font-extrabold md:text-6xl">Nos réseaux</h1>
      <p className="mt-4 max-w-xl text-lg text-ink/75">
        Les ambiances, les coulisses et les souvenirs de nos groupes, en vidéo et en photo.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <a
          href={site.tiktokUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 rounded-3xl bg-ink p-6 text-cream hover:bg-sky-deep"
        >
          <TikTokLogo />
          <span>
            <span className="block font-display text-2xl font-extrabold">TikTok</span>
            <span className="text-cream/75">Suivre @{site.tiktokHandle}</span>
          </span>
        </a>
        <a
          href={site.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 rounded-3xl bg-gradient-to-br from-flame to-[#d62976] p-6 text-white hover:brightness-110"
        >
          <InstagramLogo />
          <span>
            <span className="block font-display text-2xl font-extrabold">Instagram</span>
            <span className="text-white/85">Suivre @{site.instagramHandle}</span>
          </span>
        </a>
      </div>

      <section aria-labelledby="videos" className="mt-16">
        <h2 id="videos" className="text-center text-3xl font-extrabold">Sur TikTok</h2>
        <div className="mx-auto mt-6 flex min-h-[28rem] w-full max-w-5xl justify-center">
          <TikTokEmbed />
        </div>
      </section>

      <section aria-labelledby="insta" className="mt-16">
        <h2 id="insta" className="text-center text-3xl font-extrabold">Sur Instagram</h2>
        <div className="mx-auto mt-6 flex w-full justify-center">
          <InstagramProfileEmbed />
        </div>
        {featuredInstagramPosts.length > 0 && (
          <div className="mt-10">
            <h3 className="text-center text-2xl font-extrabold">Nos derniers reels</h3>
            <div className="mt-6">
              <InstagramEmbed />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
