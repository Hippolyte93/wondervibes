"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import * as THREE from "three";
import { COUNTRY_SHAPES, LAND } from "./world";

/** Une escale : sa position et, si c'est un pays du globe, la clé de son contour dans world.ts. */
export type GlobeStop = { lat: number; lon: number; shape?: string };

/**
 * Vol en cours, piloté par la page : de l'escale `from` vers l'escale `to`, `t` allant de 0 (départ) à 1 (arrivée).
 * Au repos, `t` vaut 0 et `to` est la prochaine escale (l'avion est tourné vers elle). `landings` compte les atterrissages.
 */
export type Flight = { from: number; to: number; t: number; landings: number };

const R = 1;
const FLAME = "#f25a06";
const SUN = "#f8c214";

export function toVec3(lat: number, lon: number, r = R) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Point sur l'arc entre a et b (vecteurs unitaires), soulevé au milieu selon la distance. */
function arcPoint(a: THREE.Vector3, b: THREE.Vector3, t: number, out = new THREE.Vector3()) {
  const angle = a.angleTo(b);
  const lift = 0.02 + angle * 0.1;
  const h = R + lift * Math.sin(Math.PI * t);
  if (angle < 1e-6) return out.copy(a).multiplyScalar(h);
  const s = Math.sin(angle);
  return out
    .copy(a)
    .multiplyScalar(Math.sin((1 - t) * angle) / s)
    .addScaledVector(b, Math.sin(t * angle) / s)
    .normalize()
    .multiplyScalar(h);
}

function pointInPolygon(lat: number, lon: number, poly: readonly (readonly [number, number])[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* ---------- Globe ---------- */

function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { color: { value: new THREE.Color("#7fc4ff") } },
        vertexShader: `varying vec3 vN; varying vec3 vP;
          void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 color; varying vec3 vN; varying vec3 vP;
          void main(){ float d = -dot(vN, normalize(-vP)); float a = smoothstep(0.0, 0.6, d) * 0.55; gl_FragColor = vec4(color, a); }`,
      }),
    [],
  );
  return (
    <mesh scale={1.14} material={material}>
      <sphereGeometry args={[R, 64, 64]} />
    </mesh>
  );
}

