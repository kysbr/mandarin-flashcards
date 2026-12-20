// How-to page: Zi, the mascot, climbs six numbered stairs (one per step), then cheers at the top.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { C, Mascot, Part, fontsReady, useCanvasTexture, usePointerTracking, type MascotPose } from "./mascot";

const STEPS = 6;
const STEP_W = 1.5;
const STEP_H = 0.62;
const DEPTH = 2.4;
const MASCOT_SCALE = 0.78; // a little smaller so it fits the stairs
const FOOT = 0.27 * MASCOT_SCALE; // the mascot's feet sit this far above its origin

// Timeline, in seconds
const START = 0.8;
const HOP = 0.55;
const REST = 0.6;
const CHEER = 2.6;
const RESET = 0.5;
const LOOP = START + STEPS * (HOP + REST) + CHEER + RESET;

const STAIR_COLORS = [C.tangerine, C.green];

/** Where the mascot stands at stop k: 0 = the ground, 1–6 = on top of that stair. */
const stop = (k: number) => ({ x: (k - 1) * STEP_W, y: k * STEP_H - FOOT });

const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

function Stair({ index, bounce }: { index: number; bounce: RefObject<number[]> }) {
  const h = (index + 1) * STEP_H;
  const geometry = useMemo(() => new THREE.BoxGeometry(STEP_W, h, DEPTH), [h]);
  const label = useCanvasTexture(256, 256, (ctx, w, hh) => {
    ctx.fillStyle = C.pistachio;
    ctx.font = '900 190px "Rubik", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), w / 2, hh / 2 + 12);
  });
  useEffect(() => { label.redraw(); fontsReady().then(label.redraw); }, []); // eslint-disable-line

  const group = useRef<THREE.Group>(null!);
  useFrame(() => {
    // A little squash when the mascot lands on this stair.
    const b = bounce.current![index];
    group.current.scale.y = 1 - b * 0.06;
    bounce.current![index] = b * 0.88;
  });

  return (
    <group ref={group} position={[index * STEP_W, 0, 0]}>
      <Part geometry={geometry} color={STAIR_COLORS[index % 2]} outline={0.015} position={[0, h / 2, 0]} />
      <mesh position={[0, h - 0.42, DEPTH / 2 + 0.02]}>
        <planeGeometry args={[0.62, 0.62]} />
        <meshBasicMaterial map={label.texture} transparent />
      </mesh>
    </group>
  );
}

function Flag() {
  const pole = useMemo(() => new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10), []);
  const cloth = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(0.75, -0.24); s.lineTo(0, -0.48);
    return new THREE.ShapeGeometry(s);
  }, []);
  const flag = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => (flag.current.rotation.y = Math.sin(clock.getElapsedTime() * 3) * 0.25));
  const top = STEPS * STEP_H;
  return (
    <group position={[(STEPS - 1) * STEP_W + 0.45, top, -0.7]}>
      <Part geometry={pole} color={C.greenDark} outline={0} position={[0, 0.8, 0]} />
      <mesh ref={flag} geometry={cloth} position={[0.04, 1.58, 0]}>
        <meshBasicMaterial color={C.tangerine} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Climber({ onStep }: { onStep: (step: number) => void }) {
  const pose = useRef<MascotPose>({ action: "idle" });
  const root = useRef<THREE.Group>(null);
  const bounce = useRef<number[]>(Array(STEPS).fill(0));
  const lastStep = useRef(-1);
  const start = useRef<number | null>(null);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    start.current ??= now;
    const t = (now - start.current) % LOOP;
    const m = root.current!;

    let step = 0, x: number, y: number, facing = 1.15, scale = 1;
    let action: MascotPose["action"] = "idle";

    const climbEnd = START + STEPS * (HOP + REST);
    if (t < START) {
      ({ x, y } = stop(0));
    } else if (t < climbEnd) {
      const k = Math.floor((t - START) / (HOP + REST)); // hopping from stop k to k + 1
      const local = t - START - k * (HOP + REST);
      const from = stop(k), to = stop(k + 1);
      if (local < HOP) {
        const u = easeInOut(local / HOP);
        x = from.x + (to.x - from.x) * u;
        y = from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 0.45;
        action = "walk";
        step = k;
      } else {
        ({ x, y } = to);
        step = k + 1;
      }
    } else {
      ({ x, y } = stop(STEPS));
      step = STEPS;
      const c = t - climbEnd;
      facing = 1.15 * Math.max(0, 1 - c / 0.4); // turn to face the camera
      action = c < CHEER ? "cheer" : "idle";
      if (c >= CHEER) scale = Math.max(0.001, 1 - (c - CHEER) / RESET); // shrink away, then restart
    }

    if (step !== lastStep.current) {
      if (step > 0) bounce.current[step - 1] = 1;
      lastStep.current = step;
      onStep(step);
    }

    pose.current.action = action;
    m.position.set(x, y, 0.2);
    m.rotation.y += (facing - m.rotation.y) * 0.2;
    m.scale.setScalar(t < 0.25 ? Math.max(0.001, t / 0.25) : scale); // pop back in at the bottom
  });

  return (
    <>
      {Array.from({ length: STEPS }, (_, i) => (
        <Stair key={i} index={i} bounce={bounce} />
      ))}
      <Flag />
      <group ref={root}>
        <group scale={MASCOT_SCALE}>
          <Mascot pose={pose} />
        </group>
      </group>
    </>
  );
}

// Centre of the scene (from the mascot's start on the ground to the flag) and how much room it needs.
const LOOK = new THREE.Vector3(3.2, 2.5, 0);
const HALF_W = 5.9;
const HALF_H = 3.1;

function Framing() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    const t = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    // Back off far enough that the whole scene fits both the width and the height.
    const dist = Math.max(HALF_H / t, HALF_W / (t * aspect)) + 1.4;
    camera.position.set(LOOK.x - 1.6, LOOK.y + dist * 0.2, dist);
    camera.lookAt(LOOK);
  }, [camera, size]);
  return null;
}

export default function StairsScene({ onStep }: { onStep: (step: number) => void }) {
  const reduceMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  usePointerTracking();

  return (
    <Canvas
      className="stairs-canvas"
      aria-label="Zi, the Zì Flash mascot, climbing six numbered steps"
      dpr={[1, 2]}
      shadows
      frameloop={reduceMotion ? "demand" : "always"}
      camera={{ fov: 30, near: 0.1, far: 100 }}
      gl={{ alpha: true, antialias: true }}
    >
      <Framing />
      <hemisphereLight args={["#fffbe8", C.green, 1.4]} />
      <directionalLight
        position={[4, 9, 6]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-3}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 10]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
      <Climber onStep={onStep} />
    </Canvas>
  );
}
