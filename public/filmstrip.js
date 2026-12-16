// Film strip between sections, filled with his video covers.
// Computers: real 3D strip that waves and twists (three.js).
// Phones: a light CSS version (no second WebGL scene, so phones don't run out of memory).
const canvas = document.getElementById("filmstrip");
const wrap = canvas && canvas.parentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;

/* ---------- the film picture (shared by both versions) ---------- */
const FRAMES = 10;
const FW = 300, FH = 200;
const W = FRAMES * FW, H = 300;
const tex2d = document.createElement("canvas");
tex2d.width = W; tex2d.height = H;
const ctx = tex2d.getContext("2d");
const palettes = [
  ["#ff3b30", "#2b0d0b"], ["#ffd23f", "#2a1f05"], ["#6aa0ff", "#0b1430"], ["#3ecf8e", "#06231a"],
  ["#c084fc", "#1d0b2e"], ["#ff8a3d", "#2b1205"],
];
let images = [];
const listeners = [];

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawFilm() {
  ctx.fillStyle = "#0a0a0c";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < FRAMES; i++) {
    const x = i * FW;
    ctx.fillStyle = "#f2f0ea";
    for (let k = 0; k < 4; k++) {
      roundRect(x + 22 + k * 72, 14, 34, 22, 5); ctx.fill();
      roundRect(x + 22 + k * 72, H - 36, 34, 22, 5); ctx.fill();
    }
    const fx = x + 18, fy = 50, fw = FW - 36, fh = FH;
    ctx.save();
    roundRect(fx, fy, fw, fh, 8); ctx.clip();
    const img = images.length ? images[i % images.length] : null;
    if (img) {
      const s = Math.max(fw / img.width, fh / img.height);
      ctx.drawImage(img, fx + (fw - img.width * s) / 2, fy + (fh - img.height * s) / 2, img.width * s, img.height * s);
    } else {
      const [a, b] = palettes[i % palettes.length];
      const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      g.addColorStop(0, a); g.addColorStop(1, b);
      ctx.fillStyle = g; ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.beginPath(); ctx.arc(fx + fw * 0.7, fy + fh * 0.35, 38, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#ffd23f";
    ctx.font = "bold 13px Arial, sans-serif";
    ctx.fillText(`ANYSHOKH  ${String(i + 1).padStart(2, "0")}A`, x + 26, H - 44);
  }
  listeners.forEach((fn) => fn());
}

function loadCovers(content) {
  const covers = (content && content.works ? content.works : [])
    .map((w) => w.thumb)
    .filter((t) => typeof t === "string" && t.startsWith("/"));
  if (!covers.length) return;
  Promise.all(covers.slice(0, FRAMES).map((src) => new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  }))).then((list) => {
    images = list.filter(Boolean);
    if (images.length) drawFilm();
  });
}

if (canvas) {
  drawFilm();
  if (mobile) initCss(); else initWebGL();
  if (window.__content) loadCovers(window.__content);
  window.addEventListener("content", (e) => loadCovers(e.detail));
}

/* ---------- phone version: CSS only ---------- */
function initCss() {
  canvas.remove();
  wrap.classList.add("film-css");
  const strip = document.createElement("div");
  strip.className = "film-css-strip";
  const a = document.createElement("img");
  const b = document.createElement("img");
  a.alt = b.alt = "";
  strip.append(a, b);
  wrap.appendChild(strip);
  const update = () => {
    tex2d.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const old = a.src;
      a.src = b.src = url;
      if (old && old.startsWith("blob:")) URL.revokeObjectURL(old);
    }, "image/jpeg", 0.8);
  };
  listeners.push(update);
  update();
}

/* ---------- computer version: real 3D ---------- */
async function initWebGL() {
  const THREE = await import("three");
  const { RoomEnvironment } = await import("/vendor/RoomEnvironment.js");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (_) {
    initCss();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.style.display = "none"; });

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const texture = new THREE.CanvasTexture(tex2d);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  listeners.push(() => { texture.needsUpdate = true; });

  const LEN = 30, HEIGHT = 1.9, SEG = 240;
  const geo = new THREE.PlaneGeometry(LEN, HEIGHT, SEG, 1);
  const base = Float32Array.from(geo.attributes.position.array);
  texture.repeat.set(LEN / (HEIGHT * (W / H)), 1);
  const mat = new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.15, envMapIntensity: 0.9 });
  const strip = new THREE.Mesh(geo, mat);
  strip.rotation.z = -0.08;
  scene.add(strip);

  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2, 3, 6);
  scene.add(key);
  const red = new THREE.PointLight(0xff3b30, 18, 12); red.position.set(-6, -1, 3); scene.add(red);
  const gold = new THREE.PointLight(0xffd23f, 18, 12); gold.position.set(6, 1, 3); scene.add(gold);

  function bend(t) {
    const pos = geo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      const x = base[i], y = base[i + 1];
      const twist = Math.sin(x * 0.16 + t * 0.5) * 0.75;
      const waveY = Math.sin(x * 0.22 + t * 0.7) * 0.45;
      const waveZ = Math.cos(x * 0.18 + t * 0.6) * 1.2;
      pos[i + 1] = y * Math.cos(twist) + waveY;
      pos[i + 2] = y * Math.sin(twist) + waveZ;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }
  bend(0);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w < 700 ? 17 : 12;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = false;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: "100px" }).observe(wrap);

  const clock = new THREE.Clock();
  let drawnStatic = false;
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    if (!reduceMotion) {
      bend(t);
      texture.offset.x = -(t * 0.035 + window.scrollY * 0.00025);
    } else if (drawnStatic) {
      return;
    }
    drawnStatic = true;
    renderer.render(scene, camera);
  }
  frame();
}
