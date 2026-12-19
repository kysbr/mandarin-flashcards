// Landing-page hero: a toon-shaded 3D character waving, with a Mandarin speech bubble.
import * as THREE from "three";

const canvas = document.getElementById("hero-canvas");
const stage = canvas.parentElement;

const C = {
  tangerine: 0xe3792f,
  pistachio: 0xe9e9c7,
  green: 0x30673a,
  greenDark: 0x1f4426,
  skin: 0xf3c9a1,
  hair: 0x2a2320,
  ink: 0x1d2b1f,
};

/* ---------- Renderer / scene / camera ---------- */

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const lookTarget = new THREE.Vector3(0.6, 2.3, 0);

scene.add(new THREE.HemisphereLight(0xfffbe8, C.green, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(3, 7, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -4;
sun.shadow.camera.right = 4;
sun.shadow.camera.top = 6;
sun.shadow.camera.bottom = -2;
sun.shadow.radius = 4;
scene.add(sun);

/* ---------- Toon materials with outline ---------- */

const gradientMap = (() => {
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

const mats = {};
const toon = (color) => (mats[color] ??= new THREE.MeshToonMaterial({ color, gradientMap }));
const outlineMat = new THREE.MeshBasicMaterial({ color: C.greenDark, side: THREE.BackSide });

function part(geometry, color, { outline = 0.045, shadow = true } = {}) {
  const mesh = new THREE.Mesh(geometry, toon(color));
  mesh.castShadow = shadow;
  if (outline) {
    const shell = new THREE.Mesh(geometry, outlineMat);
    shell.scale.setScalar(1 + outline);
    mesh.add(shell);
  }
  return mesh;
}

/* ---------- Character ---------- */

const character = new THREE.Group();
scene.add(character);

// Platform
const platform = part(new THREE.CylinderGeometry(1.45, 1.55, 0.28, 48), C.tangerine, { outline: 0.02, shadow: false });
platform.position.y = 0.14;
platform.receiveShadow = true;
character.add(platform);

const body = new THREE.Group(); // everything that bobs
character.add(body);

// Legs + shoes
for (const side of [-1, 1]) {
  const leg = part(new THREE.CapsuleGeometry(0.17, 0.55, 6, 16), C.pistachio);
  leg.position.set(0.22 * side, 0.78, 0);
  body.add(leg);

  const shoe = part(new THREE.SphereGeometry(0.22, 20, 14), C.green);
  shoe.scale.set(1, 0.6, 1.35);
  shoe.position.set(0.22 * side, 0.4, 0.07);
  body.add(shoe);
}

// Torso (shirt) + collar
const torso = part(new THREE.CapsuleGeometry(0.48, 0.55, 8, 24), C.tangerine);
torso.position.y = 1.62;
body.add(torso);

const collar = part(new THREE.TorusGeometry(0.27, 0.07, 10, 28), C.pistachio, { outline: 0 });
collar.rotation.x = Math.PI / 2;
collar.position.y = 2.12;
body.add(collar);

// A little 中 badge on the shirt
const badgeCanvas = document.createElement("canvas");
badgeCanvas.width = badgeCanvas.height = 128;
const badgeTex = new THREE.CanvasTexture(badgeCanvas);
badgeTex.colorSpace = THREE.SRGBColorSpace;
function drawBadge() {
  const g = badgeCanvas.getContext("2d");
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = "#e9e9c7";
  g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#30673a";
  g.font = '900 84px "Noto Sans SC", sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("中", 64, 70);
  badgeTex.needsUpdate = true;
}
drawBadge();
const badge = new THREE.Mesh(
  new THREE.CircleGeometry(0.17, 32),
  new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
);
badge.position.set(-0.2, 1.78, 0.47);
badge.rotation.y = -0.2;
body.add(badge);

// Arms: pivot at the shoulder so rotation swings the whole arm
function makeArm(side) {
  const pivot = new THREE.Group();
  pivot.position.set(0.56 * side, 2.0, 0);
  const sleeve = part(new THREE.CapsuleGeometry(0.14, 0.5, 6, 14), C.tangerine);
  sleeve.position.y = -0.36;
  pivot.add(sleeve);
  const hand = part(new THREE.SphereGeometry(0.15, 18, 14), C.skin);
  hand.position.y = -0.78;
  pivot.add(hand);
  body.add(pivot);
  return pivot;
}
const leftArm = makeArm(-1);
const rightArm = makeArm(1);
leftArm.rotation.z = -0.18;

// Head
const head = new THREE.Group();
head.position.y = 2.68;
body.add(head);

const skull = part(new THREE.SphereGeometry(0.56, 40, 28), C.skin);
head.add(skull);

const hair = part(
  new THREE.SphereGeometry(0.6, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.46),
  C.hair,
  { outline: 0.03 }
);
hair.rotation.x = -0.32;
head.add(hair);

const bun = part(new THREE.SphereGeometry(0.2, 20, 16), C.hair);
bun.position.set(0, 0.6, -0.18);
head.add(bun);
const tie = part(new THREE.TorusGeometry(0.12, 0.04, 8, 20), C.tangerine, { outline: 0 });
tie.position.set(0, 0.47, -0.13);
tie.rotation.x = Math.PI / 2 - 0.5;
head.add(tie);

const eyes = [];
for (const side of [-1, 1]) {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), new THREE.MeshBasicMaterial({ color: C.ink }));
  eye.position.set(0.19 * side, 0.02, 0.51);
  eye.scale.set(1, 1.25, 0.6);
  head.add(eye);
  eyes.push(eye);

  const cheek = new THREE.Mesh(
    new THREE.CircleGeometry(0.09, 24),
    new THREE.MeshBasicMaterial({ color: C.tangerine, transparent: true, opacity: 0.75 })
  );
  cheek.position.set(0.31 * side, -0.13, 0.47);
  cheek.rotation.y = 0.55 * side;
  head.add(cheek);
}

const smile = new THREE.Mesh(
  new THREE.TorusGeometry(0.11, 0.025, 8, 24, Math.PI),
  new THREE.MeshBasicMaterial({ color: C.ink })
);
smile.rotation.z = Math.PI;
smile.position.set(0, -0.12, 0.53);
head.add(smile);

/* ---------- Speech bubble ---------- */

const bubble = new THREE.Group();
bubble.position.set(1.7, 4.1, 0.1);
scene.add(bubble);

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  // tail on the bottom-left edge, pointing toward the character's head
  s.lineTo(x + 0.55, y);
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

const BW = 2.3, BH = 1.2;
const bubbleGeo = new THREE.ExtrudeGeometry(roundedRectShape(BW, BH, 0.36), {
  depth: 0.14, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 16,
});
bubbleGeo.center();
const bubbleMesh = part(bubbleGeo, C.pistachio, { outline: 0.035 });
bubble.add(bubbleMesh);

// Text lives on a canvas texture placed just in front of the bubble face.
const textCanvas = document.createElement("canvas");
textCanvas.width = 1024;
textCanvas.height = 512;
const tctx = textCanvas.getContext("2d");
const textTex = new THREE.CanvasTexture(textCanvas);
textTex.colorSpace = THREE.SRGBColorSpace;
textTex.anisotropy = 4;
const textPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(BW * 0.92, BW * 0.46),
  new THREE.MeshBasicMaterial({ map: textTex, transparent: true })
);
textPlane.position.set(0, 0.12, 0.13);
bubble.add(textPlane);

const PHRASES = [
  ["你好!", "nǐ hǎo · hello!"],
  ["学中文吧!", "xué Zhōngwén ba · let's learn Chinese"],
  ["加油!", "jiā yóu · you've got this"],
  ["一起学习!", "yìqǐ xuéxí · study together"],
];
let phraseIndex = 0;

function drawPhrase([zh, sub]) {
  const { width: w, height: h } = textCanvas;
  tctx.clearRect(0, 0, w, h);
  tctx.textAlign = "center";
  tctx.textBaseline = "middle";
  tctx.fillStyle = "#30673a";
  let size = 210;
  tctx.font = `900 ${size}px "Noto Sans SC", sans-serif`;
  while (tctx.measureText(zh).width > w * 0.9 && size > 80) {
    size -= 10;
    tctx.font = `900 ${size}px "Noto Sans SC", sans-serif`;
  }
  tctx.fillText(zh, w / 2, h * 0.42);
  tctx.fillStyle = "#e3792f";
  tctx.font = `600 54px "Poppins", sans-serif`;
  tctx.fillText(sub, w / 2, h * 0.82);
  textTex.needsUpdate = true;
}

drawPhrase(PHRASES[0]);
document.fonts
  .load('900 100px "Noto Sans SC"', PHRASES.map((p) => p[0]).join("") + "中")
  .then(() => document.fonts.load('600 40px "Poppins"'))
  .then(() => { drawPhrase(PHRASES[phraseIndex]); drawBadge(); })
  .catch(() => {});

let popStart = 0; // time the current phrase appeared, for the pop-in animation
setInterval(() => {
  phraseIndex = (phraseIndex + 1) % PHRASES.length;
  drawPhrase(PHRASES[phraseIndex]);
  popStart = clock.getElapsedTime();
}, 2800);

/* ---------- Interaction ---------- */

const pointer = { x: 0, y: 0 };
let dragYaw = 0, dragging = false, lastX = 0, spinVelocity = 0;

window.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  if (dragging) {
    spinVelocity = (e.clientX - lastX) * 0.01;
    dragYaw += spinVelocity;
    lastX = e.clientX;
  }
});
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  lastX = e.clientX;
  canvas.style.cursor = "grabbing";
});
window.addEventListener("pointerup", () => {
  dragging = false;
  canvas.style.cursor = "";
});

