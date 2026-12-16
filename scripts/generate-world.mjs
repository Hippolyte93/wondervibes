// Génère src/components/home/world.ts : points des terres émergées et contours des pays du globe d'accueil.
// Données : Natural Earth (domaine public), via le paquet world-atlas.
// Utilisation (une seule fois, après avoir changé la liste des pays) :
//   npm i --no-save world-atlas@2 topojson-client@3 d3-geo@3 && node scripts/generate-world.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoArea, geoBounds, geoContains } from "d3-geo";

const require = createRequire(import.meta.url);
const read = (f) => JSON.parse(readFileSync(require.resolve(`world-atlas/${f}`)));

// Pays du globe : identifiant ISO numérique dans Natural Earth, et point qui doit être dans la partie gardée (îles).
const COUNTRIES = {
  ghana: { iso: "288" },
  "cote-d-ivoire": { iso: "384" },
  senegal: { iso: "686" },
  maroc: { iso: "504" },
  dubai: { iso: "784" },
  thailande: { iso: "764" },
  seychelles: { iso: "690" },
  kenya: { iso: "404" },
  zanzibar: { iso: "834", only: [39.3, -6.1] }, // seulement l'île de Zanzibar (Unguja), pas toute la Tanzanie
  "afrique-du-sud": { iso: "710" },
  "sao-tome": { iso: "678" },
};

const r2 = (v) => Math.round(v * 100) / 100;

// ─── Terres : une grille de points, codée en bits (1 = terre) ───
const land = feature(read("land-110m.json"), read("land-110m.json").objects.land);
const LAT_MIN = -56, LAT_MAX = 78, STEP = 1.1;
const bits = [];
let count = 0;
for (let lat = LAT_MIN; lat <= LAT_MAX + 1e-9; lat += STEP) {
  const n = Math.floor(360 / (STEP / Math.max(Math.cos((lat * Math.PI) / 180), 0.3)));
  for (let c = 0; c < n; c++) {
    const lon = -180 + ((c + 0.5) * 360) / n;
    const on = geoContains(land, [lon, lat]);
    bits.push(on ? 1 : 0);
    count += on;
  }
}
const bytes = new Uint8Array(Math.ceil(bits.length / 8));
bits.forEach((b, i) => b && (bytes[i >> 3] |= 1 << (i & 7)));
const landB64 = Buffer.from(bytes).toString("base64");

// ─── Pays : contours simplifiés et points serrés pour les faire « s'allumer » ───
const topo = read("countries-50m.json");
const all = feature(topo, topo.objects.countries).features;
const out = {};
for (const [id, { iso, only }] of Object.entries(COUNTRIES)) {
  const f = all.find((x) => x.id === iso);
  if (!f) throw new Error(`Pays introuvable : ${id}`);
  let polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  if (only) polys = polys.filter((p) => geoContains({ type: "Polygon", coordinates: p }, only));
  // On garde les parties qui comptent (la plus grande, et les îles d'au moins 3 % de sa surface).
  const areas = polys.map((p) => geoArea({ type: "Polygon", coordinates: p }));
  const max = Math.max(...areas);
  polys = polys.filter((_, k) => areas[k] >= max * 0.03);
  const shape = { type: "MultiPolygon", coordinates: polys };
  const outline = polys.map((p) => {
    const ring = [];
    for (const [lon, lat] of p[0]) {
      const pt = [r2(lat), r2(lon)];
      const last = ring[ring.length - 1];
      // Un point tous les ~0,12° suffit à l'échelle du globe.
      if (!last || Math.hypot(last[0] - pt[0], last[1] - pt[1]) > 0.12) ring.push(pt);
    }
    if (ring.length > 2) ring.push(ring[0]); // contour fermé
    return ring;
  });
  const [[w, s], [e, n]] = geoBounds(shape);
  const step = Math.min(Math.max(Math.sqrt(((e - w) * (n - s)) / 90), 0.03), 0.5);
  const dots = [];
  for (let lat = s + step / 2; lat < n; lat += step) {
    const ls = step / Math.max(Math.cos((lat * Math.PI) / 180), 0.3);
    for (let lon = w + ls / 2; lon < e; lon += ls) if (geoContains(shape, [lon, lat])) dots.push(r2(lat), r2(lon));
  }
  if (dots.length < 12) {
    // Très petite île : quelques points autour de son centre.
    for (const ring of outline) for (const [la, lo] of ring) dots.push(la, lo);
  }
  out[id] = { outline, dots };
  console.log(id, "contour:", outline.map((r) => r.length).join("+"), "points:", dots.length / 2, "pas:", step.toFixed(2));
}

const ts = `// Généré par scripts/generate-world.mjs (Natural Earth, domaine public). Ne pas modifier à la main.

/** Grille des terres émergées : une ligne tous les ${STEP}° de latitude, un bit par point (1 = terre). */
export const LAND = { latMin: ${LAT_MIN}, latMax: ${LAT_MAX}, step: ${STEP}, bits: "${landB64}" };

/** Contours [latitude, longitude] et points (latitude, longitude, à plat) des pays du globe. */
export const COUNTRY_SHAPES: Record<string, { outline: [number, number][][]; dots: number[] }> = ${JSON.stringify(out)};
`;
writeFileSync(new URL("../src/components/home/world.ts", import.meta.url), ts);
console.log("terres:", count, "points sur", bits.length, "·", (ts.length / 1024).toFixed(1), "Ko");
