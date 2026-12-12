import type { Metadata } from "next";
import { TikTokEmbeds } from "@/components/TikTokEmbeds";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Nos voyages en vidéo", description: "Les vidéos TikTok de WonderVibes Getaway." };

export default function TikTokPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14">
      <h1 className="text-5xl font-extrabold md:text-6xl">Nos voyages en vidéo</h1>
      <p className="mt-4 max-w-xl text-lg text-ink/75">
        Les ambiances, les coulisses et les souvenirs de nos groupes, publiés sur TikTok.
      </p>
      <a
        href={site.tiktokUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-block rounded-full bg-ink px-6 py-3 font-semibold text-cream hover:bg-sky-deep"
      >
        Suivre @{site.tiktokHandle} sur TikTok
      </a>
      <div className="mt-12 min-h-[32rem]">
        <TikTokEmbeds />
      </div>
    </div>
  );
}
