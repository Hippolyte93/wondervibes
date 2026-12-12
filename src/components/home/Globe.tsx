"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, Line, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { AFRICA_OUTLINE, MADAGASCAR_OUTLINE } from "./africa";
import { journeyState } from "./journey";

export type GlobeStop = { lat: number; lon: number; image?: string };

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
  const lift = 0.03 + angle * 0.3;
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

function LandDots() {
  const { geometry, texture } = useMemo(() => {
    const pts: number[] = [];
    const step = 1.1;
    for (let lat = -36; lat <= 38; lat += step) {
      const lonStep = step / Math.max(Math.cos(THREE.MathUtils.degToRad(lat)), 0.3);
      for (let lon = -19; lon <= 52; lon += lonStep) {
        if (pointInPolygon(lat, lon, AFRICA_OUTLINE) || pointInPolygon(lat, lon, MADAGASCAR_OUTLINE)) {
          const v = toVec3(lat, lon, R * 1.003);
          pts.push(v.x, v.y, v.z);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    return { geometry: g, texture: new THREE.CanvasTexture(c) };
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial map={texture} alphaTest={0.5} color="#fdf7e7" size={0.014} sizeAttenuation />
    </points>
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

/** Petits nuages qui tournent lentement autour du globe ; la caméra les traverse pendant les vols. */
function Clouds() {
  const group = useRef<THREE.Group>(null);
  const puffs = useMemo(() => {
    const rand = (n: number) => {
      const x = Math.sin(n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };
    const out = [];
    for (let k = 0; out.length < 12 && k < 200; k++) {
      const lat = -45 + rand(k + 1) * 90;
      const lon = -35 + rand(k + 7) * 100;
      // pas de nuage au-dessus des escales d'Afrique de l'Ouest ni de Cape Town
      if ((lat > -2 && lat < 14 && lon > -12 && lon < 10) || (lat < -28 && lat > -40 && lon > 12 && lon < 26)) continue;
      const pos = toVec3(lat, lon, R * (1.07 + rand(k + 3) * 0.06));
      const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, pos.clone().normalize());
      out.push({ pos, quaternion, scale: 0.018 + rand(k + 11) * 0.02 });
    }
    return out;
  }, []);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.012;
  });
  return (
    <group ref={group}>
      {puffs.map((p, k) => (
        <group key={k} position={p.pos} quaternion={p.quaternion} scale={p.scale}>
          {[
            [0, 0, 0, 1],
            [1.1, -0.2, 0.2, 0.75],
            [-1, -0.25, -0.1, 0.7],
            [0.3, 0.1, -0.9, 0.65],
          ].map(([x, y, z, s], i) => (
            <mesh key={i} position={[x, y * 0.5, z]} scale={[s, s * 0.6, s]}>
              <icosahedronGeometry args={[1, 3]} />
              <meshLambertMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} transparent opacity={0.95} />
            </mesh>
          ))}
        </group>
      ))}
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

/** Photo de la destination qui sort du globe au-dessus de l'escale active. */
function PhotoCards({
  stops,
  vecs,
  activeRef,
  progressRef,
}: {
  stops: GlobeStop[];
  vecs: THREE.Vector3[];
  activeRef: RefObject<number>;
  progressRef: RefObject<number>;
}) {
  const withImage = useMemo(() => stops.map((s, k) => ({ ...s, k })).filter((s) => s.image), [stops]);
  const textures = useTexture(withImage.map((s) => s.image!));
  const refs = useRef<(THREE.Group | null)[]>([]);
  useEffect(() => {
    textures.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
  }, [textures]);
  useFrame(({ clock }) => {
    const { t } = journeyState(progressRef.current ?? 0, vecs.length);
    const resting = Math.sin(Math.PI * t) < 0.35;
    refs.current.forEach((g, n) => {
      if (!g) return;
      const k = withImage[n].k;
      const target = activeRef.current === k && resting ? 1 : 0;
      const s = THREE.MathUtils.lerp(g.scale.x, target, 0.1);
      g.scale.setScalar(Math.max(s, 0.0001));
      g.visible = s > 0.01;
      g.position.copy(vecs[k]).multiplyScalar(1.3 + Math.sin(clock.elapsedTime * 1.4) * 0.008);
    });
  });
  return (
    <>
      {withImage.map((s, n) => {
        const tex = textures[n];
        const img = tex.image as HTMLImageElement | undefined;
        const aspect = img?.width ? img.width / img.height : 2;
        const w = 0.46;
        const h = w / aspect;
        return (
          <group
            key={s.k}
            ref={(el) => {
              refs.current[n] = el;
            }}
            scale={0.0001}
          >
            <Billboard>
              <mesh position={[0, 0, -0.002]}>
                <planeGeometry args={[w + 0.03, h + 0.03]} />
                <meshBasicMaterial color="#fdf7e7" />
              </mesh>
              <mesh>
                <planeGeometry args={[w, h]} />
                <meshBasicMaterial map={tex} toneMapped={false} />
              </mesh>
            </Billboard>
          </group>
        );
      })}
    </>
  );
}

/* ---------- Avion et traînée ---------- */

function Plane({ planeRef }: { planeRef: RefObject<THREE.Group | null> }) {
  return (
    <group ref={planeRef}>
      <group scale={1.6}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.009, 0.05, 4, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <boxGeometry args={[0.08, 0.003, 0.018]} />
          <meshStandardMaterial color={FLAME} />
        </mesh>
        <mesh position={[0, 0.009, -0.027]}>
          <boxGeometry args={[0.003, 0.018, 0.012]} />
          <meshStandardMaterial color={FLAME} />
        </mesh>
        <mesh position={[0, 0, -0.027]}>
          <boxGeometry args={[0.032, 0.003, 0.01]} />
          <meshStandardMaterial color={FLAME} />
        </mesh>
      </group>
    </group>
  );
}

const TRAIL = 48;

/* ---------- Scène ---------- */

function Scene({ stops, progressRef, activeRef }: { stops: GlobeStop[]; progressRef: RefObject<number>; activeRef: RefObject<number> }) {
  const vecs = useMemo(() => stops.map((s) => toVec3(s.lat, s.lon)), [stops]);
  const arcs = useMemo(
    () => vecs.slice(0, -1).map((a, k) => Array.from({ length: 65 }, (_, n) => arcPoint(a, vecs[k + 1], n / 64))),
    [vecs],
  );
  const planeRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const pointer = useRef({ x: 0, y: 0 });
  const startTime = useRef<number | null>(null);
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
    tp: new THREE.Vector3(),
    sc: new THREE.Vector3(),
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
    roll: new THREE.Quaternion(),
  });

  // Décale le centre de l'image : globe à droite sur grand écran, en haut sur mobile.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const wide = size.width >= 900;
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.2 : 0, wide ? 0 : size.height * 0.17, size.width, size.height);
    cam.updateProjectionMatrix();
  }, [camera, size]);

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
    if (startTime.current === null) startTime.current = clock.elapsedTime;
    const { i, t } = journeyState(progressRef.current ?? 0, vecs.length);
    const a = vecs[i];
    const b = vecs[i + 1];
    const angle = a.angleTo(b);
    const flying = Math.sin(Math.PI * t);

    // Avion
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
      plane.up.copy(v.up);
      plane.lookAt(v.tp.copy(plane.position).add(v.fwd));
      const bank = Math.sin(clock.elapsedTime * 1.3) * 0.25 * (0.3 + 0.7 * flying);
      plane.quaternion.multiply(v.roll.setFromAxisAngle(Z, bank));
    }

    // Traînée : points blancs le long de l'arc derrière l'avion.
    const trail = trailRef.current;
    if (trail) {
      const len = 0.22 * Math.min(1, t * 4);
      for (let n = 0; n < TRAIL; n++) {
        const f = n / (TRAIL - 1);
        arcPoint(a, b, Math.max(0, t - f * len), v.tp);
        const s = (1 - f) * 0.006 * (0.15 + flying);
        v.m.compose(v.tp, v.q.identity(), v.sc.setScalar(Math.max(s, 0.00001)));
        trail.setMatrixAt(n, v.m);
      }
      trail.instanceMatrix.needsUpdate = true;
    }

    // Caméra : vue orbitale aux escales, poursuite derrière l'avion pendant le vol.
    // Les petits sauts restent en vue large ; le long vol vers Cape Town passe en caméra de poursuite.
    const fly = Math.pow(flying, 0.8) * (0.3 + 0.55 * THREE.MathUtils.clamp(angle / 0.5, 0, 1));
    v.orbit.copy(v.up).multiplyScalar(3.0 + angle * 1.6 * flying);
    v.orbit.y -= 0.5;
    v.chase
      .copy(v.pos)
      .addScaledVector(v.fwd, -(1.0 + angle * 0.9))
      .addScaledVector(v.up, 0.6 + angle * 0.6);
    v.cam.copy(v.orbit).lerp(v.chase, fly);

    // Écran vertical (mobile) : on recule pour voir tout le globe.
    const aspect = sz.width / sz.height;
    if (aspect < 1) v.cam.multiplyScalar(1 + (1 - aspect) * 0.9);

    // Entrée en piqué au chargement.
    const intro = THREE.MathUtils.smootherstep(clock.elapsedTime - startTime.current, 0, 2.6);
    v.cam.multiplyScalar(1 + (1 - intro) * 2.2);

    // Parallaxe au pointeur.
    v.cam.x += pointer.current.x * 0.12;
    v.cam.y -= pointer.current.y * 0.08;

    const k = 1 - Math.exp(-delta * 3.5);
    cam.position.lerp(v.cam, k);
    v.look.set(0, 0, 0).lerp(v.tp.copy(v.pos).addScaledVector(v.fwd, 0.5), fly);
    v.lookNow.lerp(v.look, k);
    cam.lookAt(v.lookNow);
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
      <Line points={AFRICA_OUTLINE.map(([lat, lon]) => toVec3(lat, lon, R * 1.004))} color={SUN} lineWidth={1.6} />
      <Line points={MADAGASCAR_OUTLINE.map(([lat, lon]) => toVec3(lat, lon, R * 1.004))} color={SUN} lineWidth={1.6} />
      <LandDots />
      {arcs.map((pts, k) => (
        <Line key={k} points={pts} color={FLAME} lineWidth={2} dashed dashSize={0.025} gapSize={0.018} transparent opacity={0.75} />
      ))}
      {vecs.map((p, k) => (
        <Marker key={k} position={p} index={k} activeRef={activeRef} home={k === 0} />
      ))}
      <Clouds />
      <Suspense fallback={null}>
        <PhotoCards stops={stops} vecs={vecs} activeRef={activeRef} progressRef={progressRef} />
      </Suspense>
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
  progressRef,
  activeRef,
}: {
  stops: GlobeStop[];
  progressRef: RefObject<number>;
  activeRef: RefObject<number>;
}) {
  const start = toVec3(stops[0].lat, stops[0].lon).multiplyScalar(9);
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 38, position: [start.x, start.y, start.z], near: 0.02, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <Scene stops={stops} progressRef={progressRef} activeRef={activeRef} />
    </Canvas>
  );
}
