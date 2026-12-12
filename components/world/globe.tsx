"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { geoBounds, geoContains, geoEquirectangular, geoPath } from "d3-geo";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { feature } from "topojson-client";
import worldTopo from "world-atlas/countries-110m.json";
import { COUNTRIES, COUNTRY_BY_CODE, countryForAtlasName } from "@/lib/world-countries";
import type { FilmCountry } from "@/lib/world-countries";

export type GlobeAnchor = { x: number; y: number; visible: boolean };

type CountryFeature = {
  type: "Feature";
  properties: { name?: string };
  geometry: unknown;
  bbox?: [number, number, number, number];
};

const topo = worldTopo as unknown as { objects: { countries: unknown } };

function buildFeatures(): { features: CountryFeature[]; byCode: Map<string, CountryFeature> } {
  const collection = feature(topo as never, topo.objects.countries as never) as unknown as {
    features: CountryFeature[];
  };
  const features = collection.features;
  const byCode = new Map<string, CountryFeature>();

  for (const f of features) {
    const bounds = geoBounds(f as never) as [[number, number], [number, number]];
    f.bbox = [bounds[0][0], bounds[0][1], bounds[1][0], bounds[1][1]];
    const name = f.properties?.name;
    if (!name) continue;
    const country = countryForAtlasName(name);
    if (country) byCode.set(country.code, f);
  }
  return { features, byCode };
}

// Two texture layers at 2k are plenty for a sphere that never covers more than
// ~600 CSS pixels, and they upload four times faster than the 4k originals.
const W = 2048;
const H = 1024;

function boundaryTexture(features: CountryFeature[]): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const projection = geoEquirectangular()
    .translate([W / 2, H / 2])
    .scale(W / (2 * Math.PI));
  const path = geoPath(projection, ctx);

  ctx.clearRect(0, 0, W, H);

  // Land sits a shade warmer than the ocean so the continents read at a glance.
  // One path serves both fill and stroke; rebuilding it for the outline doubled
  // the d3 projection work at startup.
  ctx.beginPath();
  for (const f of features) path(f as never);
  ctx.fillStyle = "rgba(245, 208, 165, 0.15)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 228, 196, 0.34)";
  ctx.lineWidth = 2.1;
  ctx.lineJoin = "round";
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function highlightTexture(featureObj: CountryFeature | null): THREE.CanvasTexture | null {
  if (!featureObj) return null;
  const canvas = document.createElement("canvas");
  canvas.width = W / 2;
  canvas.height = H / 2;
  const ctx = canvas.getContext("2d")!;
  const projection = geoEquirectangular()
    .translate([canvas.width / 2, canvas.height / 2])
    .scale(canvas.width / (2 * Math.PI));
  const path = geoPath(projection, ctx);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  path(featureObj as never);
  ctx.shadowColor = "rgba(245, 170, 53, 0.9)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "rgba(245, 170, 53, 0.24)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 196, 110, 0.85)";
  ctx.lineWidth = 2.4;
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** lon/lat (degrees) -> the unit vector the sphere geometry uses for that spot. */
function localPoint(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (lon * Math.PI) / 180;
  const lambda = (lat * Math.PI) / 180;
  return new THREE.Vector3(
    Math.cos(lambda) * Math.cos(phi),
    Math.sin(lambda),
    -Math.cos(lambda) * Math.sin(phi),
  ).multiplyScalar(radius);
}

function latLonFromPoint(point: THREE.Vector3): [number, number] {
  const r = point.length() || 1;
  const lat = (Math.asin(THREE.MathUtils.clamp(point.y / r, -1, 1)) * 180) / Math.PI;
  const lon = (Math.atan2(-point.z, point.x) * 180) / Math.PI;
  return [lon, lat];
}

function pickCountry(features: CountryFeature[], lon: number, lat: number): FilmCountry | null {
  for (const f of features) {
    const bbox = f.bbox;
    if (bbox) {
      const [minLon, minLat, maxLon, maxLat] = bbox;
      const inside =
        minLon <= maxLon
          ? lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat
          : (lon >= minLon || lon <= maxLon) && lat >= minLat && lat <= maxLat;
      if (!inside) continue;
    }
    if (geoContains(f as never, [lon, lat])) return countryForAtlasName(f.properties?.name);
  }
  return null;
}