/** Contours des pays des escales, avec leur cadre (pour écarter vite les points qui n'y sont pas). */
const SHAPES = Object.values(COUNTRY_SHAPES).map(({ outline }) => {
  const lats = outline.flat().map(([lat]) => lat);
  const lons = outline.flat().map(([, lon]) => lon);
  return { outline, box: [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)] as const };
});
const inStopCountry = (lat: number, lon: number) =>
  SHAPES.some(({ outline, box }) => lat >= box[0] && lat <= box[1] && lon >= box[2] && lon <= box[3] && outline.some((ring) => pointInPolygon(lat, lon, ring)));

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(16, 16, 14, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

/** Les terres du monde en pointillés (grille de world.ts), sauf les pays des escales, dessinés à part. */
function LandDots({ texture }: { texture: THREE.Texture }) {
  const geometry = useMemo(() => {
    const bytes = Uint8Array.from(atob(LAND.bits), (ch) => ch.charCodeAt(0));
    const pts: number[] = [];
    let bit = 0;
    for (let lat = LAND.latMin; lat <= LAND.latMax + 1e-9; lat += LAND.step) {
      const n = Math.floor(360 / (LAND.step / Math.max(Math.cos((lat * Math.PI) / 180), 0.3)));
      for (let c = 0; c < n; c++, bit++) {
        if (!(bytes[bit >> 3] & (1 << (bit & 7)))) continue;
        const lon = -180 + ((c + 0.5) * 360) / n;
        if (inStopCountry(lat, lon)) continue;
        const v = toVec3(lat, lon, R * 1.003);
        pts.push(v.x, v.y, v.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial map={texture} alphaTest={0.5} color="#fdf7e7" size={0.014} sizeAttenuation />
    </points>
  );
}

/** Un pays d'escale : points serrés et contour jaunes, qui s'allument quand l'avion s'y pose. */
function CountryShape({ shape, index, activeRef, texture }: { shape: string; index: number; activeRef: RefObject<number>; texture: THREE.Texture }) {
  const { outline, dots } = COUNTRY_SHAPES[shape];
  const geometry = useMemo(() => {
    const pts: number[] = [];
    for (let k = 0; k < dots.length; k += 2) {
      const v = toVec3(dots[k], dots[k + 1], R * 1.004);
      pts.push(v.x, v.y, v.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [dots]);
  const rings = useMemo(() => outline.map((ring) => ring.map(([lat, lon]) => toVec3(lat, lon, R * 1.005))), [outline]);
  const material = useRef<THREE.PointsMaterial>(null);
  const lines = useRef<(ComponentRef<typeof Line> | null)[]>([]);
  const level = useRef(0);
  useFrame(() => {
    const target = activeRef.current === index ? 1 : 0;
    level.current += (target - level.current) * 0.08;
    const l = level.current;
    if (material.current) {
      material.current.opacity = 0.75 + 0.25 * l;
      material.current.size = 0.012 + 0.006 * l;
    }
    for (const line of lines.current) {
      if (!line) continue;
      line.material.opacity = 0.5 + 0.5 * l;
      line.material.linewidth = 1.1 + 1.5 * l;
    }
  });
  return (
    <group>
      <points geometry={geometry}>
        <pointsMaterial ref={material} map={texture} alphaTest={0.3} color={SUN} size={0.012} sizeAttenuation transparent opacity={0.75} />
      </points>
      {rings.map((pts, k) => (
        <Line key={k} ref={(el) => void (lines.current[k] = el)} points={pts} color={SUN} lineWidth={1.1} transparent opacity={0.5} />
      ))}
    </group>
  );
}

function Graticule() {
  const lines = useMemo(() => {
    const out: THREE.Vector3[][] = [];
    for (let lat = -60; lat <= 60; lat += 20) {
      const ring: THREE.Vector3[] = [];
      for (let lon = -180; lon <= 180; lon += 5) ring.push(toVec3(lat, lon, R * 1.001));
      out.push(ring);
    }
    for (let lon = -180; lon < 180; lon += 20) {
      const m: THREE.Vector3[] = [];
      for (let lat = -90; lat <= 90; lat += 5) m.push(toVec3(lat, lon, R * 1.001));
      out.push(m);
    }
    return out;
  }, []);
  return (
    <>
      {lines.map((pts, k) => (
        <Line key={k} points={pts} color="#fdf7e7" lineWidth={0.6} transparent opacity={0.1} />
      ))}
    </>
  );
}

const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** Nuages autour du globe, en une seule géométrie instanciée ; la caméra les survole pendant les vols. */
function Clouds({ avoid }: { avoid: THREE.Vector3[] }) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const matrices = useMemo(() => {
    const rand = (n: number) => {
      const x = Math.sin(n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };
    // Chaque nuage : quatre boules aplaties.
    const puffs = [
      [0, 0, 0, 1],
      [1.1, -0.2, 0.2, 0.75],
      [-1, -0.25, -0.1, 0.7],
      [0.3, 0.1, -0.9, 0.65],
    ] as const;
    const out: THREE.Matrix4[] = [];
    const cloud = new THREE.Matrix4();
    const local = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const none = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    let count = 0;
    for (let k = 0; count < 30 && k < 600; k++) {
      const lat = -50 + rand(k + 1) * 105;
      const lon = -40 + rand(k + 7) * 160;
      const pos = toVec3(lat, lon, R * (1.07 + rand(k + 3) * 0.07));
      // pas de nuage juste au-dessus d'une escale
      if (avoid.some((v) => v.angleTo(pos) < 0.14)) continue;
      count++;
      q.setFromUnitVectors(UP, pos.clone().normalize());
      cloud.compose(pos, q, s.setScalar(0.016 + rand(k + 11) * 0.02));
      for (const [x, y, z, r] of puffs) out.push(cloud.clone().multiply(local.compose(p.set(x, y * 0.5, z), none, s.set(r, r * 0.6, r))));
    }
    return out;
  }, [avoid]);
  useLayoutEffect(() => {
    const im = mesh.current;
    if (!im) return;
    matrices.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
  }, [matrices]);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.012;
  });
  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, matrices.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 2]} />
        <meshLambertMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} transparent opacity={0.95} />
      </instancedMesh>
    </group>
  );
}

/* ---------- Escales ---------- */

function Marker({ position, index, activeRef, home }: { position: THREE.Vector3; index: number; activeRef: RefObject<number>; home: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Group>(null);
  const { dot, ringPos, q, qBeam } = useMemo(() => {
    const normal = position.clone().normalize();
    return {
      dot: position.clone().multiplyScalar(1.004),
      ringPos: position.clone().multiplyScalar(1.006),
      q: new THREE.Quaternion().setFromUnitVectors(Z, normal),
      qBeam: new THREE.Quaternion().setFromUnitVectors(UP, normal),
    };
  }, [position]);
  useFrame(({ clock }) => {
    const active = activeRef.current === index;
    const pulse = (clock.elapsedTime * 0.9 + index * 0.37) % 1;
    if (ring.current) {
      ring.current.scale.setScalar((active ? 0.02 : 0.012) + pulse * (active ? 0.07 : 0.035));
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * (active ? 0.9 : 0.5);
    }
    if (beam.current) {
      const target = active && !home ? 1 : 0.001;
      beam.current.scale.y += (target - beam.current.scale.y) * 0.12;
    }
  });
  return (
    <group>
      <mesh position={dot}>
        <sphereGeometry args={[home ? 0.016 : 0.011, 16, 16]} />
        <meshBasicMaterial color={home ? FLAME : SUN} />
      </mesh>
      <mesh ref={ring} position={ringPos} quaternion={q}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial color={home ? FLAME : SUN} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group position={dot} quaternion={qBeam}>
        <group ref={beam} scale={[1, 0.001, 1]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.3, 8]} />
            <meshBasicMaterial color={FLAME} transparent opacity={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ---------- Avion, ombre et traînée ---------- */

/** Un petit avion de ligne aux couleurs de l'agence (nez vers +Z). */
function Plane({ planeRef }: { planeRef: RefObject<THREE.Group | null> }) {
  const parts = useMemo(() => {
    const shape = (pts: [number, number][]) => {
      const s = new THREE.Shape();
      pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      s.closePath();
      return s;
    };
    const extrude = (pts: [number, number][], depth: number) => new THREE.ExtrudeGeometry(shape(pts), { depth, bevelEnabled: false });
    return {
      // Vues de dessus, y du dessin vers l'arrière : ailes et empennage en flèche.
      wing: extrude([[0.004, -0.008], [0.05, 0.01], [0.05, 0.016], [0.004, 0.012], [-0.004, 0.012], [-0.05, 0.016], [-0.05, 0.01], [-0.004, -0.008]], 0.0012),
      tailplane: extrude([[0.002, 0.022], [0.018, 0.03], [0.018, 0.034], [0.002, 0.032], [-0.002, 0.032], [-0.018, 0.034], [-0.018, 0.03], [-0.002, 0.022]], 0.001),
      // Vue de côté, x du dessin vers l'arrière : la dérive.
      fin: extrude([[0.018, 0.004], [0.033, 0.004], [0.036, 0.022], [0.03, 0.022]], 0.001),
    };
  }, []);
  return (
    <group ref={planeRef}>
      <group scale={1.6}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.0062, 0.05, 6, 16]} />
          <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.0032, 0.025]} scale={[1, 0.55, 1.3]}>
          <sphereGeometry args={[0.0042, 12, 8]} />
          <meshStandardMaterial color="#1b2a3a" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh geometry={parts.wing} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.0025, 0]}>
          <meshStandardMaterial color="#eef3f8" roughness={0.4} />
        </mesh>
        <mesh geometry={parts.tailplane} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
          <meshStandardMaterial color="#eef3f8" roughness={0.4} />
        </mesh>
        <mesh geometry={parts.fin} rotation={[0, Math.PI / 2, 0]} position={[-0.0005, 0, 0]}>
          <meshStandardMaterial color={FLAME} roughness={0.45} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.019, -0.0055, 0.006]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.0026, 0.0022, 0.012, 12]} />
            <meshStandardMaterial color={FLAME} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function softShadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(6,30,60,0.85)");
  g.addColorStop(1, "rgba(6,30,60,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const TRAIL = 64;
const FOV = 38;

/* ---------- Scène ---------- */

function Scene({
  stops,
  flightRef,
  activeRef,
  onReady,
}: {
  stops: GlobeStop[];
  flightRef: RefObject<Flight>;
  activeRef: RefObject<number>;
  onReady?: () => void;
}) {
  const vecs = useMemo(() => stops.map((s) => toVec3(s.lat, s.lon)), [stops]);
  const texture = useMemo(() => dotTexture(), []);
  const shadowTexture = useMemo(() => softShadowTexture(), []);
  const arcs = useMemo(
    () => vecs.slice(0, -1).map((a, k) => Array.from({ length: 65 }, (_, n) => arcPoint(a, vecs[k + 1], n / 64))),
    [vecs],
  );
  const planeRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const pathRef = useRef<ComponentRef<typeof Line>>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const startTime = useRef<number | null>(null);
  const memo = useRef({ path: "", pathLevel: 0, landings: 0, rippleAt: -10, placed: false, frame: 1 });
  const scratch = useRef({
    pos: new THREE.Vector3(),
    ahead: new THREE.Vector3(),
    fwd: new THREE.Vector3(),
    up: new THREE.Vector3(),
    orbit: new THREE.Vector3(),
    chase: new THREE.Vector3(),
    cam: new THREE.Vector3(),
    look: new THREE.Vector3(),
    lookNow: new THREE.Vector3(),
    camUp: new THREE.Vector3(),
    tp: new THREE.Vector3(),
    sc: new THREE.Vector3(),
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
    roll: new THREE.Quaternion(),
  });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame(({ clock, camera: cam, size: sz }, delta) => {
    const v = scratch.current;
    const mem = memo.current;
    const f = flightRef.current;
    if (startTime.current === null) {
      // Première image : le globe est à l'écran (la page peut lancer le vol de démonstration).
      startTime.current = clock.elapsedTime;
      onReady?.();
    }
    const a = vecs[f.from];
    const b = vecs[f.to === f.from ? (f.from + 1) % vecs.length : f.to];
    const t = f.t;
    const angle = a.angleTo(b);
    const flying = Math.sin(Math.PI * t);
    const k = 1 - Math.exp(-delta * 3.5);

    // Avion : position sur l'arc, orientation lissée (il pivote en douceur vers la prochaine escale).
    arcPoint(a, b, t, v.pos);
    arcPoint(a, b, Math.min(t + 0.015, 1), v.ahead);
    if (t > 0.985) v.ahead.copy(v.pos).sub(arcPoint(a, b, 0.97, v.tp)).add(v.pos);
    v.fwd.copy(v.ahead).sub(v.pos).normalize();
    v.up.copy(v.pos).normalize();
    const plane = planeRef.current;
    if (plane) {
      // À l'escale, l'avion flotte juste au-dessus du point.
      const hover = (1 - flying) * 0.05;
      plane.position.copy(v.pos).addScaledVector(v.up, hover + Math.sin(clock.elapsedTime * 2) * 0.004);
      v.m.lookAt(v.tp.copy(plane.position).add(v.fwd), plane.position, v.up);
      v.q.setFromRotationMatrix(v.m);
      const bank = Math.sin(clock.elapsedTime * 1.3) * 0.2 * (0.3 + 0.7 * flying);
      v.q.multiply(v.roll.setFromAxisAngle(Z, bank));
      if (mem.placed) plane.quaternion.slerp(v.q, 1 - Math.exp(-delta * 7));
      else plane.quaternion.copy(v.q);
      mem.placed = true;

      // Ombre douce sur le globe, qui s'efface quand l'avion prend de l'altitude.
      const shadow = shadowRef.current;
      if (shadow) {
        const altitude = plane.position.length() - R;
        shadow.position.copy(v.up).multiplyScalar(R * 1.004);
        shadow.quaternion.setFromUnitVectors(Z, v.up);
        shadow.scale.setScalar(0.11 + altitude * 0.5);
        (shadow.material as THREE.MeshBasicMaterial).opacity = 0.5 * THREE.MathUtils.clamp(1 - altitude * 4, 0, 1);
      }
    }

    // Traînée : points blancs le long de l'arc derrière l'avion.
    const trail = trailRef.current;
    if (trail) {
      const len = 0.3 * Math.min(1, t * 4);
      for (let n = 0; n < TRAIL; n++) {
        const s = n / (TRAIL - 1);
        arcPoint(a, b, Math.max(0, t - s * len), v.tp);
        const r = (1 - s) * 0.0065 * (0.1 + flying);
        v.m.compose(v.tp, v.q.identity(), v.sc.setScalar(Math.max(r, 0.00001)));
        trail.setMatrixAt(n, v.m);
      }
      trail.instanceMatrix.needsUpdate = true;
    }

    // Trajet du vol en cours : pointillés lumineux qui défilent dans le sens du vol.
    const path = pathRef.current;
    if (path) {
      const key = `${f.from}>${f.to}`;
      if (key !== mem.path) {
        mem.path = key;
        const pts: number[] = [];
        for (let n = 0; n <= 64; n++) {
          arcPoint(a, b, n / 64, v.tp);
          pts.push(v.tp.x, v.tp.y, v.tp.z);
        }
        path.geometry.setPositions(pts);
        path.computeLineDistances();
      }
      mem.pathLevel += ((t > 0 && t < 1 ? 1 : 0) - mem.pathLevel) * (1 - Math.exp(-delta * 4));
      path.material.opacity = mem.pathLevel;
      path.material.dashOffset -= delta * 0.12;
      path.visible = mem.pathLevel > 0.01;
    }

    // Atterrissage : une onde jaune s'élargit autour de l'escale.
    const ripple = rippleRef.current;
    if (ripple) {
      if (f.landings !== mem.landings) {
        mem.landings = f.landings;
        mem.rippleAt = clock.elapsedTime;
        ripple.position.copy(a).multiplyScalar(R * 1.006);
        ripple.quaternion.setFromUnitVectors(Z, a);
      }
      const p = (clock.elapsedTime - mem.rippleAt) / 1.6;
      ripple.visible = p >= 0 && p < 1;
      if (ripple.visible) {
        ripple.scale.setScalar(0.02 + p * 0.16);
        (ripple.material as THREE.MeshBasicMaterial).opacity = 0.9 * Math.pow(1 - p, 1.5);
      }
    }

    // Caméra : vue d'ensemble aux escales ; en vol, elle plonge derrière l'avion et le suit, l'horizon à plat
    // (un peu plus haut et plus loin pour les longs vols, pour voir la Terre s'arrondir).
    const aspect = sz.width / sz.height;
    const reach = aspect < 1 ? 1 + (1 - aspect) * 1.2 : 1; // écran vertical : un peu plus de recul
    const fly = Math.pow(flying, 0.6) * (0.94 + 0.03 * THREE.MathUtils.clamp(angle / 0.6, 0, 1));
    v.orbit.copy(v.up).multiplyScalar(3.0);
    v.orbit.y -= 0.5;
    // Écran vertical (mobile) : on recule pour voir tout le globe aux escales.
    if (aspect < 1) v.orbit.multiplyScalar(1 + (1 - aspect) * 0.9);
    // Entrée en piqué au chargement. Elle ne touche que la vue d'ensemble : si l'avion décolle pendant l'entrée
    // (vol de démonstration), la caméra plonge directement de l'espace jusque derrière lui.
    const intro = THREE.MathUtils.smootherstep(clock.elapsedTime - startTime.current, 0, 2.6);
    v.orbit.multiplyScalar(1 + (1 - intro) * 2.2);
    v.chase
      .copy(v.pos)
      .addScaledVector(v.fwd, -(0.45 + angle * 0.25) * reach)
      .addScaledVector(v.up, (0.14 + angle * 0.35) * reach);
    v.cam.copy(v.orbit).lerp(v.chase, fly);

    // Parallaxe au pointeur (pas pendant le vol, pour que l'avion reste net à l'écran).
    v.cam.x += pointer.current.x * 0.12 * (1 - fly);
    v.cam.y -= pointer.current.y * 0.08 * (1 - fly);

    cam.position.lerp(v.cam, k);
    // Visée : un peu devant l'avion, plus bas pour les longs vols (on voit la Terre défiler sous l'avion).
    v.look.set(0, 0, 0).lerp(v.tp.copy(v.pos).addScaledVector(v.fwd, 0.45).addScaledVector(v.up, -(0.04 + angle * 0.25)), fly);
    v.lookNow.lerp(v.look, k);
    // En vol, l'image tourne avec l'avion : il file vers le haut de l'écran, l'horizon reste à plat, quel que soit le cap.
    v.camUp.copy(v.up).add(v.fwd).normalize();
    v.camUp.lerp(UP, 1 - fly).normalize();
    cam.up.lerp(v.camUp, k).normalize();
    cam.lookAt(v.lookNow);

    // Cadrage : globe à droite (grand écran) ou en haut (mobile) pour laisser la place aux textes ;
    // pendant le vol, quand les textes sont masqués, l'avion passe au centre, un peu au-dessus du billet.
    // L'angle de vue s'ouvre avec la vitesse.
    const persp = cam as THREE.PerspectiveCamera;
    const wide = sz.width >= 900;
    const frame = 1 - Math.min(1, fly * 1.2);
    mem.frame += (frame - mem.frame) * k;
    persp.fov += (FOV + 8 * flying - persp.fov) * k;
    const offsetX = wide ? -sz.width * 0.2 * mem.frame : 0;
    const offsetY = (wide ? 0 : sz.height * 0.17 * mem.frame) + sz.height * 0.1 * (1 - mem.frame);
    persp.setViewOffset(sz.width, sz.height, offsetX, offsetY, sz.width, sz.height);
    persp.updateProjectionMatrix();
  });

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[3, 2, 4]} intensity={1.8} />
      <hemisphereLight args={["#ffffff", "#bfe0fb", 0.4]} />
      <mesh>
        <sphereGeometry args={[R, 96, 96]} />
        <meshStandardMaterial color="#1767b5" roughness={0.75} />
      </mesh>
      <Atmosphere />
      <Graticule />
      <LandDots texture={texture} />
      {stops.map((s, k) => s.shape && <CountryShape key={s.shape} shape={s.shape} index={k} activeRef={activeRef} texture={texture} />)}
      {arcs.map((pts, k) => (
        <Line key={k} points={pts} color={FLAME} lineWidth={1.6} dashed dashSize={0.025} gapSize={0.018} transparent opacity={0.45} />
      ))}
      <Line ref={pathRef} points={[[0, 0, 0], [0, 0, 0.001]]} color={FLAME} lineWidth={3} dashed dashSize={0.03} gapSize={0.015} transparent opacity={0} />
      {vecs.map((p, k) => (
        <Marker key={k} position={p} index={k} activeRef={activeRef} home={k === 0} />
      ))}
      <mesh ref={rippleRef} visible={false}>
        <ringGeometry args={[0.82, 1, 48]} />
        <meshBasicMaterial color={SUN} transparent depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Clouds avoid={vecs} />
      <mesh ref={shadowRef}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTexture} transparent depthWrite={false} />
      </mesh>
      <instancedMesh ref={trailRef} args={[undefined, undefined, TRAIL]} frustumCulled={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </instancedMesh>
      <Plane planeRef={planeRef} />
    </>
  );
}

export default function Globe({
  stops,
  flightRef,
  activeRef,
  onReady,
}: {
  stops: GlobeStop[];
  flightRef: RefObject<Flight>;
  activeRef: RefObject<number>;
  /** Appelé une fois, à la première image affichée. */
  onReady?: () => void;
}) {
  const start = toVec3(stops[0].lat, stops[0].lon).multiplyScalar(9);
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: FOV, position: [start.x, start.y, start.z], near: 0.02, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Scene stops={stops} flightRef={flightRef} activeRef={activeRef} onReady={onReady} />
    </Canvas>
  );
}
