"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";

/** Ouvre la fenêtre de demande portant cet identifiant. */
export function OpenRequestButton({ target, className, children }: { target: string; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => (document.getElementById(target) as HTMLDialogElement | null)?.showModal()}
      className={className}
    >
      {children}
    </button>
  );
}

/**
 * Fenêtre qui contient un formulaire de demande : une photo à gauche (sur grand écran),
 * le formulaire pas à pas à droite. Elle s'ouvre avec <OpenRequestButton>, ou directement
 * si l'adresse se termine par #<id> (lien depuis une autre page).
 */
export function RequestDialog({
  id,
  title,
  intro,
  photo,
  children,
}: {
  id: string;
  title: string;
  intro: string;
  photo: { src: string; alt: string };
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (window.location.hash === `#${id}`) dialog.current?.showModal();
  }, [id]);

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-label={title}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto h-[min(50rem,calc(100dvh-1.5rem))] w-[min(75rem,calc(100%-1.5rem))] overflow-hidden rounded-3xl bg-cream p-0 text-ink shadow-2xl backdrop:bg-ink/70 backdrop:backdrop-blur-sm"
    >
      <div className="grid h-full md:grid-cols-[minmax(0,22rem)_1fr] lg:grid-cols-[26rem_1fr]">
        <div className="relative hidden bg-sand md:block">
          <div className="torn-photo absolute inset-y-6 right-0 left-6 overflow-hidden">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 768px) 1200px, 1px" className="object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent from-50% to-ink/75" />
          </div>
          <div className="absolute right-8 bottom-14 left-12 text-white">
            <p className="font-script text-4xl text-sun">{title}</p>
            <p className="mt-2 text-lg leading-snug text-white/90">{intro}</p>
          </div>
        </div>
        <div data-scroll className="relative h-full overflow-y-auto overscroll-contain px-5 pt-6 md:px-12 md:pt-10">
          <form method="dialog" className="absolute top-4 right-4 md:top-7 md:right-7">
            <button type="submit" className="rounded-full p-2 hover:bg-ink/10" aria-label="Fermer">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </form>
          <p className="mb-5 font-script text-2xl text-flame md:hidden">{title}</p>
          {children}
        </div>
      </div>
    </dialog>
  );
}
