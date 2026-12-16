// Renders the site from /api/content (edited in the admin panel).
const $ = (id) => document.getElementById(id);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// "Videos that\n*stop the* scroll." -> line breaks + outlined words
function rich(s) {
  return escapeHtml(s).replace(/\*([^*]+)\*/g, '<span class="outline">$1</span>').replace(/\n/g, "<br>");
}

function setText(id, value) { if (value !== undefined && $(id)) $(id).textContent = value; }

/* ---------------- video helpers ---------------- */
function youtubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : "";
}
function vimeoId(url) {
  const m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : "";
}
function thumbFor(w) {
  if (w.thumb) return w.thumb;
  if (w.type === "youtube") {
    const id = youtubeId(w.src);
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  }
  return "";
}

/* ---------------- render ---------------- */
function render(c) {
  const hero = c.hero || {};
  setText("heroEyebrow", hero.eyebrow);
  if (hero.title) $("hero-title").innerHTML = rich(hero.title);
  setText("heroLead", hero.lead);

  if (c.showreel) {
    const reel = $("heroReel");
    reel.src = c.showreel;
    reel.hidden = false;
    document.body.classList.add("has-reel");
  }

  // ticker (doubled so the loop is seamless)
  const ticker = $("ticker");
  ticker.innerHTML = "";
  const items = (c.ticker && c.ticker.length ? c.ticker : ["Reels", "Promo videos", "Social media"]);
  for (let r = 0; r < 2; r++) items.forEach((t) => { ticker.appendChild(el("span", "", t)); ticker.appendChild(el("i", "", "●")); });

  renderWorks(Array.isArray(c.works) ? c.works : []);

  const services = $("servicesList");
  services.innerHTML = "";
  (c.services || []).forEach((s, i) => {
    const a = el("article", "service");
    a.appendChild(el("span", "num", String(i + 1).padStart(2, "0")));
    a.appendChild(el("h3", "", s.title));
    a.appendChild(el("p", "", s.text));
    services.appendChild(a);
  });
  services.dataset.count = String((c.services || []).length);

  const process = $("processList");
  process.innerHTML = "";
  (c.process || []).forEach((s) => {
    const li = el("li");
    li.appendChild(el("span", "", s.title));
    li.appendChild(document.createTextNode(s.text || ""));
    process.appendChild(li);
  });

  const about = c.about || {};
  setText("about-title", about.title);
  const aboutText = $("aboutText");
  aboutText.innerHTML = "";
  String(about.text || "").split(/\n\s*\n/).filter(Boolean).forEach((p) => aboutText.appendChild(el("p", "", p.trim())));
  if (about.photo) $("aboutPhoto").src = about.photo;
  setText("aboutLanguages", about.languages);
  setText("aboutBased", about.basedIn);

  const contact = c.contact || {};
  if (contact.heading) $("contact-title").innerHTML = rich(contact.heading);
  const actions = $("contactActions");
  actions.innerHTML = "";
  const add = (href, label, primary) => {
    const a = el("a", "btn " + (primary ? "btn-primary" : "btn-ghost"), label);
    a.href = href;
    if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    actions.appendChild(a);
  };
  if (contact.whatsapp) add("https://wa.me/" + String(contact.whatsapp).replace(/\D/g, ""), "WhatsApp me", true);
  if (contact.email) add("mailto:" + contact.email, contact.email, false);
  if (contact.instagram) add(contact.instagram, "Instagram", false);
  if (contact.tiktok) add(contact.tiktok, "TikTok", false);
  if (contact.telegram) add(contact.telegram, "Telegram", false);
}

/* ---------------- works grid ---------------- */
let allWorks = [];
let activeFilter = "All";

function renderWorks(works) {
  allWorks = works;
  const filters = $("filters");
  filters.innerHTML = "";
  $("empty").hidden = works.length > 0;
  if (!works.length) { $("grid").innerHTML = ""; return; }

  const cats = [...new Set(works.map((w) => w.category).filter(Boolean))];
  if (cats.length > 1) {
    ["All", ...cats].forEach((c) => {
      const b = el("button", "filter", c);
      b.type = "button";
      b.setAttribute("aria-pressed", c === activeFilter ? "true" : "false");
      b.addEventListener("click", () => {
        activeFilter = c;
        [...filters.children].forEach((x) => x.setAttribute("aria-pressed", x.textContent === c ? "true" : "false"));
        drawGrid();
      });
      filters.appendChild(b);
    });
  }
  drawGrid();
}