type SceneProps = {
  selected: string | null;
  hovered: string | null;
  onHover: (code: string | null) => void;
  onSelect: (code: string | null) => void;
  anchor: React.RefObject<GlobeAnchor>;
};

function GlobeScene({ selected, hovered, onHover, onSelect, anchor }: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);
  const dragging = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const target = useRef({ ry: 0, rx: 0, zoom: 2.9 });
  const hoverRef = useRef<string | null>(hovered);
  const { size, camera, gl } = useThree();

  const { features, byCode } = useMemo(buildFeatures, []);
  const boundaries = useMemo(() => boundaryTexture(features), [features]);
  const markers = useMemo(() => {
    const positions = new Float32Array(COUNTRIES.length * 3);
    COUNTRIES.forEach((c, i) => {
      const p = localPoint(c.lat, c.lon, 1.004);
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  const atmosphere = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vEye;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vEye = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vEye;
          void main() {
            float rim = pow(1.0 - max(dot(vNormal, vEye), 0.0), 5.0);
            vec3 tint = vec3(1.0, 0.72, 0.36);
            gl_FragColor = vec4(tint * rim, rim * 0.5);
          }
        `,
      }),
    [],
  );
  const [highlight, setHighlight] = useState<THREE.CanvasTexture | null>(null);

  // Where the selected country sits — the country table already carries lat/lon.
  const aim = useMemo(() => {
    const c = selected ? COUNTRY_BY_CODE.get(selected) : null;
    return c ? { lat: c.lat, lon: c.lon } : null;
  }, [selected]);

  hoverRef.current = hovered;

  // Highlight texture follows hover first, then the locked selection.
  useEffect(() => {
    const active = hovered ?? selected;
    setHighlight(active ? highlightTexture(byCode.get(active) ?? null) : null);
  }, [hovered, selected, byCode]);

  // Release the previous country's map only after the new one has rendered;
  // disposing it inside the state updater could kill the map mid-frame.
  useEffect(() => () => highlight?.dispose(), [highlight]);

  // Aim at the selected country and zoom in a touch.
  useEffect(() => {
    if (!aim) {
      target.current = { ry: target.current.ry, rx: 0, zoom: 2.9 };
      return;
    }
    const ry = -Math.PI / 2 - (aim.lon * Math.PI) / 180;
    // shortest way round from wherever the globe currently is
    const current = group.current?.rotation.y ?? 0;
    const shortest = current + ((((ry - current) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    target.current = { ry: shortest, rx: (aim.lat * Math.PI) / 180, zoom: 2.26 };
  }, [aim]);

  useFrame((_, raw) => {
    const g = group.current;
    if (!g) return;
    // A tab left in the background hands back one huge delta on return;
    // clamped, the globe eases on instead of jumping.
    const delta = Math.min(raw, 0.05);

    if (Number.isNaN(target.current.ry)) return;

    if (!selected && !dragging.current && !hoverRef.current) {
      g.rotation.y += delta * 0.055;
      target.current.ry = g.rotation.y;
    } else if (!dragging.current) {
      g.rotation.y += (target.current.ry - g.rotation.y) * Math.min(1, delta * 3.2);
      g.rotation.x += (target.current.rx - g.rotation.x) * Math.min(1, delta * 3.2);
    }

    const cam = camera as THREE.PerspectiveCamera;
    cam.position.z += (target.current.zoom - cam.position.z) * Math.min(1, delta * 2.6);

    // Project the selected country through the group's own rotation — no marker mesh needed.
    const v = aim ? localPoint(aim.lat, aim.lon, 1.02).applyEuler(g.rotation).project(cam) : null;
    anchor.current = v
      ? {
          x: (v.x * 0.5 + 0.5) * size.width,
          y: (-v.y * 0.5 + 0.5) * size.height,
          visible: v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15,
        }
      : { x: 0, y: 0, visible: false };
  });

  const hoverCb = useRef(onHover);
  const selectCb = useRef(onSelect);
  hoverCb.current = onHover;
  selectCb.current = onSelect;

  // Interaction lives on the canvas itself so dragging never fights the tweening.
  useEffect(() => {
    const el = gl.domElement;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down: { x: number; y: number } | null = null;
    let moved = false;

    const countryAt = (clientX: number, clientY: number): FilmCountry | null => {
      const mesh = sphere.current;
      if (!mesh) return null;
      const rect = el.getBoundingClientRect();
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera as THREE.PerspectiveCamera);
      const hit = raycaster.intersectObject(mesh, false)[0];
      if (!hit) return null;
      const local = mesh.worldToLocal(hit.point.clone()).normalize();
      const [lon, lat] = latLonFromPoint(local);
      return pickCountry(features, lon, lat);
    };

    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      moved = false;
      dragging.current = { x: e.clientX, y: e.clientY, moved: false };
      // Capture the pointer so a release outside the canvas still ends the
      // drag; otherwise the globe keeps rotating on plain hover afterwards.
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* pointer is already gone */
      }
    };

    const onMove = (e: PointerEvent) => {
      if (down) {
        const dx = e.clientX - down.x;
        const dy = e.clientY - down.y;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        if (moved && group.current) {
          group.current.rotation.y += dx * 0.005;
          group.current.rotation.x = THREE.MathUtils.clamp(group.current.rotation.x + dy * 0.004, -Math.PI / 3, Math.PI / 3);
          target.current.ry = group.current.rotation.y;
          target.current.rx = group.current.rotation.x;
        }
        down = { x: e.clientX, y: e.clientY };
        return;
      }
      const code = countryAt(e.clientX, e.clientY)?.code ?? null;
      if (code !== hoverRef.current) hoverCb.current(code);
    };

    const onUp = (e: PointerEvent) => {
      const wasDrag = moved;
      down = null;
      moved = false;
      dragging.current = null;
      if (el.hasPointerCapture?.(e.pointerId)) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* capture already lost */
        }
      }
      // Released off the globe: drop the stale hover so auto-rotation resumes.
      const rect = el.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        hoverCb.current(null);
      }
      if (wasDrag) return;
      selectCb.current(countryAt(e.clientX, e.clientY)?.code ?? null);
    };

    const onLeave = (e: PointerEvent) => {
      const captured = el.hasPointerCapture?.(e.pointerId);
      // A captured leave is just the pointer wandering off mid-drag, but a
      // cancel always ends the gesture.
      if (e.type === "pointerleave" && captured) return;
      if (captured) {
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* capture already lost */
        }
      }
      down = null;
      moved = false;
      dragging.current = null;
      hoverCb.current(null);
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointercancel", onLeave);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointercancel", onLeave);
    };
  }, [gl, camera, features]);

  return (
    <>
      <ambientLight intensity={1.05} />
      <directionalLight position={[2.4, 1.6, 3]} intensity={1.9} color="#ffe2bd" />
      <directionalLight position={[-2.5, -1, -2]} intensity={0.6} color="#7a5230" />
      <group ref={group}>
        <mesh ref={sphere}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshStandardMaterial color="#242c37" roughness={0.88} metalness={0.16} emissive="#0c1017" emissiveIntensity={0.55} />
        </mesh>

        <mesh scale={1.0015} raycast={() => null}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshBasicMaterial map={boundaries} transparent depthWrite={false} opacity={0.95} />
        </mesh>

        {highlight && (
          <mesh scale={1.006} raycast={() => null}>
            <sphereGeometry args={[1, 64, 64]} />
            <meshBasicMaterial map={highlight} transparent depthWrite={false} />
          </mesh>
        )}

        <points geometry={markers} raycast={() => null}>
          <pointsMaterial color="#f5aa35" size={0.009} sizeAttenuation transparent opacity={0.85} depthWrite={false} />
        </points>

        <mesh scale={1.018} raycast={() => null} material={atmosphere}>
          <sphereGeometry args={[1, 48, 48]} />
        </mesh>

      </group>

    </>
  );
}

export function WorldGlobe({ selected, hovered, onHover, onSelect, anchor }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 2.9], fov: 42 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="touch-none"
    >
      <GlobeScene selected={selected} hovered={hovered} onHover={onHover} onSelect={onSelect} anchor={anchor} />
    </Canvas>
  );
}
