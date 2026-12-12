"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { departure, getTrip, journeyOrder, type Trip } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { TripTag } from "@/components/TripCard";
import { journeyState } from "./journey";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Globe = dynamic(() => import("./Globe"), { ssr: false });

const journeyTrips = journeyOrder.map((slug) => getTrip(slug)!) as Trip[];
const stops = [departure.coords, ...journeyTrips.map((t) => t.coords)];

let cached3D: boolean | null = null;
function canUse3D() {
  if (cached3D === null) cached3D = detect3D();
  return cached3D;
}
function detect3D() {
  if (!window.matchMedia("(min-width: 900px)").matches) return false;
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
      <h1 className={`mt-2 font-extrabold ${compact ? "text-[2.6rem] sm:text-5xl" : "text-5xl xl:text-6xl"}`}>
        Vous faites la valise. On s&apos;occupe du reste.
      </h1>
      <p className="mt-5 max-w-md text-lg text-ink/80">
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

function StopPanel({ trip }: { trip: Trip }) {
  return (
    <div>
      <div className="torn-photo relative aspect-[33/16] w-full max-w-md overflow-hidden">
        <Image src={trip.cover} alt="" fill sizes="28rem" className="object-cover" />
      </div>
      <div className="mt-4">
        <TripTag />
        <h2 className="-mt-1 text-5xl font-extrabold uppercase">{trip.title}</h2>
        <p className="mt-2 text-lg font-semibold">
          {trip.datesLabel}, {trip.country}
        </p>
        <p className="mt-3 max-w-md text-ink/80">{trip.pitch}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <p className="price-badge px-4 py-2 font-display text-xl font-extrabold">{formatFcfa(trip.price)}</p>
          <Link href={`/voyages/${trip.slug}`} className="font-semibold text-sky underline underline-offset-4 hover:text-sky-deep">
            Découvrir le voyage
          </Link>
        </div>
      </div>
    </div>
  );
}

function Journey3D() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useGSAP(
    () => {
      const proxy = { p: 0 };
      gsap.to(proxy, {
        p: 1,
        ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top top", end: "bottom bottom", scrub: 0.8 },
        onUpdate: () => {
          progressRef.current = proxy.p;
          const a = journeyState(proxy.p, stops.length).active;
          if (a !== activeRef.current) {
            activeRef.current = a;
            setActive(a);
          }
        },
      });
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
    <section ref={sectionRef} aria-label="Le parcours WonderVibes" style={{ height: `${stops.length * 90}vh` }} className="relative">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-y-0 right-0 w-[58%]">
          <Globe stops={stops} progressRef={progressRef} />
        </div>
        <div className="relative mx-auto flex h-full max-w-6xl items-center px-5 pt-16">
          <div className="relative w-[40%] min-h-[30rem]">
            {[null, ...journeyTrips].map((trip, k) => (
              <div
                key={k}
                aria-hidden={active !== k}
                inert={active !== k}
                className={`absolute inset-0 flex items-center transition-all duration-500 ${
                  active === k ? "translate-y-0 opacity-100" : k < active ? "-translate-y-6 opacity-0" : "translate-y-6 opacity-0"
                }`}
              >
                {trip ? <StopPanel trip={trip} /> : <Intro />}
              </div>
            ))}
          </div>
        </div>
        <nav aria-label="Escales" className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/90 p-1.5 shadow-lg shadow-ink/10 backdrop-blur">
          {["Lomé", ...journeyTrips.map((t) => t.title.split(" × ")[0])].map((label, k) => (
            <button
              key={label}
              type="button"
              onClick={() => goTo(k)}
              aria-current={active === k ? "step" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                active === k ? "bg-flame text-white" : "text-ink hover:bg-sand"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

/** Version légère pour mobile, mouvement réduit ou navigateurs sans WebGL. */
function JourneyLite() {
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
                <Image src={trip.cover} alt="" fill sizes="100vw" className="object-cover" />
              </div>
              <p className="mt-3 font-semibold">{trip.datesLabel}</p>
              <h2 className="text-3xl font-extrabold uppercase">{trip.title}</h2>
              <p className="price-badge mt-3 inline-block px-3 py-1 font-display font-extrabold">{formatFcfa(trip.price)}</p>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function JourneyHero() {
  const mode = useSyncExternalStore(
    () => () => {},
    () => (canUse3D() ? "3d" : "lite"),
    () => "lite",
  );
  useEffect(() => {
    ScrollTrigger.refresh();
  }, [mode]);
  return mode === "3d" ? <Journey3D /> : <JourneyLite />;
}