function drawGrid() {
  const grid = $("grid");
  grid.innerHTML = "";
  const gv = el("div", "grid-v");
  const gh = el("div", "grid-h");
  grid.append(gv, gh);

  allWorks.forEach((w) => {
    if (activeFilter !== "All" && w.category !== activeFilter) return;
    const card = el("button", "card " + (w.orientation === "horizontal" ? "horizontal" : "vertical"));
    card.type = "button";
    card.setAttribute("aria-label", "Play: " + (w.title || "video"));

    const t = thumbFor(w);
    if (t) {
      const img = el("img");
      img.src = t; img.alt = ""; img.loading = "lazy";
      card.appendChild(img);
    } else if (w.type === "file") {
      const v = el("video");
      v.src = w.src + "#t=0.5"; v.muted = true; v.preload = "metadata"; v.playsInline = true;
      card.appendChild(v);
    } else {
      card.appendChild(el("div", "noimg"));
    }

    // play a muted preview on hover (desktop)
    if (w.type === "file") {
      let preview;
      card.addEventListener("mouseenter", () => {
        if (!preview) {
          preview = el("video", "preview");
          preview.src = w.src; preview.muted = true; preview.loop = true; preview.playsInline = true;
          card.insertBefore(preview, card.firstChild.nextSibling);
        }
        preview.play().catch(() => {});
        card.classList.add("previewing");
      });
      card.addEventListener("mouseleave", () => { if (preview) preview.pause(); card.classList.remove("previewing"); });
    }

    card.appendChild(el("span", "play"));
    if (w.duration) card.appendChild(el("span", "dur", fmtDur(w.duration)));
    const meta = el("span", "meta");
    if (w.category) meta.appendChild(el("span", "tag", w.category));
    if (w.title) meta.appendChild(el("span", "title", w.title));
    if (w.client) meta.appendChild(el("span", "client", w.client));
    card.appendChild(meta);

    card.addEventListener("click", () => openPlayer(w));
    (w.orientation === "horizontal" ? gh : gv).appendChild(card);
  });
}

function fmtDur(sec) {
  sec = Math.round(Number(sec) || 0);
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}

/* ---------------- player ---------------- */
const player = $("player");
const frame = $("playerFrame");

function openPlayer(w) {
  frame.innerHTML = "";
  frame.className = "player-frame " + (w.orientation === "horizontal" ? "horizontal" : "vertical");
  let node;
  if (w.type === "youtube") {
    node = el("iframe");
    node.src = `https://www.youtube-nocookie.com/embed/${youtubeId(w.src)}?autoplay=1&rel=0&playsinline=1`;
  } else if (w.type === "vimeo") {
    node = el("iframe");
    node.src = `https://player.vimeo.com/video/${vimeoId(w.src)}?autoplay=1`;
  } else {
    node = el("video");
    node.src = w.src; node.controls = true; node.autoplay = true; node.playsInline = true;
  }
  if (node.tagName === "IFRAME") {
    node.allow = "autoplay; fullscreen; picture-in-picture";
    node.allowFullscreen = true;
    node.title = w.title || "Video";
  }
  frame.appendChild(node);
  $("playerCaption").textContent = [w.title, w.client].filter(Boolean).join(" — ");
  player.showModal();
}
function closePlayer() { frame.innerHTML = ""; player.close(); }
$("playerClose").addEventListener("click", closePlayer);
player.addEventListener("click", (e) => { if (e.target === player) closePlayer(); });
player.addEventListener("close", () => { frame.innerHTML = ""; });

/* ---------------- page chrome ---------------- */
$("year").textContent = new Date().getFullYear();
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function reveal() {
  const targets = document.querySelectorAll(".section-head, .service, .process li, .about-photo, .about-text, .contact h2, .contact-actions, .empty, .card");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  targets.forEach((t) => { if (!t.classList.contains("in")) { t.classList.add("reveal"); io.observe(t); } });
}

/* ---------------- load ---------------- */
fetch("/api/content", { cache: "no-store" })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((c) => {
    render(c);
    reveal();
    window.__content = c;
    window.dispatchEvent(new CustomEvent("content", { detail: c }));
    buildTimeline();
  })
  .catch(() => { $("empty").hidden = false; reveal(); buildTimeline(); });

/* ---------------- editing timeline (scroll progress) ---------------- */
function buildTimeline() {
  const sections = [
    ["Intro", document.querySelector(".hero"), "#ff3b30"],
    ["Work", $("work"), "#ffd23f"],
    ["Services", $("services"), "#6aa0ff"],
    ["Process", document.querySelector("#processList")?.closest("section"), "#3ecf8e"],
    ["About", $("about"), "#c084fc"],
    ["Contact", $("contact"), "#ff8a3d"],
  ].filter((x) => x[1]);
  const clips = $("clips");
  const playhead = $("playhead");
  const timecode = $("timecode");
  const FPS = 25;
  const TOTAL_SECONDS = 90; // the page "lasts" 1:30 on the timeline

  function layout() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    clips.innerHTML = "";
    sections.forEach(([name, node, color], i) => {
      const top = Math.min(docH, Math.max(0, node.offsetTop - window.innerHeight * 0.3));
      const next = sections[i + 1] ? Math.min(docH, Math.max(0, sections[i + 1][1].offsetTop - window.innerHeight * 0.3)) : docH;
      const clip = el("button", "clip", name);
      clip.type = "button";
      clip.style.left = (top / docH) * 100 + "%";
      clip.style.width = Math.max(0, ((next - top) / docH) * 100) + "%";
      clip.style.setProperty("--c", color);
      clip.addEventListener("click", () => node.scrollIntoView({ behavior: "smooth" }));
      clips.appendChild(clip);
    });
    update();
  }
  function update() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / docH));
    playhead.style.left = p * 100 + "%";
    const frames = Math.round(p * TOTAL_SECONDS * FPS);
    const f = frames % FPS, s = Math.floor(frames / FPS) % 60, m = Math.floor(frames / FPS / 60);
    timecode.textContent = `00:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
  }
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", layout);
  new ResizeObserver(layout).observe(document.body);
  layout();
}
