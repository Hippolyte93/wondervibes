"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { AFRICA_OUTLINE, MADAGASCAR_OUTLINE } from "./africa";
import { journeyState } from "./journey";

export type GlobeStop = { lat: number; lon: number };

const R = 1;

export function toVec3(lat: number, lon: number, r = R) {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Point sur l'arc entre a et b (vecteurs unitaires), soulevé au milieu selon la distance. */
function arcPoint(a: THREE.Vector3, b: THREE.Vector3, t: number, out = new THREE.Vector3()) {
  const angle = a.angleTo(b);
  const lift = 0.02 + angle * 0.28;
  if (angle < 1e-6) return out.copy(a).multiplyScalar(R + lift * Math.sin(Math.PI * t));
  const s = Math.sin(angle);
  out
    .copy(a)
    .multiplyScalar(Math.sin((1 - t) * angle) / s)
    .addScaledVector(b, Math.sin(t * angle) / s)
    .normalize()
    .multiplyScalar(R + lift * Math.sin(Math.PI * t));
  return out;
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

function LandDots() {
  const geometry = useMemo(() => {
    const pts: number[] = [];
    const step = 1.4;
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
    return g;
  }, []);
  const dotTexture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial map={dotTexture} alphaTest={0.5} color="#fdf7e7" size={0.016} sizeAttenuation transparent opacity={0.85} />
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
        <Line key={k} points={pts} color="#fdf7e7" lineWidth={0.6} transparent opacity={0.12} />
      ))}
    </>
  );
}

function Plane({ planeRef }: { planeRef: RefObject<THREE.Group | null> }) {
  return (
    <group ref={planeRef}>
      <group scale={1.7}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.009, 0.05, 4, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <boxGeometry args={[0.075, 0.003, 0.016]} />
          <meshStandardMaterial color="#f25a06" />
        </mesh>
        <mesh position={[0, 0.008, -0.026]}>
          <boxGeometry args={[0.003, 0.016, 0.012]} />
          <meshStandardMaterial color="#f25a06" />
        </mesh>
        <mesh position={[0, 0, -0.026]}>
          <boxGeometry args={[0.03, 0.003, 0.01]} />
          <meshStandardMaterial color="#f25a06" />
        </mesh>
      </group>
    </group>
  );
}

function Scene({ stops, progressRef }: { stops: GlobeStop[]; progressRef: RefObject<number> }) {
  const vecs = useMemo(() => stops.map((s) => toVec3(s.lat, s.lon)), [stops]);
  const arcs = useMemo(
    () =>
      vecs.slice(0, -1).map((a, k) => {
        const b = vecs[k + 1];
        return Array.from({ length: 65 }, (_, n) => arcPoint(a, b, n / 64));
      }),
    [vecs],
  );
  const planeRef = useRef<THREE.Group>(null);
  const scratch = useRef({ pos: new THREE.Vector3(), ahead: new THREE.Vector3(), cam: new THREE.Vector3(), surf: new THREE.Vector3() });

  useFrame(({ camera }, delta) => {
    const tmp = scratch.current;
    const { i, t } = journeyState(progressRef.current ?? 0, vecs.length);
    const a = vecs[i];
    const b = vecs[i + 1];
    arcPoint(a, b, t, tmp.pos);
    arcPoint(a, b, Math.min(t + 0.01, 1), tmp.ahead);
    if (t >= 0.99) tmp.ahead.copy(tmp.pos).add(tmp.pos.clone().sub(arcPoint(a, b, 0.98)));

    const plane = planeRef.current;
    if (plane) {
      plane.position.copy(tmp.pos);
      plane.up.copy(tmp.pos).normalize();
      plane.lookAt(tmp.ahead);
    }

    // La caméra suit l'avion, recule pendant les longs vols.
    const angle = a.angleTo(b);
    const dist = 3.5 + angle * 1.8 * Math.sin(Math.PI * t);
    tmp.surf.copy(tmp.pos).normalize();
    tmp.cam.copy(tmp.surf).multiplyScalar(dist);
    tmp.cam.y -= 0.6; // légère vue plongeante depuis le sud
    const k = 1 - Math.exp(-delta * 4);
    camera.position.lerp(tmp.cam, k);
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 2, 4]} intensity={1.6} />
      <mesh>
        <sphereGeometry args={[R, 64, 64]} />
        <meshStandardMaterial color="#1767b5" roughness={0.85} />
      </mesh>
      <Graticule />
      <Line points={AFRICA_OUTLINE.map(([lat, lon]) => toVec3(lat, lon, R * 1.004))} color="#f8c214" lineWidth={1.4} />
      <Line points={MADAGASCAR_OUTLINE.map(([lat, lon]) => toVec3(lat, lon, R * 1.004))} color="#f8c214" lineWidth={1.4} />
      <LandDots />
      {arcs.map((pts, k) => (
        <Line key={k} points={pts} color="#f25a06" lineWidth={2} dashed dashSize={0.03} gapSize={0.02} />
      ))}
      {vecs.map((v, k) => (
        <mesh key={k} position={v.clone().multiplyScalar(1.006)}>
          <sphereGeometry args={[k === 0 ? 0.016 : 0.011, 16, 16]} />
          <meshBasicMaterial color={k === 0 ? "#f25a06" : "#f8c214"} />
        </mesh>
      ))}
      <Plane planeRef={planeRef} />
    </>
  );
}

export default function Globe({ stops, progressRef }: { stops: GlobeStop[]; progressRef: RefObject<number> }) {
  const start = toVec3(stops[0].lat, stops[0].lon).multiplyScalar(3.5);
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 40, position: [start.x, start.y - 0.6, start.z], near: 0.05, far: 50 }}
      gl={{ antialias: true, alpha: true }}
      aria-hidden="true"
    >
      <Scene stops={stops} progressRef={progressRef} />
    </Canvas>
  );
}
