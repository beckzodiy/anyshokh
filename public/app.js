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
  if (hero.bigText) $("heroBig").dataset.full = hero.bigText;
  if (hero.bigTextMobile) $("heroBig").dataset.short = hero.bigTextMobile;
  setText("heroEyebrow", hero.eyebrow);
  setText("heroRight", hero.right);
  if (hero.portrait) $("heroPortrait").src = hero.portrait;
  fitName();

  if (c.showreel) {
    const reel = $("heroReel");
    reel.src = c.showreel;
    reel.hidden = false;
    document.body.classList.add("has-reel");
  }

  // round social icons bottom-left, handle bottom-right
  const contact0 = c.contact || {};
  const socials = $("heroSocials");
  socials.innerHTML = "";
  const icons = {
    instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.6 3c.4 2.2 1.8 3.7 4 3.9v3.2c-1.5.1-2.8-.3-4-1.1v6.4c0 3.4-2.4 5.9-5.8 5.9S5 18.9 5 15.7c0-3.4 2.9-5.9 6.5-5.4v3.3c-1.6-.4-3.2.6-3.2 2.1 0 1.3 1 2.3 2.4 2.3s2.5-1 2.5-2.6V3h3.4z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21.5 4.3 18.4 19c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.8-7.9c.4-.3-.1-.5-.6-.2L6.4 13 1.8 11.6c-1-.3-1-1 .2-1.5l18-6.9c.8-.3 1.6.2 1.5 1.1z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>',
  };
  const addSocial = (key, href) => {
    if (!href) return;
    const a = el("a", "social");
    a.href = href; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", key);
    a.innerHTML = icons[key];
    socials.appendChild(a);
  };
  addSocial("instagram", contact0.instagram);
  addSocial("tiktok", contact0.tiktok);
  addSocial("telegram", contact0.telegram);
  addSocial("whatsapp", contact0.whatsapp ? "https://wa.me/" + String(contact0.whatsapp).replace(/\D/g, "") : "");
  const handle = $("heroHandle");
  const ig = String(contact0.instagram || "").match(/instagram\.com\/([^/?#]+)/);
  if (ig) { handle.textContent = "@" + ig[1]; handle.href = contact0.instagram; handle.target = "_blank"; handle.rel = "noopener"; }
  else if (contact0.email) { handle.textContent = contact0.email; handle.href = "mailto:" + contact0.email; }

  // ticker (only if present on the page)
  const ticker = $("ticker");
  if (ticker) {
    ticker.innerHTML = "";
    const items = (c.ticker && c.ticker.length ? c.ticker : ["Reels", "Promo videos", "Social media"]);
    for (let r = 0; r < 2; r++) items.forEach((t) => { ticker.appendChild(el("span", "", t)); ticker.appendChild(el("i", "", "●")); });
  }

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

/* ---------------- giant name fits the screen width ---------------- */
function fitName() {
  const name = $("heroBig");
  const box = name && name.closest(".hero");
  if (!name || !box) return;
  const phone = window.matchMedia("(max-width: 860px)").matches;
  const text = (phone ? name.dataset.short : name.dataset.full) || name.dataset.full || name.textContent;
  if (name.textContent !== text) name.textContent = text;
  name.style.fontSize = "100px";
  const w = name.getBoundingClientRect().width || 1;
  name.style.fontSize = (100 * (box.clientWidth * 0.94) / w).toFixed(2) + "px";
  const r = name.getBoundingClientRect(), hb = box.getBoundingClientRect();
  box.style.setProperty("--nb", Math.round(r.bottom - hb.top + 18) + "px");
}
window.addEventListener("resize", fitName);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);
fitName();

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
