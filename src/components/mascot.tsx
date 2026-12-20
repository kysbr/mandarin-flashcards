// Zi, the Zì Flash mascot, shared by the landing hero and the How-to staircase.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";

export const C = {
  tangerine: "#e3792f",
  pistachio: "#e9e9c7",
  green: "#30673a",
  greenDark: "#1f4426",
  skin: "#f3c9a1",
  hair: "#2a2320",
  ink: "#1d2b1f",
};

/* ---------- Shared materials ---------- */

const gradientMap = (() => {
  const tex = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();
const toonCache = new Map<string, THREE.MeshToonMaterial>();
export const toon = (color: string) => {
  if (!toonCache.has(color)) toonCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap }));
  return toonCache.get(color)!;
};
export const outlineMat = new THREE.MeshBasicMaterial({ color: C.greenDark, side: THREE.BackSide });

type Vec3 = [number, number, number];

/** A toon mesh with an inverted-hull outline drawn from the same geometry. */
export function Part({
  geometry, color, outline = 0.045, position, rotation, scale, children,
}: {
  geometry: THREE.BufferGeometry;
  color: string;
  outline?: number;
  position?: Vec3;
  rotation?: Vec3;
  scale?: Vec3;
  children?: ReactNode;
}) {
  return (
    <mesh geometry={geometry} material={toon(color)} position={position} rotation={rotation} scale={scale} castShadow receiveShadow>
      {outline > 0 && <mesh geometry={geometry} material={outlineMat} scale={1 + outline} />}
      {children}
    </mesh>
  );
}

/* ---------- Canvas text ---------- */

export function useCanvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const { canvas, texture } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { canvas, texture };
  }, [w, h]);
  const redraw = () => {
    const g = canvas.getContext("2d")!;
    g.clearRect(0, 0, w, h);
    draw(g, w, h);
    texture.needsUpdate = true;
  };
  return { texture, redraw };
}

export const fontsReady = (sample = "你好记住了加油每天学习中") =>
  document.fonts
    .load('900 100px "Noto Sans SC"', sample)
    .then(() => document.fonts.load('900 100px "Rubik"'))
    .then(() => document.fonts.load('600 40px "Poppins"'))
    .catch(() => undefined);

/* ---------- Pointer (whole window, not just the canvas) ---------- */

export const pointer = { x: 0, y: 0 };

export function usePointerTracking(onMove?: (e: PointerEvent) => void) {
  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      onMove?.(e);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [onMove]);
}

/* ---------- Character ---------- */

/** What the character is doing; the owner of the scene updates it each frame. */
export interface MascotPose {
  action: "wave" | "walk" | "idle" | "cheer";
}

/**
 * Zi, the mascot. Its feet rest at local y ≈ 0.27; with `platform` it stands on
 * a tangerine plinth whose top is at y = 0.28.
 */
