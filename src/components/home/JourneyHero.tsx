"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { departure, getTrip, journeyOrder, nightsLabel, type DepartureSummary, type Trip } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { TripTag } from "@/components/TripCard";
import { journeyState } from "./journey";
import { DestinationCollage } from "./DestinationCollage";
import { heroAmbiance, heroCover } from "./heroPhotos";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Globe = dynamic(() => import("./Globe"), { ssr: false });

const journeyTrips = journeyOrder.map((slug) => getTrip(slug)!) as Trip[];
const stops = [departure.coords, ...journeyTrips.map((t) => t.coords)];

/** Prochain départ de chaque voyage (par slug), calculé côté serveur. */
type Departures = Record<string, DepartureSummary | null>;

function DateLine({ d }: { d: DepartureSummary | null | undefined }) {
  if (!d) return <>Nouvelles dates bientôt</>;
  return (
    <>
      {d.label}
      {d.others > 0 && ` (+ ${d.others} ${d.others > 1 ? "autres dates" : "autre date"})`}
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
      <h1 className={`mt-2 font-extrabold ${compact ? "text-[2.6rem] sm:text-5xl" : "text-4xl md:text-5xl xl:text-6xl"}`}>
        Vous faites la valise. On s&apos;occupe du reste.
      </h1>
      <p className={`mt-5 max-w-md text-lg text-ink/80 ${compact ? "" : "hidden sm:block"}`}>
        Week-ends et séjours en groupe au Ghana, en Côte d&apos;Ivoire et jusqu&apos;à Cape Town : transport,
        hôtel, activités et assistance compris.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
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

function StopPanel({ trip, d }: { trip: Trip; d: DepartureSummary | null | undefined }) {
  return (
    <div>
      <TripTag />
      <h2 className="-mt-1 text-4xl font-extrabold uppercase md:text-5xl">{trip.title}</h2>
      <p className="mt-2 text-lg font-semibold">
        <DateLine d={d} />, {trip.country}{d && `, ${nightsLabel(d.nights)}`}
      </p>
      <p className="mt-3 hidden max-w-md text-ink/80 sm:block">{trip.pitch}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <p className="price-badge px-4 py-2 font-display text-xl font-extrabold">{formatFcfa(d?.price ?? trip.price)}</p>
        <Link href={`/voyages/${trip.slug}`} className="font-semibold text-sky underline underline-offset-4 hover:text-sky-deep">
          Découvrir le voyage
        </Link>
      </div>
    </div>
  );
}

function Journey3D({ departures }: { departures: Departures }) {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [resting, setResting] = useState(true);
  const restingRef = useRef(true);

  useGSAP(
    () => {
      const proxy = { p: 0 };
      gsap.to(proxy, {
        p: 1,
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom bottom", scrub: 1 },
        onUpdate: () => {
          progressRef.current = proxy.p;
          const { active: a, t } = journeyState(proxy.p, stops.length);
          const r = Math.sin(Math.PI * t) < 0.3;
          if (r !== restingRef.current) {
            restingRef.current = r;
            setResting(r);
          }
          if (a !== activeRef.current) {
            activeRef.current = a;
            setActive(a);
          }
        },
      });
      // Le ciel se réchauffe au fil du voyage.
      gsap.fromTo(
        ".journey-sky",
        { backgroundPosition: "50% 0%" },
        { backgroundPosition: "50% 100%", ease: "none", scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom bottom", scrub: 1 } },
      );
    },
    { scope: sectionRef },
  );

  const goTo = (index: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (range * index) / (stops.length - 1), behavior: "smooth" });
  };

  return (
    <section ref={sectionRef} aria-label="Le parcours WonderVibes" style={{ height: `${stops.length * 100}vh` }} className="relative">
      <div className="journey-sky sticky top-0 h-svh overflow-hidden bg-[linear-gradient(180deg,#bfe0fb_0%,#e6f1f7_25%,#fdf7e7_50%,#fde3b8_75%,#f9c58a_100%)] bg-[length:100%_300%]">
        <div className="absolute inset-0">
          <Globe stops={stops} progressRef={progressRef} activeRef={activeRef} />
        </div>
        {/* Photos de la destination : à droite sur grand écran, en haut sur mobile ; masquées pendant le vol. */}
        <div className="absolute inset-x-5 top-24 h-[34vh] md:inset-x-auto md:right-[4%] md:top-1/2 md:h-[70vh] md:w-[50%] md:-translate-y-[46%]">
          {journeyTrips.map((trip, k) => (
            <div key={trip.slug} className="hidden md:block">
              <DestinationCollage photos={heroAmbiance[trip.slug] ?? trip.ambiance} visible={active === k + 1 && resting} />
            </div>
          ))}
          {journeyTrips.map((trip, k) => (
            <div key={trip.slug} className="md:hidden">
              <DestinationCollage photos={heroAmbiance[trip.slug] ?? trip.ambiance} visible={active === k + 1 && resting} compact />
            </div>
          ))}
        </div>
        <div className="pointer-events-none relative mx-auto flex h-full max-w-6xl items-end px-4 pb-24 pt-20 md:items-center md:px-5 md:pb-0">
          <div className="relative min-h-[15rem] w-full md:min-h-[26rem] md:w-[42%]">
            {[null, ...journeyTrips].map((trip, k) => (
              <div
                key={k}
                aria-hidden={active !== k}
                inert={active !== k}
                className={`absolute inset-0 flex items-end transition-all duration-500 md:items-center ${
                  active === k ? "pointer-events-auto translate-y-0 opacity-100" : k < active ? "-translate-y-8 opacity-0" : "translate-y-8 opacity-0"
                }`}
              >
                <div className={trip ? "torn-photo w-full bg-cream/95 p-5 shadow-xl shadow-ink/10 md:p-8" : "w-full rounded-3xl bg-cream/85 p-6 shadow-xl shadow-ink/10 backdrop-blur md:p-9"}>
                  {trip ? <StopPanel trip={trip} d={departures[trip.slug]} /> : <Intro />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <nav
          aria-label="Escales"
          className="absolute inset-x-3 bottom-5 mx-auto flex max-w-max gap-1 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg shadow-ink/10 backdrop-blur md:bottom-8"
        >
          {["Lomé", ...journeyTrips.map((t) => t.title.split(" × ")[0])].map((label, k) => (
            <button
              key={label}
              type="button"
              onClick={() => goTo(k)}
              aria-current={active === k ? "step" : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                active === k ? "bg-flame text-white" : "text-ink hover:bg-sand"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <p aria-hidden="true" className={`absolute bottom-20 left-1/2 -translate-x-1/2 text-sm font-semibold text-ink/60 transition-opacity md:bottom-24 ${active === 0 ? "opacity-100" : "opacity-0"}`}>
          Faites défiler pour embarquer
        </p>
      </div>
    </section>
  );
}

/** Version légère pour mobile, mouvement réduit ou navigateurs sans WebGL. */
function JourneyLite({ departures }: { departures: Departures }) {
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
        {journeyTrips.map((trip) => (
          <li key={trip.slug} className="relative">
            <span aria-hidden="true" className="absolute -left-[39px] top-2 h-3.5 w-3.5 rounded-full border-2 border-cream bg-sun" />
            <Link href={`/voyages/${trip.slug}`} className="block">
              <div className="torn-photo relative aspect-[33/16] overflow-hidden">
                <Image src={heroCover[trip.slug] ?? trip.cover} alt="" fill sizes="100vw" className="object-cover" />
              </div>
              <p className="mt-3 font-semibold"><DateLine d={departures[trip.slug]} /></p>
              <h2 className="text-3xl font-extrabold uppercase">{trip.title}</h2>
              <p className="price-badge mt-3 inline-block px-3 py-1 font-display font-extrabold">{formatFcfa(departures[trip.slug]?.price ?? trip.price)}</p>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function JourneyHero({ departures }: { departures: Departures }) {
  const mode = useSyncExternalStore(
    () => () => {},
    () => (canUse3D() ? "3d" : "lite"),
    () => "lite",
  );
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [mode]);
  return mode === "3d" ? <Journey3D departures={departures} /> : <JourneyLite departures={departures} />;
}
