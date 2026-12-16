import Image from "next/image";
import type { Photo } from "@/lib/photos";

// Emplacements des photos (en % du cadre), du plus grand au plus petit. Cadres en hauteur : les photos de l'agence sont
// prises au téléphone.
const SLOTS = [
  { box: "left-[4%] top-[6%] w-[48%] h-[82%]", rotate: -2, main: true },
  { box: "right-[2%] top-0 w-[38%] h-[48%]", rotate: 4 },
  { box: "right-[6%] bottom-[2%] w-[34%] h-[42%]", rotate: -3 },
  { box: "left-[45%] top-[36%] w-[22%] h-[28%]", rotate: 6 },
];
// Sur mobile : deux photos côte à côte.
const COMPACT = [
  { box: "left-[4%] top-[2%] w-[54%] h-[96%]", rotate: -2, main: true },
  { box: "right-[2%] top-[12%] w-[42%] h-[78%]", rotate: 4 },
];

/** Grand affichage de photos du pays, à côté du cadre de l'escale. */
export function DestinationCollage({ photos, visible, compact = false }: { photos: Photo[]; visible: boolean; compact?: boolean }) {
  const slots = compact ? COMPACT : SLOTS;
  const shown = photos.slice(0, slots.length);
  return (
    <div aria-hidden={!visible} className="pointer-events-none absolute inset-0">
      {shown.map((p, k) => {
        const slot = slots[k];
        return (
          <figure
            key={p.src}
            className={`absolute ${slot.box} bg-cream p-2 pb-3 shadow-2xl shadow-ink/30 transition-all ease-out md:p-2.5 ${slot.main && !compact ? "md:pb-11" : "md:pb-4"}`}
            style={{
              opacity: visible ? 1 : 0,
              transform: visible
                ? `translateY(0) rotate(${slot.rotate}deg) scale(1)`
                : `translateY(48px) rotate(${slot.rotate * 2.5}deg) scale(0.88)`,
              transitionDuration: visible ? "800ms" : "350ms",
              transitionDelay: visible ? `${150 + k * 140}ms` : "0ms",
            }}
          >
            <div className="relative h-full w-full overflow-hidden">
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes={slot.main ? "(min-width: 900px) 26vw, 55vw" : "(min-width: 900px) 20vw, 45vw"}
                className={`object-cover ${slot.main && visible ? "animate-kenburns" : ""}`}
              />
            </div>
            {slot.main && !compact && (
              <figcaption className="absolute inset-x-3 bottom-1.5 line-clamp-2 text-[12px] leading-tight text-ink/75">
                {p.alt}
                {p.credit && ` (photo ${p.credit}, Unsplash)`}
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