export function Mascot({
  pose,
  platform = false,
  groupRef,
}: {
  pose: RefObject<MascotPose>;
  platform?: boolean;
  groupRef?: RefObject<THREE.Group | null>;
}) {
  const g = useMemo(
    () => ({
      platform: new THREE.CylinderGeometry(1.45, 1.55, 0.28, 48),
      leg: new THREE.CapsuleGeometry(0.17, 0.55, 6, 16),
      shoe: new THREE.SphereGeometry(0.22, 20, 14),
      torso: new THREE.CapsuleGeometry(0.48, 0.55, 8, 24),
      collar: new THREE.TorusGeometry(0.27, 0.07, 10, 28),
      sleeve: new THREE.CapsuleGeometry(0.14, 0.5, 6, 14),
      hand: new THREE.SphereGeometry(0.15, 18, 14),
      skull: new THREE.SphereGeometry(0.56, 40, 28),
      hair: new THREE.SphereGeometry(0.6, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.46),
      bun: new THREE.SphereGeometry(0.2, 20, 16),
      tie: new THREE.TorusGeometry(0.12, 0.04, 8, 20),
      eye: new THREE.SphereGeometry(0.065, 16, 12),
      cheek: new THREE.CircleGeometry(0.09, 24),
      smile: new THREE.TorusGeometry(0.11, 0.025, 8, 24, Math.PI),
      badge: new THREE.CircleGeometry(0.17, 32),
    }),
    [],
  );

  const badge = useCanvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = C.pistachio;
    ctx.beginPath(); ctx.arc(64, 64, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.green;
    ctx.font = '900 84px "Noto Sans SC", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("中", 64, 70);
  });
  useEffect(() => { badge.redraw(); fontsReady().then(badge.redraw); }, []); // eslint-disable-line

  const body = useRef<THREE.Group>(null!);
  const torso = useRef<THREE.Mesh>(null!);
  const head = useRef<THREE.Group>(null!);
  const leftArm = useRef<THREE.Group>(null!);
  const rightArm = useRef<THREE.Group>(null!);
  const legs = useRef<THREE.Group[]>([]);
  const eyes = useRef<THREE.Mesh[]>([]);
  const nextBlink = useRef(2);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const action = pose.current?.action ?? "idle";
    const walking = action === "walk";

    body.current.position.y = walking ? Math.abs(Math.sin(t * 14)) * 0.06 : Math.sin(t * 2.2) * 0.04;
    torso.current.scale.x = 1 + Math.sin(t * 2.2) * 0.01;

    // Legs swing only while walking; ease back to standing otherwise.
    legs.current.forEach((leg, i) => {
      const target = walking ? Math.sin(t * 14 + i * Math.PI) * 0.6 : 0;
      leg.rotation.x += (target - leg.rotation.x) * 0.3;
    });

    const L = leftArm.current.rotation, R = rightArm.current.rotation;
    if (action === "wave") {
      R.set(-0.15, 0, 2.55 + Math.sin(t * 6) * 0.35);
      L.set(Math.sin(t * 2.2) * 0.06, 0, -0.18);
    } else if (action === "cheer") {
      R.set(0, 0, 2.7 + Math.sin(t * 9) * 0.25);
      L.set(0, 0, -2.7 - Math.sin(t * 9 + 1) * 0.25);
    } else if (walking) {
      R.set(Math.sin(t * 14) * 0.7, 0, 0.18);
      L.set(-Math.sin(t * 14) * 0.7, 0, -0.18);
    } else {
      R.set(Math.sin(t * 2.2) * 0.05, 0, 0.18);
      L.set(-Math.sin(t * 2.2) * 0.05, 0, -0.18);
    }

    // Head follows the pointer.
    const h = head.current.rotation;
    h.y += (pointer.x * 0.55 - h.y) * 0.08;
    h.x += (pointer.y * 0.25 - h.x) * 0.08;
    h.z = Math.sin(t * 1.3) * 0.05;

    if (t > nextBlink.current) {
      const k = t - nextBlink.current;
      const s = k < 0.12 ? 1 - k / 0.12 : Math.min(1, (k - 0.12) / 0.12);
      eyes.current.forEach((e) => (e.scale.y = 1.25 * Math.max(0.08, s)));
      if (k > 0.24) nextBlink.current = t + 2 + Math.random() * 3;
    }
  });

  return (
    <group ref={groupRef}>
      {platform && (
        <mesh geometry={g.platform} material={toon(C.tangerine)} position={[0, 0.14, 0]} receiveShadow>
          <mesh geometry={g.platform} material={outlineMat} scale={1.02} />
        </mesh>
      )}

      <group ref={body}>
        {/* Legs pivot at the hip so they can swing. */}
        {[-1, 1].map((side, i) => (
          <group key={side} ref={(r) => { if (r) legs.current[i] = r; }} position={[0.22 * side, 1.06, 0]}>
            <Part geometry={g.leg} color={C.pistachio} position={[0, -0.28, 0]} />
            <Part geometry={g.shoe} color={C.green} position={[0, -0.66, 0.07]} scale={[1, 0.6, 1.35]} />
          </group>
        ))}

        <mesh ref={torso} geometry={g.torso} material={toon(C.tangerine)} position={[0, 1.62, 0]} castShadow>
          <mesh geometry={g.torso} material={outlineMat} scale={1.045} />
        </mesh>
        <Part geometry={g.collar} color={C.pistachio} outline={0} position={[0, 2.12, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={g.badge} position={[-0.2, 1.78, 0.47]} rotation={[0, -0.2, 0]}>
          <meshBasicMaterial map={badge.texture} transparent />
        </mesh>

        {[
          { side: -1, ref: leftArm },
          { side: 1, ref: rightArm },
        ].map(({ side, ref }) => (
          <group key={side} ref={ref} position={[0.56 * side, 2.0, 0]}>
            <Part geometry={g.sleeve} color={C.tangerine} position={[0, -0.36, 0]} />
            <Part geometry={g.hand} color={C.skin} position={[0, -0.78, 0]} />
          </group>
        ))}

        <group ref={head} position={[0, 2.68, 0]}>
          <Part geometry={g.skull} color={C.skin} />
          <Part geometry={g.hair} color={C.hair} outline={0.03} rotation={[-0.32, 0, 0]} />
          <Part geometry={g.bun} color={C.hair} position={[0, 0.6, -0.18]} />
          <Part geometry={g.tie} color={C.tangerine} outline={0} position={[0, 0.47, -0.13]} rotation={[Math.PI / 2 - 0.5, 0, 0]} />
          {[-1, 1].map((side, i) => (
            <group key={side}>
              <mesh
                ref={(m) => { if (m) eyes.current[i] = m; }}
                geometry={g.eye}
                position={[0.19 * side, 0.02, 0.51]}
                scale={[1, 1.25, 0.6]}
              >
                <meshBasicMaterial color={C.ink} />
              </mesh>
              <mesh geometry={g.cheek} position={[0.31 * side, -0.13, 0.47]} rotation={[0, 0.55 * side, 0]}>
                <meshBasicMaterial color={C.tangerine} transparent opacity={0.75} />
              </mesh>
            </group>
          ))}
          <mesh geometry={g.smile} position={[0, -0.12, 0.53]} rotation={[0, 0, Math.PI]}>
            <meshBasicMaterial color={C.ink} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
