"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Photo = { src: string; alt: string; width: number; height: number; thumbClass?: string; contain?: boolean; position?: string };

/** Galerie avec agrandissement plein écran (Échap ou clic pour fermer, flèches pour naviguer). */
export function Gallery({ photos, className = "" }: { photos: Photo[]; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (index !== null && !d.open) d.showModal();
    if (index === null && d.open) d.close();
  }, [index]);

  const step = (dir: number) => setIndex((i) => (i === null ? i : (i + dir + photos.length) % photos.length));
  const current = index !== null ? photos[index] : null;

  return (
    <>
      <div className={className}>
        {photos.map((p, k) => (
          <button
            key={p.src}
            type="button"
            onClick={() => setIndex(k)}
            className={`group relative block w-full cursor-zoom-in overflow-hidden ${p.contain ? "rounded-xl shadow-xl shadow-ink/15" : "torn-photo"} ${p.thumbClass ?? "aspect-[4/3]"}`}
          >
            <Image
              src={p.src}
              alt={p.alt}
              fill
              sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
              style={p.position ? { objectPosition: p.position } : undefined}
              className={`${p.contain ? "object-contain" : "object-cover"} transition-transform duration-500 group-hover:scale-105`}
            />
            <span className="sr-only">Agrandir la photo</span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === e.currentTarget && setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="m-auto max-h-[92vh] max-w-[94vw] bg-transparent p-0 backdrop:bg-ink/85"
      >
        {current && (
          <div className="relative">
            <Image src={current.src} alt={current.alt} width={current.width} height={current.height} sizes="94vw" className="h-auto max-h-[86vh] w-auto max-w-[94vw] rounded-lg object-contain" />
            <div className="mt-3 flex items-center justify-between gap-3 text-cream">
              <p className="text-sm">{current.alt}</p>
              <div className="flex gap-2">
                {photos.length > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} className="rounded-full bg-cream/15 px-4 py-2 font-semibold hover:bg-cream/25">Précédente</button>
                    <button type="button" onClick={() => step(1)} className="rounded-full bg-cream/15 px-4 py-2 font-semibold hover:bg-cream/25">Suivante</button>
                  </>
                )}
                <button type="button" onClick={() => setIndex(null)} className="rounded-full bg-cream px-4 py-2 font-semibold text-ink">Fermer</button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
