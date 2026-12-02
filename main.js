import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

// ---------- Data ----------
// Sizes and distances are stylised so every planet stays visible.
// `period` is the real orbital period in Earth years; speed is derived from it.
const PLANETS = [
  { name: "Mercury", size: 0.8, dist: 14, period: 0.24, color: "#b5aca1", tilt: 0.0 },
  { name: "Venus",   size: 1.3, dist: 20, period: 0.62, color: "#e3b778", tilt: 3.1 },
  { name: "Earth",   size: 1.4, dist: 27, period: 1.0,  color: "#3f7fd4", tilt: 0.41, land: "#4f9a5b" },
  { name: "Mars",    size: 1.0, dist: 34, period: 1.88, color: "#c8573a", tilt: 0.44 },
  { name: "Jupiter", size: 4.2, dist: 50, period: 11.9, bands: ["#d8b48c", "#a9784f", "#e8d3b4", "#b98a62", "#cfa77a"], tilt: 0.05 },
  { name: "Saturn",  size: 3.6, dist: 68, period: 29.5, bands: ["#e6cf9a", "#cdb27a", "#f0e0b8", "#d4bb85"], tilt: 0.47, ring: true },
  { name: "Uranus",  size: 2.4, dist: 84, period: 84,   color: "#8fd6dc", tilt: 1.7 },
  { name: "Neptune", size: 2.3, dist: 98, period: 165,  color: "#3d5fd6", tilt: 0.49 },
];

// ---------- Renderer, scene, camera ----------
const container = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style, { position: "absolute", top: 0, left: 0, pointerEvents: "none" });
container.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#05060d");

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 75, 150);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 400;

// ---------- Helpers (all procedural: no image files needed) ----------
function glowTexture(inner, outer) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.25, outer);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function bandTexture(colors) {
  const c = document.createElement("canvas");
  c.width = 8; c.height = 256;
  const g = c.getContext("2d");
  let y = 0;
  while (y < 256) {
    const h = 10 + Math.random() * 28;
    g.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    g.fillRect(0, y, 8, h);
    y += h;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- Stars ----------
(function makeStars() {
  const count = 3500;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const tint = [new THREE.Color("#ffffff"), new THREE.Color("#bcd0ff"), new THREE.Color("#ffe2b8")];
  for (let i = 0; i < count; i++) {
    const r = 500 + Math.random() * 400;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    tint[Math.floor(Math.random() * 3)].toArray(col, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85 })));
})();

// ---------- Sun ----------
const sun = new THREE.Group();
scene.add(sun);
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(7, 64, 64),
  new THREE.MeshBasicMaterial({ color: "#ffc766" })
);
sun.add(sunMesh);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTexture("rgba(255,214,140,1)", "rgba(255,150,50,0.45)"),
  blending: THREE.AdditiveBlending, depthWrite: false,
}));
glow.scale.set(46, 46, 1);
sun.add(glow);
scene.add(new THREE.PointLight("#ffe2b0", 4.5, 0, 0.6));
scene.add(new THREE.AmbientLight("#2a3050", 0.6));

// ---------- Planets ----------
const orbitLines = new THREE.Group();
scene.add(orbitLines);
const bodies = []; // { def, pivot, mesh, angle, speed }

