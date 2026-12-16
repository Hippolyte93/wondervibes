"use client";

import type { Ref } from "react";

function PlaneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  );
}

/**
 * Le bouton « carte d'embarquement » du globe : il annonce la prochaine escale et fait décoller l'avion vers elle.
 * Pendant le vol, il affiche la destination, la distance et un petit avion qui avance sur la ligne pointillée
 * (la page règle la variable CSS --t, de 0 à 1, sur le bouton).
 */
export function BoardingPass({
  passRef,
  flying,
  label,
  destination,
  detail,
  nudge,
  onClick,
}: {
  passRef: Ref<HTMLButtonElement>;
  flying: boolean;
  /** « Décoller pour », « En vol vers », « Rentrer à ». */
  label: string;
  destination: string;
  /** Sous l'avion : « 2/11 » au sol, la distance en vol (rien pour le retour à Lomé). */
  detail: string;
  /** Invite à cliquer (avant le premier décollage). */
  nudge: boolean;
  onClick: () => void;
}) {
  return (
    <span className={`pass-shadow block min-w-0 flex-1 md:w-[23rem] md:flex-none ${nudge ? "pass-nudge" : ""}`}>
      <button
        ref={passRef}
        type="button"
        onClick={onClick}
        data-flying={flying || undefined}
        aria-label={flying ? `En vol vers ${destination}. Escale suivante` : `${label} ${destination}`}
        className="boarding-pass group relative flex min-h-16 w-full items-stretch text-left transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none"
      >
        {/* Les noms longs (Côte d'Ivoire, Afrique du Sud) passent sur deux lignes sur mobile : le billet s'allonge. */}
        <span className="relative flex min-w-0 flex-1 flex-col justify-center bg-flame pb-4 pl-5 pr-3 pt-2 text-white">
          <span className="text-[13px] font-semibold leading-tight text-white/85">{label}</span>
          <span className="font-display text-lg font-extrabold uppercase leading-[1.1] text-balance md:text-xl">{destination}</span>
          {/* La route du vol : un petit avion avance sur les pointillés. */}
          <span
            aria-hidden="true"
            className="absolute inset-x-5 bottom-2.5 border-t border-dashed border-white/60 opacity-0 transition-opacity duration-300 group-data-[flying]:opacity-100"
          >
            <PlaneIcon className="pass-route-plane absolute -top-[7px] h-3.5 w-3.5 rotate-90 text-sun" />
          </span>
        </span>
        <span className="relative flex w-16 shrink-0 flex-col items-center justify-center gap-0.5 border-l-2 border-dashed border-flame/50 bg-sun text-ink">
          <PlaneIcon className="pass-plane h-6 w-6 rotate-45" />
          {detail && <span className="text-[11px] font-bold tabular-nums leading-none">{detail}</span>}
        </span>
      </button>
    </span>
  );
}

/** Le petit bouton rond pour revenir à l'escale précédente. */
export function PrevStopButton({ disabled, onClick, className = "" }: { disabled: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Escale précédente"
      className={`${className} grid size-14 shrink-0 place-items-center rounded-full border border-ink/10 bg-cream/95 text-ink shadow-lg shadow-ink/15 backdrop-blur transition hover:bg-white active:scale-95 disabled:pointer-events-none disabled:opacity-0`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}