/* ---------- Layout ---------- */

function resize() {
  const { clientWidth: w, clientHeight: h } = stage;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Pull back on narrow stages so the bubble still fits.
  const dist = camera.aspect < 0.9 ? 12.5 : 10;
  camera.position.set(0.4, 2.8, dist);
  camera.lookAt(lookTarget);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

/* ---------- Animation loop ---------- */

const clock = new THREE.Clock();
const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let running = !stage.closest(".view").hidden;
let nextBlink = 2;

function tick() {
  if (!running) return;
  requestAnimationFrame(tick);
  const t = reduceMotion ? 0 : clock.getElapsedTime();

  // Idle bob + breathing
  body.position.y = Math.sin(t * 2.2) * 0.04;
  torso.scale.set(1 + Math.sin(t * 2.2) * 0.01, 1, 1);

  // Wave: right arm raised, hand swinging
  rightArm.rotation.z = 2.55 + Math.sin(t * 6) * 0.35;
  rightArm.rotation.x = -0.15;
  leftArm.rotation.x = Math.sin(t * 2.2) * 0.06;

  // Head follows the pointer
  head.rotation.y += (pointer.x * 0.55 - head.rotation.y) * 0.08;
  head.rotation.x += (pointer.y * 0.25 - head.rotation.x) * 0.08;
  head.rotation.z = Math.sin(t * 1.3) * 0.05;

  // Blink
  if (t > nextBlink) {
    const k = t - nextBlink;
    const s = k < 0.12 ? 1 - k / 0.12 : Math.min(1, (k - 0.12) / 0.12);
    eyes.forEach((e) => (e.scale.y = 1.25 * Math.max(0.08, s)));
    if (k > 0.24) nextBlink = t + 2 + Math.random() * 3;
  }

  // Drag spin with inertia, otherwise ease back to a slight 3/4 view
  if (!dragging) {
    spinVelocity *= 0.92;
    dragYaw += spinVelocity;
    dragYaw *= 0.97;
  }
  character.rotation.y = -0.18 + dragYaw + pointer.x * 0.12;

  // Bubble floats and pops when the phrase changes
  bubble.position.y = 4.1 + Math.sin(t * 1.6) * 0.07;
  bubble.rotation.y = -0.22 + pointer.x * 0.1;
  bubble.rotation.z = Math.sin(t * 1.1) * 0.03;
  const p = Math.min(1, (t - popStart) / 0.45);
  bubble.scale.setScalar(reduceMotion ? 1 : 0.75 + 0.25 * easeOutBack(p));

  renderer.render(scene, camera);
}
tick();

// Only render while the landing view is visible.
document.addEventListener("viewchange", (e) => {
  const visible = e.detail === "landing";
  if (visible && !running) {
    running = true;
    resize();
    tick();
  } else if (!visible) {
    running = false;
  }
});