PLANETS.forEach((def, i) => {
  const pivot = new THREE.Object3D();
  scene.add(pivot);

  let material;
  if (def.bands) {
    material = new THREE.MeshStandardMaterial({ map: bandTexture(def.bands), roughness: 0.9 });
  } else {
    material = new THREE.MeshStandardMaterial({ color: def.color, roughness: 0.85 });
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.size, 48, 48), material);
  mesh.position.x = def.dist;
  mesh.rotation.z = def.tilt;
  pivot.add(mesh);

  if (def.land) { // a few green patches on Earth, drawn on a canvas
    const c = document.createElement("canvas");
    c.width = 256; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = def.color; g.fillRect(0, 0, 256, 128);
    g.fillStyle = def.land;
    for (let k = 0; k < 14; k++) {
      g.beginPath();
      g.ellipse(Math.random() * 256, 25 + Math.random() * 78, 10 + Math.random() * 24, 6 + Math.random() * 14, Math.random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    material.map = t; material.color.set("#ffffff");
  }

  if (def.ring) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(def.size * 1.35, def.size * 2.2, 128),
      new THREE.MeshBasicMaterial({ color: "#d9c597", side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI / 2;
    mesh.add(ring);
  }

  const tag = document.createElement("div");
  tag.className = "label";
  tag.textContent = def.name;
  const label = new CSS2DObject(tag);
  label.position.set(0, def.size, 0);
  mesh.add(label);

  const orbit = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 160 }, (_, k) => {
        const a = (k / 160) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * def.dist, 0, Math.sin(a) * def.dist);
      })
    ),
    new THREE.LineBasicMaterial({ color: "#8b93ad", transparent: true, opacity: 0.22 })
  );
  orbitLines.add(orbit);

  bodies.push({
    def, pivot, mesh,
    angle: (i * 2.4) % (Math.PI * 2),   // spread starting positions
    speed: 0.6 / Math.sqrt(def.period),  // inner planets move faster
  });
});

// ---------- UI ----------
const dock = document.getElementById("dock");
let focus = null; // null = overview, otherwise a body
const buttons = [];

function addButton(name, color, target) {
  const b = document.createElement("button");
  b.innerHTML = `<span class="dot" style="background:${color}"></span>${name}`;
  b.addEventListener("click", () => setFocus(target, b));
  dock.appendChild(b);
  buttons.push(b);
  return b;
}
const overviewBtn = addButton("Overview", "#e9ecf5", null);
addButton("Sun", "#ffb347", "sun");
bodies.forEach(b => addButton(b.def.name, b.def.color || b.def.bands[0], b));
overviewBtn.classList.add("active");

let desiredDist = null;
function setFocus(target, btn) {
  focus = target;
  buttons.forEach(x => x.classList.toggle("active", x === btn));
  if (target === null) desiredDist = 190;
  else if (target === "sun") desiredDist = 30;
  else desiredDist = target.def.size * 5 + 6;
}

let paused = false, speed = 1;
const toggle = document.getElementById("toggle");
toggle.addEventListener("click", () => {
  paused = !paused;
  toggle.textContent = paused ? "Play" : "Pause";
  toggle.setAttribute("aria-pressed", paused);
});
document.getElementById("speed").addEventListener("input", e => (speed = +e.target.value));
document.getElementById("orbits").addEventListener("change", e => (orbitLines.visible = e.target.checked));
document.getElementById("labels").addEventListener("change", e => document.body.classList.toggle("hide-labels", !e.target.checked));

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});

// ---------- Loop ----------
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (!paused) {
    const k = dt * speed * (reduceMotion ? 0.3 : 1);
    bodies.forEach(b => {
      b.angle += b.speed * k;
      b.pivot.rotation.y = -b.angle;
      b.mesh.rotation.y += 0.8 * k; // spin on own axis
    });
    sunMesh.rotation.y += 0.05 * k;
  }

  // Smoothly follow the chosen body
  if (focus === null) tmp.set(0, 0, 0);
  else if (focus === "sun") tmp.set(0, 0, 0);
  else focus.mesh.getWorldPosition(tmp);

  const step = tmp.clone().sub(controls.target).multiplyScalar(0.08);
  controls.target.add(step);
  camera.position.add(step);

  if (desiredDist !== null) {
    const offset = camera.position.clone().sub(controls.target);
    const len = offset.length();
    const next = len + (desiredDist - len) * 0.05;
    offset.setLength(next);
    camera.position.copy(controls.target).add(offset);
    if (Math.abs(next - desiredDist) < 0.3) desiredDist = null; // hand control back to the user
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
animate();
