// Landing-page hero: a toon-shaded character waving, with a Mandarin speech bubble.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";

const C = {
  tangerine: "#e3792f",
  pistachio: "#e9e9c7",
  green: "#30673a",
  greenDark: "#1f4426",
  skin: "#f3c9a1",
  hair: "#2a2320",
  ink: "#1d2b1f",
};

const PHRASES: [string, string][] = [
  ["你好!", "nǐ hǎo · hello!"],
  ["记住了!", "jì zhù le · got it memorized"],
  ["加油!", "jiā yóu · you've got this"],
  ["每天学习!", "měi tiān xuéxí · study every day"],
];

/* ---------- Shared materials ---------- */

const gradientMap = (() => {
  const tex = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();
const toonCache = new Map<string, THREE.MeshToonMaterial>();
const toon = (color: string) => {
  if (!toonCache.has(color)) toonCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap }));
  return toonCache.get(color)!;
};
const outlineMat = new THREE.MeshBasicMaterial({ color: C.greenDark, side: THREE.BackSide });

type Vec3 = [number, number, number];

/** A toon mesh with an inverted-hull outline drawn from the same geometry. */
function Part({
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
    <mesh geometry={geometry} material={toon(color)} position={position} rotation={rotation} scale={scale} castShadow>
      {outline > 0 && <mesh geometry={geometry} material={outlineMat} scale={1 + outline} />}
      {children}
    </mesh>
  );
}

/* ---------- Canvas text helpers ---------- */

function useCanvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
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

const fontsReady = () =>
  document.fonts
    .load('900 100px "Noto Sans SC"', PHRASES.map((p) => p[0]).join("") + "中")
    .then(() => document.fonts.load('600 40px "Poppins"'))
    .catch(() => undefined);

/* ---------- Pointer (whole window, not just the canvas) ---------- */

const pointer = { x: 0, y: 0 };
const drag = { active: false, lastX: 0, yaw: 0, velocity: 0 };

/* ---------- Character ---------- */

function Character() {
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

  const root = useRef<THREE.Group>(null!);
  const body = useRef<THREE.Group>(null!);
  const torso = useRef<THREE.Mesh>(null!);
  const head = useRef<THREE.Group>(null!);
  const leftArm = useRef<THREE.Group>(null!);
  const rightArm = useRef<THREE.Group>(null!);
  const eyes = useRef<THREE.Mesh[]>([]);
  const nextBlink = useRef(2);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    body.current.position.y = Math.sin(t * 2.2) * 0.04;
    torso.current.scale.x = 1 + Math.sin(t * 2.2) * 0.01;
    rightArm.current.rotation.set(-0.15, 0, 2.55 + Math.sin(t * 6) * 0.35);
    leftArm.current.rotation.set(Math.sin(t * 2.2) * 0.06, 0, -0.18);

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

    if (!drag.active) {
      drag.velocity *= 0.92;
      drag.yaw = (drag.yaw + drag.velocity) * 0.97;
    }
    root.current.rotation.y = -0.18 + drag.yaw + pointer.x * 0.12;
  });

  return (
    <group ref={root}>
      <mesh geometry={g.platform} material={toon(C.tangerine)} position={[0, 0.14, 0]} receiveShadow>
        <mesh geometry={g.platform} material={outlineMat} scale={1.02} />
      </mesh>

      <group ref={body}>
        {[-1, 1].map((side) => (
          <group key={side}>
            <Part geometry={g.leg} color={C.pistachio} position={[0.22 * side, 0.78, 0]} />
            <Part geometry={g.shoe} color={C.green} position={[0.22 * side, 0.4, 0.07]} scale={[1, 0.6, 1.35]} />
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

/* ---------- Speech bubble ---------- */

const BW = 2.3, BH = 1.2;

function bubbleShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + 0.55, y); // tail, pointing down-left toward the head
  s.lineTo(x + 0.05, y - 0.5);
  s.lineTo(x + 0.95, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

const easeOutBack = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

function Bubble() {
  const geometry = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(bubbleShape(BW, BH, 0.36), {
      depth: 0.14, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16,
    });
    geo.center();
    return geo;
  }, []);

  const phrase = useRef(0);
  const text = useCanvasTexture(1024, 512, (ctx, w, h) => {
    const [zh, sub] = PHRASES[phrase.current];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = C.green;
    let size = 210;
    do {
      ctx.font = `900 ${size}px "Noto Sans SC", sans-serif`;
      size -= 10;
    } while (ctx.measureText(zh).width > w * 0.9 && size > 80);
    ctx.fillText(zh, w / 2, h * 0.42);
    ctx.fillStyle = C.tangerine;
    ctx.font = `600 54px "Poppins", sans-serif`;
    ctx.fillText(sub, w / 2, h * 0.82);
  });

  const group = useRef<THREE.Group>(null!);
  const popStart = useRef(0);
  const clock = useThree((s) => s.clock);

  useEffect(() => {
    text.redraw();
    fontsReady().then(text.redraw);
    const id = setInterval(() => {
      phrase.current = (phrase.current + 1) % PHRASES.length;
      text.redraw();
      popStart.current = clock.getElapsedTime();
    }, 2800);
    return () => clearInterval(id);
  }, []); // eslint-disable-line

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const b = group.current;
    b.position.y = 4.1 + Math.sin(t * 1.6) * 0.07;
    b.rotation.set(0, -0.22 + pointer.x * 0.1, Math.sin(t * 1.1) * 0.03);
    b.scale.setScalar(0.75 + 0.25 * easeOutBack(Math.min(1, (t - popStart.current) / 0.45)));
  });

  return (
    <group ref={group} position={[1.7, 4.1, 0.1]}>
      <Part geometry={geometry} color={C.pistachio} outline={0.035} />
      <mesh position={[0, 0.12, 0.13]}>
        <planeGeometry args={[BW * 0.92, BW * 0.46]} />
        <meshBasicMaterial map={text.texture} transparent />
      </mesh>
    </group>
  );
}

/* ---------- Camera framing ---------- */

const LOOK = new THREE.Vector3(0.6, 2.3, 0);

function Framing() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    camera.position.set(0.4, 2.8, aspect < 0.9 ? 12.5 : 10); // pull back on narrow screens
    camera.lookAt(LOOK);
  }, [camera, size]);
  return null;
}

/* ---------- Scene ---------- */

export default function Hero3D() {
  const reduceMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (drag.active) {
        drag.velocity = (e.clientX - drag.lastX) * 0.01;
        drag.yaw += drag.velocity;
        drag.lastX = e.clientX;
      }
    };
    const up = () => (drag.active = false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  return (
    <Canvas
      className="hero-canvas"
      aria-label="A 3D character cheering you on in Mandarin"
      dpr={[1, 2]}
      shadows
      frameloop={reduceMotion ? "demand" : "always"}
      camera={{ fov: 32, near: 0.1, far: 100 }}
      gl={{ alpha: true, antialias: true }}
      onPointerDown={(e) => {
        drag.active = true;
        drag.lastX = e.clientX;
      }}
    >
      <Framing />
      <hemisphereLight args={["#fffbe8", C.green, 1.4]} />
      <directionalLight
        position={[3, 7, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={6}
        shadow-camera-bottom={-2}
      />
      <Character />
      <Bubble />
    </Canvas>
  );
}
