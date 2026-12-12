const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

function smootherstep(x: number, min: number, max: number) {
  const t = clamp((x - min) / (max - min), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Progression lissée : l'avion reste un moment à chaque escale avant de repartir. */
export function journeyState(progress: number, stops: number) {
  const seg = clamp(progress, 0, 1) * (stops - 1);
  const i = Math.min(Math.floor(seg), stops - 2);
  const f = seg - i;
  const t = smootherstep(f, 0.22, 0.78);
  return { i, t, active: f < 0.5 ? i : i + 1 };
}
