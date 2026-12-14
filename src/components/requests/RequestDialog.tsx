"use client";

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
 * Fenêtre qui contient un formulaire de demande. Elle s'ouvre avec <OpenRequestButton>,
 * ou directement si l'adresse se termine par #<id> (lien depuis une autre page).
 */
export function RequestDialog({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (window.location.hash === `#${id}`) dialog.current?.showModal();
  }, [id]);

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-labelledby={`${id}-titre`}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(60rem,calc(100%-1.5rem))] overflow-y-auto overscroll-contain rounded-3xl bg-cream p-0 text-ink backdrop:bg-ink/70 backdrop:backdrop-blur-sm"
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-ink/10 bg-cream/95 px-6 py-5 backdrop-blur md:px-10">
        <div>
          <h2 id={`${id}-titre`} className="text-3xl font-extrabold">{title}</h2>
          <p className="mt-1 max-w-2xl text-ink/75">{intro}</p>
        </div>
        <form method="dialog">
          <button type="submit" className="rounded-full p-2 hover:bg-ink/10" aria-label="Fermer">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </form>
      </div>
      <div className="p-3 md:p-6">{children}</div>
    </dialog>
  );
}
