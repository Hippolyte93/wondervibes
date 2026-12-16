"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { departure, type DepartureSummary } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { journeyState } from "./journey";
import { DestinationCollage } from "./DestinationCollage";
import { countries, countryOf, type Country } from "./countries";
import type { GlobeStop } from "./Globe";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Globe = dynamic(() => import("./Globe"), { ssr: false });

const stops: GlobeStop[] = [departure.coords, ...countries.map((c) => ({ ...c.coords, shape: c.id }))];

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
      <h1 className={`mt-2 font-extrabold ${compact ? "text-[2.6rem] sm:text-5xl" : "text-4xl md:text-5xl xl:text-6xl"}`}>
        Vous faites la valise. On s&apos;occupe du reste.
      </h1>
      <p className={`mt-5 max-w-md text-lg text-ink/80 ${compact ? "" : "hidden sm:block"}`}>
        Du Ghana à la Thaïlande, en groupe ou sur mesure : transport, hôtel, activités et assistance compris.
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

function Journey3D({ trips }: { trips: HeroTrip[] }) {
  const byCountry = useTripsByCountry(trips);
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const navRef = useRef<HTMLElement>(null);

  // Garde l'escale en cours visible dans la barre (elle défile quand les pays ne tiennent pas tous).
  useEffect(() => {
    const nav = navRef.current;
    const pill = nav?.children[active] as HTMLElement | undefined;
    if (nav && pill) nav.scrollTo({ left: pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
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
    <section ref={sectionRef} aria-label="Le parcours WonderVibes" style={{ height: `${stops.length * 80}vh` }} className="relative">
      <div className="journey-sky sticky top-0 h-svh overflow-hidden bg-[linear-gradient(180deg,#bfe0fb_0%,#e6f1f7_25%,#fdf7e7_50%,#fde3b8_75%,#f9c58a_100%)] bg-[length:100%_300%]">
        <div className="absolute inset-0">
          <Globe stops={stops} progressRef={progressRef} activeRef={activeRef} />
        </div>
        {/* Photos du pays : à droite sur grand écran, en haut sur mobile ; masquées pendant le vol. */}
        <div className="absolute inset-x-5 top-24 h-[34vh] md:inset-x-auto md:right-[4%] md:top-1/2 md:h-[70vh] md:w-[46%] md:-translate-y-[48%]">
          {countries.map((c, k) => (
            <div key={c.id} className="hidden md:block">
              <DestinationCollage photos={c.photos} visible={active === k + 1 && resting} />
            </div>
          ))}
          {countries.map((c, k) => (
            <div key={c.id} className="md:hidden">
              <DestinationCollage photos={c.photos} visible={active === k + 1 && resting} compact />
            </div>
          ))}
        </div>
        <div className="pointer-events-none relative mx-auto flex h-full max-w-6xl items-end px-4 pb-24 pt-20 md:items-center md:px-5 md:pb-0">
          <div className="relative min-h-[15rem] w-full md:min-h-[26rem] md:w-[42%]">
            {[null, ...countries].map((country, k) => (
              <div
                key={k}
                aria-hidden={active !== k}
                inert={active !== k}
                className={`absolute inset-0 flex items-end transition-all duration-500 md:items-center ${
                  active === k ? "pointer-events-auto translate-y-0 opacity-100" : k < active ? "-translate-y-8 opacity-0" : "translate-y-8 opacity-0"
                }`}
              >
                <div className={country ? "torn-photo w-full bg-cream/95 p-5 shadow-xl shadow-ink/10 md:p-8" : "w-full rounded-3xl bg-cream/85 p-6 shadow-xl shadow-ink/10 backdrop-blur md:p-9"}>
                  {country ? <CountryPanel country={country} trips={byCountry[country.id] ?? []} /> : <Intro />}
                </div>
              </div>
            ))}
          </div>
        </div>
        <nav
          ref={navRef}
          aria-label="Escales"
          className="no-scrollbar absolute inset-x-3 bottom-5 mx-auto flex w-max max-w-[calc(100%-1.5rem)] gap-0.5 overflow-x-auto rounded-full bg-white/90 p-1.5 shadow-lg shadow-ink/10 backdrop-blur md:bottom-8 md:max-w-[calc(100vw-30rem)]"
        >
          {["Lomé", ...countries.map((c) => c.name)].map((label, k) => (
            <button
              key={label}
              type="button"
              onClick={() => goTo(k)}
              aria-current={active === k ? "step" : undefined}
              className={`shrink-0 rounded-full px-2.5 py-1.5 text-sm font-semibold transition-colors ${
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
