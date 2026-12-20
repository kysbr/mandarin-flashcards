// Landing-page hero: Zi, the mascot, waving, with a Mandarin speech bubble.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { C, Mascot, Part, fontsReady, pointer, useCanvasTexture, usePointerTracking, type MascotPose } from "./mascot";

const PHRASES: [string, string][] = [
  ["你好!", "nǐ hǎo · hello!"],
  ["记住了!", "jì zhù le · got it memorized"],
  ["加油!", "jiā yóu · you've got this"],
  ["每天学习!", "měi tiān xuéxí · study every day"],
];

/* ---------- Drag to spin ---------- */

const drag = { active: false, lastX: 0, yaw: 0, velocity: 0 };

function WavingMascot() {
  const pose = useRef<MascotPose>({ action: "wave" });
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!drag.active) {
      drag.velocity *= 0.92;
      drag.yaw = (drag.yaw + drag.velocity) * 0.97;
    }
    root.current!.rotation.y = -0.18 + drag.yaw + pointer.x * 0.12;
  });
  return <Mascot pose={pose} platform groupRef={root} />;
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

  const onMove = useCallback((e: PointerEvent) => {
    if (!drag.active) return;
    drag.velocity = (e.clientX - drag.lastX) * 0.01;
    drag.yaw += drag.velocity;
    drag.lastX = e.clientX;
  }, []);
  usePointerTracking(onMove);
  useEffect(() => {
    const up = () => (drag.active = false);
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);

  return (
    <Canvas
      className="hero-canvas"
      aria-label="Zi, the Zì Flash mascot, waving and saying hello in Mandarin"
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
      <WavingMascot />
      <Bubble />
    </Canvas>
  );
}
