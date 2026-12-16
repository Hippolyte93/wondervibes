"use client";

import type { CSSProperties, Ref } from "react";

function PlaneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  );
}

/** Main qui tapote : icône « hand-tap » de Phosphor Icons (licence MIT, https://phosphoricons.com). */
const HAND_TAP =
  "M64,64a48,48,0,0,1,96,0,8,8,0,0,1-16,0,32,32,0,0,0-64,0,8,8,0,0,1-16,0Zm143.23,56c-8.61.4-15.23,7.82-15.23,16.43v7.28a8.17,8.17,0,0,1-7.47,8.25,8,8,0,0,1-8.53-8V120.45c0-8.61-6.62-16-15.23-16.43A16,16,0,0,0,144,120v15.73a8.17,8.17,0,0,1-7.47,8.25,8,8,0,0,1-8.53-8V64.45c0-8.61-6.62-16-15.23-16.43A16,16,0,0,0,96,64V183.74a8.19,8.19,0,0,1-6.72,8.16l-.12,0a6.09,6.09,0,0,1-6-3.09l-21-36.44c-4.3-7.46-13.74-10.57-21.4-6.62A16,16,0,0,0,34.15,168L65.1,228.05A8,8,0,0,0,72,232H208a8,8,0,0,0,7.16-4.42c.36-.72,8.84-15.06,8.84-40.65V136A16,16,0,0,0,207.23,120Z";

/**
 * L'invitation à toucher le billet : une bulle au-dessus et un doigt qui tapote dessus.
 * Purement décorative (le billet a déjà son libellé pour les lecteurs d'écran) et transparente aux clics.
 */
function TapHint({ text }: { text: string }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      <span className="tap-bubble absolute bottom-[calc(100%+0.9rem)] left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl bg-ink px-4 py-2.5 text-center text-[15px] font-semibold leading-snug text-white shadow-xl shadow-ink/30">
        {text}
      </span>
      <span className="tap-ripple absolute left-[60%] top-1/2 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white" />
      <svg viewBox="0 0 256 256" className="tap-hand absolute left-[60%] top-1/2 size-[3.9rem] -translate-x-[44%] -translate-y-[20%]">
        <path d={HAND_TAP} fill="#fff" stroke="var(--color-ink)" strokeWidth="12" strokeLinejoin="round" paintOrder="stroke" />
      </svg>
    </span>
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
  hint,
  onClick,
}: {
  passRef: Ref<HTMLButtonElement>;
  flying: boolean;
  /** « Décoller pour », « En vol vers », « Rentrer à ». */
  label: string;
  destination: string;
  /** Sous l'avion : « 2/11 » au sol, la distance en vol (rien pour le retour à Lomé). */
  detail: string;
  /** Petit signe pour attirer l'œil (avant le premier décollage). */
  nudge: boolean;
  /** Bulle et doigt qui tapote : le texte de la bulle, et le délai avant qu'elle apparaisse (en secondes). */
  hint?: { text: string; delay: number } | null;
  onClick: () => void;
}) {
  return (
    <span
      className="relative block min-w-0 flex-1 md:w-[23rem] md:flex-none"
      style={hint ? ({ "--hint-delay": `${hint.delay}s` } as CSSProperties) : undefined}
    >
      {hint && <TapHint text={hint.text} />}
      <span className={`pass-shadow relative block ${nudge && !hint ? "pass-nudge" : ""} ${hint ? "pass-hinted" : ""}`}>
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
