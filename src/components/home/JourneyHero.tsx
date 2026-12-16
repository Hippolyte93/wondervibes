"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { departure, type DepartureSummary } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { DestinationCollage } from "./DestinationCollage";
import { countries, countryOf, type Country } from "./countries";
import { BoardingPass, PrevStopButton } from "./BoardingPass";
import type { Flight, GlobeStop } from "./Globe";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Globe = dynamic(() => import("./Globe"), { ssr: false });

const stops: GlobeStop[] = [departure.coords, ...countries.map((c) => ({ ...c.coords, shape: c.id }))];
const names = [departure.name, ...countries.map((c) => c.name)];
const LAST = stops.length - 1;

/** Angle (en radians) entre deux escales vues du centre de la Terre. */
function arcAngle(a: GlobeStop, b: GlobeStop) {
  const rad = Math.PI / 180;
  const cos = Math.sin(a.lat * rad) * Math.sin(b.lat * rad) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lon - a.lon) * rad);
  return Math.acos(Math.min(1, Math.max(-1, cos)));
}

/** Distance à vol d'oiseau entre deux escales, en kilomètres. */
const kmBetween = (a: number, b: number) => arcAngle(stops[a], stops[b]) * 6371;

/** Distance arrondie, pour le billet (« 520 km », « 5 950 km »). */
function distanceLabel(km: number) {
  const step = km < 1000 ? 10 : 50;
  return `${(Math.round(km / step) * step).toLocaleString("fr-FR")} km`;
}

/** Voyage du catalogue tel que le globe l'affiche (calculé côté serveur). */
export type HeroTrip = { slug: string; title: string; country: string; price: number; next: DepartureSummary | null };

