// 3D video camera for the hero. Turns as you scroll, follows the mouse a little.
import * as THREE from "three";
import { RoomEnvironment } from "/vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "/vendor/RoundedBoxGeometry.js";

const canvas = document.getElementById("hero3d");
const hero = document.querySelector(".hero");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: mobile ? "low-power" : "high-performance" });
} catch (e) {
  canvas.remove();
}

if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.style.display = "none"; });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.35, 9.5);

  /* ---------- materials ---------- */
  const M = {
    body: new THREE.MeshStandardMaterial({ color: 0x1b1b20, metalness: 0.55, roughness: 0.38 }),
    panel: new THREE.MeshStandardMaterial({ color: 0x2b2b33, metalness: 0.4, roughness: 0.5 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0d0d10, metalness: 0.1, roughness: 0.85 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb9bcc4, metalness: 1, roughness: 0.22 }),
    accent: new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.3, roughness: 0.35, emissive: 0xffb000, emissiveIntensity: 0.35 }),
    red: new THREE.MeshStandardMaterial({ color: 0xff3b30, metalness: 0.2, roughness: 0.3, emissive: 0xff1a10, emissiveIntensity: 1.6 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x0b1230, metalness: 0.15, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03,
      iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 620], envMapIntensity: 2.2,
    }),
    innerGlass: new THREE.MeshPhysicalMaterial({ color: 0x050510, metalness: 0.6, roughness: 0.1, clearcoat: 1 }),
  };

  /* ---------- side monitor with live "REC" screen ---------- */
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 512; screenCanvas.height = 320;
  const sctx = screenCanvas.getContext("2d");
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const start = performance.now();
  function drawScreen(blink) {
    const g = sctx.createLinearGradient(0, 0, 512, 320);
    g.addColorStop(0, "#2b1a0f"); g.addColorStop(0.5, "#5a2d12"); g.addColorStop(1, "#160d14");
    sctx.fillStyle = g; sctx.fillRect(0, 0, 512, 320);
    // soft "scene" shapes
    sctx.fillStyle = "rgba(255,210,63,.35)"; sctx.beginPath(); sctx.arc(360, 120, 70, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = "rgba(255,59,48,.25)"; sctx.fillRect(40, 210, 260, 70);
    // frame guides
    sctx.strokeStyle = "rgba(255,255,255,.5)"; sctx.lineWidth = 3;
    [[24, 24], [488, 24], [24, 296], [488, 296]].forEach(([x, y]) => {
      const dx = x < 256 ? 1 : -1, dy = y < 160 ? 1 : -1;
      sctx.beginPath(); sctx.moveTo(x, y + dy * 30); sctx.lineTo(x, y); sctx.lineTo(x + dx * 30, y); sctx.stroke();
    });
    // REC + timecode
    const secs = Math.floor((performance.now() - start) / 1000);
    const tc = `00:${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
    if (blink) { sctx.fillStyle = "#ff3b30"; sctx.beginPath(); sctx.arc(52, 60, 12, 0, Math.PI * 2); sctx.fill(); }
    sctx.fillStyle = "#fff"; sctx.font = "bold 30px Arial, sans-serif"; sctx.fillText("REC", 74, 71);
    sctx.font = "26px Arial, sans-serif"; sctx.fillText(tc, 330, 71);
    sctx.font = "22px Arial, sans-serif"; sctx.fillStyle = "rgba(255,255,255,.8)"; sctx.fillText("4K  25p  ISO 800", 44, 284);
    screenTex.needsUpdate = true;
  }
  drawScreen(true);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });

  /* ---------- camera model ---------- */
  const rig = new THREE.Group();
  const model = new THREE.Group();
  rig.add(model);
  scene.add(rig);

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = model) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // body
  add(new RoundedBoxGeometry(1.7, 1.25, 2.3, 6, 0.14), M.body);
  add(new RoundedBoxGeometry(0.06, 0.9, 1.7, 4, 0.03), M.panel, 0.86, -0.02, -0.05);
  add(new RoundedBoxGeometry(0.06, 0.9, 1.7, 4, 0.03), M.panel, -0.86, -0.02, -0.05);
  // vents on the right side
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.02, 0.05, 0.9), M.rubber, -0.9, 0.3 - i * 0.12, -0.25);

  // lens (points +Z)
  const lens = new THREE.Group();
  lens.position.set(0, -0.02, 1.15);
  model.add(lens);
  const cyl = (rt, rb, len, mat, z, seg = 64) => {
    const m = add(new THREE.CylinderGeometry(rt, rb, len, seg, 1, false), mat, 0, 0, z, lens);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  cyl(0.6, 0.6, 0.14, M.steel, 0.07);              // mount
  cyl(0.55, 0.55, 0.55, M.rubber, 0.42);            // barrel
  for (let i = 0; i < 9; i++) {                      // focus ring grip
    const r = add(new THREE.TorusGeometry(0.555, 0.018, 8, 64), M.rubber, 0, 0, 0.2 + i * 0.05, lens);
  }
  cyl(0.57, 0.57, 0.06, M.accent, 0.73);             // accent ring
  cyl(0.56, 0.56, 0.35, M.body, 0.93);               // front barrel
  cyl(0.66, 0.58, 0.2, M.rubber, 1.2);              // hood
  const glass = add(new THREE.SphereGeometry(0.62, 64, 32, 0, Math.PI * 2, 0, 0.55), M.glass, 0, 0, 1.0, lens);
  glass.rotation.x = Math.PI / 2;
  glass.scale.set(0.82, 0.55, 0.82);
  const inner = add(new THREE.TorusGeometry(0.33, 0.03, 12, 64), M.innerGlass, 0, 0, 1.12, lens);

  // top handle
  add(new RoundedBoxGeometry(0.16, 0.42, 0.16, 3, 0.05), M.body, 0, 0.82, 0.75);
  add(new RoundedBoxGeometry(0.16, 0.42, 0.16, 3, 0.05), M.body, 0, 0.82, -0.75);
  add(new RoundedBoxGeometry(0.24, 0.16, 2.1, 4, 0.07), M.rubber, 0, 1.08, 0);
  // shotgun mic on the handle
  const mic = add(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 24), M.panel, 0.32, 1.12, 0.65);
  mic.rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.22, 0.1, 0.12), M.rubber, 0.16, 1.1, 0.65);
  const foam = add(new THREE.SphereGeometry(0.1, 20, 12), M.rubber, 0.32, 1.12, 1.25);
  foam.scale.set(1, 1, 1.6);

  // record button + mode dial
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 32), M.red, 0.45, 0.64, -0.6);
  add(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 40), M.steel, -0.45, 0.65, -0.55);

  // viewfinder (rear)
  add(new RoundedBoxGeometry(0.42, 0.34, 0.5, 4, 0.08), M.body, -0.38, 0.4, -1.32);
  const eyecup = add(new THREE.CylinderGeometry(0.15, 0.19, 0.2, 32), M.rubber, -0.38, 0.4, -1.65);
  eyecup.rotation.x = Math.PI / 2;

  // flip-out monitor on the left
  const monitor = new THREE.Group();
  monitor.position.set(1.14, 0.12, 0.2);
  monitor.rotation.y = 0.4;
  model.add(monitor);
  add(new RoundedBoxGeometry(0.08, 0.86, 1.3, 4, 0.04), M.body, 0, 0, 0, monitor);
  const screen = add(new THREE.PlaneGeometry(1.16, 0.74), screenMat, 0.045, 0, 0, monitor);
  screen.rotation.y = Math.PI / 2;
  add(new THREE.BoxGeometry(0.2, 0.08, 0.08), M.steel, -0.12, 0.3, -0.2, monitor);

  // tally light (front)
  const tally = add(new THREE.SphereGeometry(0.05, 16, 12), M.red, 0.62, 0.45, 1.16);

  // grip strap shape on the right
  add(new RoundedBoxGeometry(0.12, 0.7, 1.3, 4, 0.05), M.rubber, -0.98, -0.05, 0.1);

  model.scale.setScalar(0.92);

  /* ---------- lights ---------- */
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2);
  key.position.set(4, 5, 6);
  scene.add(key);
  const rimRed = new THREE.PointLight(0xff3b30, 30, 14);
  rimRed.position.set(-4, 1.5, -3);
  scene.add(rimRed);
  const rimGold = new THREE.PointLight(0xffd23f, 26, 14);
  rimGold.position.set(4, -1.5, -2.5);
  scene.add(rimGold);
  const lensGlow = new THREE.PointLight(0x6aa0ff, 6, 4);
  lensGlow.position.set(0, 0, 3.6);
  scene.add(lensGlow);
  scene.add(new THREE.AmbientLight(0xffffff, 0.15));

  /* ---------- dust particles ---------- */
  const count = mobile ? 120 : 420;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xffe6a8, size: 0.03, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(dust);

  /* ---------- layout ---------- */
  let narrow = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    narrow = w / h < 1.1;
    camera.position.z = narrow ? 11 : 9.5;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* ---------- input ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollP = 0;
  const onScroll = () => {
    const h = hero.offsetHeight || window.innerHeight;
    scrollP = Math.min(1, Math.max(0, window.scrollY / h));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  let visible = true;
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0 }).observe(hero);

  /* ---------- animate ---------- */
  const clock = new THREE.Clock();
  let smoothP = scrollP;
  let lastSecond = -1;
  let intro = 0;

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    intro = Math.min(1, intro + 0.012);
    const ease = 1 - Math.pow(1 - intro, 3);

    smoothP += (scrollP - smoothP) * 0.08;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    // base pose: three-quarter view with the lens towards the viewer
    const spin = reduceMotion ? 0 : smoothP * Math.PI * 1.15;
    rig.rotation.y = -0.5 + spin + mouse.x * 0.25 + (1 - ease) * -1.2;
    rig.rotation.x = 0.12 + mouse.y * 0.12 - smoothP * 0.25;
    rig.rotation.z = Math.sin(t * 0.6) * 0.02;
    rig.position.y = (reduceMotion ? 0 : Math.sin(t * 0.9) * 0.08) + smoothP * 1.2 + (narrow ? 0.2 : 0);
    rig.position.x = narrow ? 0 : 0.2;
    rig.scale.setScalar((narrow ? 0.85 : 1) * (0.7 + 0.3 * ease) * (1 - smoothP * 0.25));

    monitor.rotation.y = 0.4 + Math.sin(t * 0.5) * 0.06;
    dust.rotation.y = t * 0.015;
    dust.position.y = Math.sin(t * 0.2) * 0.2;

    const sec = Math.floor(t * 2);
    if (sec !== lastSecond) {
      lastSecond = sec;
      const on = sec % 2 === 0;
      M.red.emissiveIntensity = on ? 1.8 : 0.25;
      drawScreen(on);
    }

    renderer.render(scene, camera);
  }
  frame();
  canvas.classList.add("ready");
}