/** Voyages rangés par pays du globe, dans l'ordre des départs. */
function useTripsByCountry(trips: HeroTrip[]) {
  return useMemo(() => {
    const out: Record<string, HeroTrip[]> = {};
    for (const t of trips) {
      const c = countryOf(t.country);
      if (c) (out[c.id] ??= []).push(t);
    }
    return out;
  }, [trips]);
}

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** Les voyages prévus dans le pays, ou l'invitation au sur-mesure s'il n'y en a pas. */
function CountryTrips({ trips, max = 3 }: { trips: HeroTrip[]; max?: number }) {
  if (!trips.length) {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="text-ink/80">Pas encore de départ en groupe : on organise ce voyage pour vous.</p>
        <Link href="/sur-mesure" className="rounded-full bg-sky px-5 py-2.5 font-semibold text-white hover:bg-sky-deep">
          Personnaliser mon voyage
        </Link>
      </div>
    );
  }
  return (
    <>
      <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
        {trips.slice(0, max).map((t, k) => (
          <li key={t.slug} className={k >= 2 ? "hidden sm:block" : undefined}>
            <Link href={`/voyages/${t.slug}`} className="group flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block font-bold leading-tight group-hover:text-sky">{t.title}</span>
                <span className="block text-sm text-ink/70">{t.next ? t.next.label : "Nouvelles dates bientôt"}</span>
              </span>
              <span className="price-badge shrink-0 px-3 py-1 font-display font-extrabold">{formatFcfa(t.next?.price ?? t.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Sur mobile, deux voyages au plus : le lien compte les autres. */}
      {trips.length > Math.min(max, 2) && (
        <Link
          href="/voyages"
          className={`mt-3 inline-block font-semibold text-sky underline underline-offset-4 hover:text-sky-deep ${trips.length > max ? "" : "sm:hidden"}`}
        >
          <span className="sm:hidden">{plural(trips.length - Math.min(max, 2), "autre voyage", "autres voyages")}</span>
          <span className="hidden sm:inline">{plural(trips.length - max, "autre voyage", "autres voyages")}</span>
        </Link>
      )}
    </>
  );
}

let cached3D: boolean | null = null;
function canUse3D() {
  if (cached3D === null) cached3D = detect3D();
  return cached3D;
}
function detect3D() {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 3) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Intro({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      <p className="font-script text-3xl text-flame">Au départ de Lomé</p>
      <h1 className={`mt-2 font-extrabold ${compact ? "text-[2.6rem] sm:text-5xl" : "text-4xl md:text-5xl"}`}>
        Vous faites la valise. On s&apos;occupe du reste.
      </h1>
      <p className={`mt-5 max-w-md text-lg text-ink/80 ${compact ? "" : "hidden sm:block"}`}>
        Du Ghana à la Thaïlande, en groupe ou sur mesure : transport, hôtel, activités et assistance compris.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/voyages" className="rounded-full bg-sky px-6 py-3 font-semibold text-white hover:bg-sky-deep">
          Voir les prochains voyages
        </Link>
        <Link href="/reserver" className="rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-cream">
          Réserver ma place
        </Link>
      </div>
    </div>
  );
}

function CountryPanel({ country, trips }: { country: Country; trips: HeroTrip[] }) {
  return (
    <div>
      <p className="font-script text-2xl text-ink">{trips.length ? plural(trips.length, "voyage prévu", "voyages prévus") : "Sur mesure"}</p>
      <h2 className="-mt-1 text-4xl font-extrabold uppercase md:text-5xl">{country.name}</h2>
      <p className="mt-1 text-lg font-semibold">{country.places}</p>
      <p className="mt-3 hidden max-w-md text-ink/80 sm:block">{country.pitch}</p>
      <CountryTrips trips={trips} />
    </div>
  );
}

/** Où en est le voyage : escale où l'avion est posé, vol en cours, destination demandée. */
type JourneyView = { stop: number; leg: { from: number; to: number } | null; target: number };

/**
 * Guide du globe, gardé d'une visite à l'autre dans le navigateur :
 * « auto » = le vol de démonstration a eu lieu, « done » = le visiteur a déjà fait décoller l'avion lui-même.
 */
type Guide = "" | "auto" | "done";
const GUIDE_KEY = "wv-globe-guide";
function readGuide(): Guide {
  try {
    const value = localStorage.getItem(GUIDE_KEY);
    return value === "auto" || value === "done" ? value : "";
  } catch {
    return "";
  }
}
function saveGuide(value: Guide) {
  try {
    localStorage.setItem(GUIDE_KEY, value);
  } catch {
    // stockage indisponible (navigation privée) : le guide reviendra à la prochaine visite
  }
}
/** Délai entre l'apparition du globe et le vol de démonstration, si le visiteur ne touche à rien (en millisecondes). */
const DEMO_DELAY = 1000;

function Journey3D({ trips }: { trips: HeroTrip[] }) {
  const byCountry = useTripsByCountry(trips);
  const sectionRef = useRef<HTMLElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const passRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  // Lus par le globe à chaque image, sans re-rendu.
  const flightRef = useRef<Flight>({ from: 0, to: 1, t: 0, landings: 0 });
  const activeRef = useRef(0);
  // pace : multiplie la durée du prochain vol (le vol de démonstration prend son temps).
  const engine = useRef({ stop: 0, target: 0, flying: false, pace: 1, tween: null as gsap.core.Tween | null });
  const [view, setView] = useState<JourneyView>({ stop: 0, leg: null, target: 0 });
  const [hasFlown, setHasFlown] = useState(false);
  const [guide, setGuide] = useState<Guide>(readGuide);
  const [demoNow, setDemoNow] = useState(false); // le vol de démonstration a eu lieu pendant cette visite
  const [touch] = useState(() => window.matchMedia("(hover: none)").matches);
  const [globeReady, setGlobeReady] = useState(false);
  const onGlobeReady = useCallback(() => setGlobeReady(true), []);

  /** Fait voler l'avion, en ligne droite, de l'escale actuelle vers la destination demandée. */
  const launch = useCallback(function launch() {
    const e = engine.current;
    const from = e.stop;
    const to = e.target;
    if (from === to) {
      e.flying = false;
      setView({ stop: to, leg: null, target: to });
      return;
    }
    e.flying = true;
    const duration = (2 + Math.min(arcAngle(stops[from], stops[to]), 1.2) * 1.6) * e.pace;
    e.pace = 1;
    flightRef.current = { ...flightRef.current, from, to, t: 0 };
    setView({ stop: from, leg: { from, to }, target: to });
    setHasFlown(true);
    // Le ciel se réchauffe au fil du voyage.
    gsap.to(skyRef.current, { backgroundPosition: `50% ${(to / LAST) * 100}%`, duration, ease: "sine.inOut", overwrite: true });
    e.tween = gsap.to(flightRef.current, {
      t: 1,
      duration,
      ease: "power1.inOut",
      onUpdate() {
        const t = flightRef.current.t;
        activeRef.current = t < 0.5 ? from : to;
        passRef.current?.style.setProperty("--t", t.toFixed(3));
      },
      onComplete() {
        e.stop = to;
        e.tween = null;
        // Posé : l'avion se tourne vers l'escale suivante.
        flightRef.current = { from: to, to: to === LAST ? 0 : to + 1, t: 0, landings: flightRef.current.landings + 1 };
        activeRef.current = to;
        launch();
      },
    });
  }, []);

  /** Change la destination ; pendant un vol, l'avion accélère puis repart vers la nouvelle destination. */
  const request = useCallback(
    (target: number) => {
      const e = engine.current;
      e.target = target;
      if (e.flying) {
        e.tween?.timeScale(2);
        setView((v) => ({ ...v, target }));
      } else launch();
    },
    [launch],
  );
  /** Le visiteur pilote lui-même : plus de démonstration ni d'invitation à toucher le billet. */
  const takeControl = useCallback(() => {
    setGuide("done");
    saveGuide("done");
  }, []);
  const next = useCallback(() => {
    const e = engine.current;
    const base = e.flying ? e.target : e.stop;
    takeControl();
    request(base === LAST ? 0 : base + 1);
  }, [request, takeControl]);
  const prev = useCallback(() => {
    const e = engine.current;
    const base = e.flying ? e.target : e.stop;
    if (base === 0) return;
    takeControl();
    request(base - 1);
  }, [request, takeControl]);

  // Vol de démonstration : une seconde après l'apparition du globe (dans la foulée de l'entrée en piqué),
  // l'avion part tout seul vers la première escale, puis une bulle invite à continuer.
  // Une seule fois (le navigateur s'en souvient), et seulement si le globe est à l'écran.
  useEffect(() => {
    if (guide !== "" || !globeReady) return;
    const section = sectionRef.current;
    if (!section) return;
    let visible = false;
    let timer = 0;
    let wait = DEMO_DELAY;
    const arm = () => {
      window.clearTimeout(timer);
      if (!visible || document.hidden) return;
      timer = window.setTimeout(() => {
        const e = engine.current;
        if (e.flying || e.stop !== 0) return;
        saveGuide("auto");
        setGuide("auto");
        setDemoNow(true);
        e.pace = 1.45;
        request(1);
      }, wait);
      wait = 1200; // en revenant sur le globe après être descendu dans la page
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.6;
        arm();
      },
      { threshold: [0, 0.6] },
    );
    observer.observe(section);
    document.addEventListener("visibilitychange", arm);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", arm);
      window.clearTimeout(timer);
    };
  }, [guide, globeReady, request]);

  useEffect(() => {
    const e = engine.current;
    const sky = skyRef.current;
    return () => {
      e.tween?.kill();
      gsap.killTweensOf(sky);
    };
  }, []);

  // Flèches du clavier quand le globe est à l'écran.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft")) return;
      const el = document.activeElement;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const r = sectionRef.current?.getBoundingClientRect();
      if (!r || r.top > window.innerHeight * 0.5 || r.bottom < window.innerHeight * 0.5) return;
      ev.preventDefault();
      if (ev.key === "ArrowRight") next();
      else prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // Glisser le doigt vers la gauche ou la droite pour changer d'escale (le défilement vertical reste libre).
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (ev: React.PointerEvent) => {
    swipe.current = ev.pointerType === "touch" ? { x: ev.clientX, y: ev.clientY } : null;
  };
  const onPointerUp = (ev: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = ev.clientX - s.x;
    const dy = ev.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) next();
      else prev();
    }
  };

  // Invitation à toucher le billet, tant que le visiteur ne l'a pas fait lui-même (après la démonstration).
  const action = touch ? "Touchez le billet" : "Cliquez sur le billet";
  const hint =
    guide === "auto" && !view.leg
      ? demoNow
        ? { text: `À vous ! ${action} pour continuer`, delay: 0.6 }
        : { text: `${action} pour décoller`, delay: 2.4 }
      : null;

  const shown = view.leg ? -1 : view.stop; // panneau et photos affichés (aucun pendant le vol)
  const highlighted = view.leg ? view.target : view.stop;
  const upcoming = view.stop === LAST ? 0 : view.stop + 1;

  // Garde l'escale en cours visible dans la barre (elle défile quand les pays ne tiennent pas tous).
  useEffect(() => {
    const nav = navRef.current;
    const pill = nav?.children[highlighted] as HTMLElement | undefined;
    if (nav && pill) nav.scrollTo({ left: pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2, behavior: "smooth" });
  }, [highlighted]);

  // Quand la barre déborde, ses bords s'estompent du côté où il reste des pays à voir.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const update = () => {
      nav.dataset.moreLeft = String(nav.scrollLeft > 2);
      nav.dataset.moreRight = String(nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(nav);
    nav.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      nav.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Le parcours WonderVibes"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      className="relative -mt-16 h-svh touch-pan-y touch-pinch-zoom overflow-hidden"
    >
      <div
        ref={skyRef}
        className="absolute inset-0 bg-[linear-gradient(180deg,#bfe0fb_0%,#e6f1f7_25%,#fdf7e7_50%,#fde3b8_75%,#f9c58a_100%)] bg-[length:100%_300%] bg-[position:50%_0%]"
      />
      <div className="absolute inset-0">
        <Globe stops={stops} flightRef={flightRef} activeRef={activeRef} onReady={onGlobeReady} />
      </div>
      {/* Photos du pays : à droite sur grand écran, en haut sur mobile (plus petites sur les écrans courts) ; masquées pendant le vol. */}
      <div className="absolute inset-x-5 top-24 h-[34vh] max-md:[@media(max-height:700px)]:top-[4.75rem] max-md:[@media(max-height:700px)]:h-[27vh] md:inset-x-auto md:right-[4%] md:top-[calc(50%-4rem)] md:h-[64vh] md:w-[46%] md:-translate-y-1/2">
        {countries.map((c, k) => (
          <div key={c.id} className="hidden md:block">
            <DestinationCollage photos={c.photos} visible={shown === k + 1} />
          </div>
        ))}
        {countries.map((c, k) => (
          <div key={c.id} className="md:hidden">
            <DestinationCollage photos={c.photos} visible={shown === k + 1} compact />
          </div>
        ))}
      </div>
      <div
        className={`pointer-events-none relative mx-auto flex h-full max-w-6xl items-end px-4 pt-20 transition-[padding] duration-500 md:items-center md:px-5 md:pb-40 ${
          hint ? "pb-[9.75rem]" : "pb-[6.75rem]"
        }`}
      >
        <div className="relative min-h-[15rem] w-full md:min-h-[26rem] md:w-[42%]">
          {[null, ...countries].map((country, k) => (
            <div
              key={k}
              aria-hidden={shown !== k}
              inert={shown !== k}
              className={`absolute inset-0 flex items-end transition-all duration-500 md:items-center ${
                shown === k ? "pointer-events-auto translate-y-0 opacity-100" : "translate-y-8 opacity-0"
              }`}
            >
              <div className={country ? "torn-photo w-full bg-cream/95 p-5 shadow-xl shadow-ink/10 md:p-8" : "w-full rounded-3xl bg-cream/85 p-6 shadow-xl shadow-ink/10 backdrop-blur md:p-8"}>
                {country ? <CountryPanel country={country} trips={byCountry[country.id] ?? []} /> : <Intro />}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {view.leg ? `En vol vers ${names[view.leg.to]}` : `Escale : ${names[view.stop]}`}
      </p>
      {/* Commandes du voyage : billet « escale suivante » et retour. */}
      <div className="pass-enter absolute inset-x-0 bottom-5 md:bottom-[5.5rem]">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 pl-4 pr-[5.5rem] md:relative md:w-max md:p-0">
          {/* Sur grand écran, le bouton retour se place à gauche du billet, qui reste centré. */}
          <PrevStopButton
            className="md:absolute md:right-[calc(100%+0.75rem)]"
            disabled={(view.leg ? view.target : view.stop) === 0}
            onClick={prev}
          />
          <BoardingPass
            passRef={passRef}
            flying={!!view.leg}
            label={view.leg ? "En vol vers" : view.stop === LAST ? "Rentrer à" : "Décoller pour"}
            destination={names[view.leg ? view.target : upcoming]}
            detail={
              view.leg
                ? distanceLabel(kmBetween(view.leg.from, view.leg.to) + kmBetween(view.leg.to, view.target))
                : upcoming === 0
                  ? ""
                  : `${upcoming}/${LAST}`
            }
            nudge={!hasFlown}
            hint={hint}
            onClick={next}
          />
        </div>
      </div>
      <nav
        ref={navRef}
        aria-label="Escales"
        className="escales-bar no-scrollbar absolute inset-x-3 bottom-6 mx-auto hidden w-max max-w-[calc(100vw-30rem)] gap-0.5 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg shadow-ink/10 backdrop-blur md:flex"
      >
        {names.map((label, k) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              takeControl();
              request(k);
            }}
            aria-current={highlighted === k ? "step" : undefined}
            className={`shrink-0 rounded-full px-2 py-1.5 text-[13px] font-semibold transition-colors min-[1440px]:px-2.5 min-[1440px]:text-sm ${
              highlighted === k ? "bg-flame text-white" : "text-ink hover:bg-sand"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
    </section>
  );
}

/** Version légère pour mobile, mouvement réduit ou navigateurs sans WebGL. */
function JourneyLite({ trips }: { trips: HeroTrip[] }) {
  const byCountry = useTripsByCountry(trips);
  const listRef = useRef<HTMLOListElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        planeRef.current,
        { top: "0%" },
        { top: "100%", ease: "none", scrollTrigger: { trigger: listRef.current, start: "top 60%", end: "bottom 60%", scrub: 0.5 } },
      );
    },
    { scope: listRef },
  );

  return (
    <section aria-label="Le parcours WonderVibes" className="mx-auto max-w-6xl px-5 pb-8 pt-12">
      <Intro compact />
      <ol ref={listRef} className="relative mt-14 space-y-12 border-l-2 border-dashed border-flame pl-8">
        <div ref={planeRef} aria-hidden="true" className="absolute -left-[13px] top-0 text-flame">
          <svg viewBox="0 0 24 24" className="h-6 w-6 rotate-180" fill="currentColor">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
          </svg>
        </div>
        {countries.map((c) => (
          <li key={c.id} className="relative">
            <span aria-hidden="true" className="absolute -left-[39px] top-2 h-3.5 w-3.5 rounded-full border-2 border-cream bg-sun" />
            <div className="torn-photo grid aspect-[33/16] grid-cols-3 gap-1 overflow-hidden bg-cream">
              {c.photos.slice(0, 3).map((p) => (
                <div key={p.src} className="relative">
                  <Image src={p.src} alt={p.alt} fill sizes="34vw" className="object-cover" />
                </div>
              ))}
            </div>
            <h2 className="mt-3 text-3xl font-extrabold uppercase">{c.name}</h2>
            <p className="font-semibold">{c.places}</p>
            <CountryTrips trips={byCountry[c.id] ?? []} max={2} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function JourneyHero({ trips }: { trips: HeroTrip[] }) {
  const mode = useSyncExternalStore(
    () => () => {},
    () => (canUse3D() ? "3d" : "lite"),
    () => "lite",
  );
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [mode]);
  return mode === "3d" ? <Journey3D trips={trips} /> : <JourneyLite trips={trips} />;
}
