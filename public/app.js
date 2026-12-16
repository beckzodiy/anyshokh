// Renders the site from /api/content (edited in the admin panel).
const $ = (id) => document.getElementById(id);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}
function setText(id, value) { if (value !== undefined && value !== null && $(id)) $(id).textContent = value; }

/* ---------------- icons ---------------- */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16.6 3c.4 2.2 1.8 3.7 4 3.9v3.2c-1.5.1-2.8-.3-4-1.1v6.4c0 3.4-2.4 5.9-5.8 5.9S5 18.9 5 15.7c0-3.4 2.9-5.9 6.5-5.4v3.3c-1.6-.4-3.2.6-3.2 2.1 0 1.3 1 2.3 2.4 2.3s2.5-1 2.5-2.6V3h3.4z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.4-1.2.4-3.8.4-3.8s0-2.6-.4-3.8zM10 15V9l5.2 3L10 15z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21.5 4.3 18.4 19c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.8-7.9c.4-.3-.1-.5-.6-.2L6.4 13 1.8 11.6c-1-.3-1-1 .2-1.5l18-6.9c.8-.3 1.6.2 1.5 1.1z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z"/></svg>',
  email: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4.4 7H4v.6l8 5.4 8-5.4V7h-.4L12 12.2z"/></svg>',
};
const SERVICE_ICONS = {
  social: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 40h32"/><rect x="11" y="28" width="6" height="10"/><rect x="21" y="22" width="6" height="16"/><rect x="31" y="16" width="6" height="22"/><path d="M10 22 20 14l7 5 12-11"/><path d="M33 8h6v6"/></svg>',
  edit: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="18" width="34" height="22" rx="2"/><path d="M7 18 9 10l32 0-2 8"/><path d="M15 10l-3 8M24 10l-3 8M33 10l-3 8"/><path d="M13 26h22M13 32h14"/></svg>',
  content: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M22 10H10a2 2 0 0 0-2 2v26a2 2 0 0 0 2 2h26a2 2 0 0 0 2-2V26"/><path d="M34 7l7 7-16 16h-7v-7z"/></svg>',
  reels: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="7" y="7" width="34" height="34" rx="9"/><path d="M7 17h34M16 7l5 10M27 7l5 10"/><path d="M21 23v11l9-5.5z" fill="currentColor"/></svg>',
  shoot: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="14" width="28" height="22" rx="3"/><path d="M33 22l10-6v18l-10-6z"/><circle cx="14" cy="21" r="2"/></svg>',
  ads: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2"><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2.5" fill="currentColor"/></svg>',
};
function serviceIcon(title) {
  const t = String(title || "").toLowerCase();
  if (/reel|short/.test(t)) return SERVICE_ICONS.reels;
  if (/social|smm|manage/.test(t)) return SERVICE_ICONS.social;
  if (/edit/.test(t)) return SERVICE_ICONS.edit;
  if (/shoot|film|camera/.test(t)) return SERVICE_ICONS.shoot;
  if (/\bads?\b|target|campaign/.test(t)) return SERVICE_ICONS.ads;
  return SERVICE_ICONS.content;
}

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
function fmtDur(sec) {
  sec = Math.round(Number(sec) || 0);
  return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
}

/* ---------------- links from contact settings ---------------- */
function linksFrom(contact) {
  const wa = contact.whatsapp ? "https://wa.me/" + String(contact.whatsapp).replace(/\D/g, "") : "";
  return {
    instagram: contact.instagram || "",
    tiktok: contact.tiktok || "",
    youtube: contact.youtube || "",
    telegram: contact.telegram || "",
    linkedin: contact.linkedin || "",
    whatsapp: wa,
    email: contact.email ? "mailto:" + contact.email : "",
  };
}
function iconLink(key, href, cls) {
  const a = el("a", cls);
  a.href = href;
  if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
  a.setAttribute("aria-label", key);
  a.innerHTML = ICONS[key];
  return a;
}

/* ---------------- render ---------------- */
function render(c) {
  const hero = c.hero || {};
  const contact = c.contact || {};
  const links = linksFrom(contact);

  // HERO (glowing name)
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
  }
  const socials = $("heroSocials");
  socials.innerHTML = "";
  ["instagram", "tiktok", "telegram", "whatsapp"].forEach((k) => { if (links[k]) socials.appendChild(iconLink(k, links[k], "social")); });
  const handle = $("heroHandle");
  const ig = String(contact.instagram || "").match(/instagram\.com\/([^/?#]+)/);
  if (ig) { handle.textContent = "@" + ig[1]; handle.href = contact.instagram; handle.target = "_blank"; handle.rel = "noopener"; }
  else if (contact.email) { handle.textContent = contact.email; handle.href = "mailto:" + contact.email; }

  // FIND ME ONLINE
  const online = $("onlineIcons");
  online.innerHTML = "";
  ["instagram", "tiktok", "youtube", "telegram", "linkedin", "whatsapp", "email"].forEach((k) => {
    if (links[k]) online.appendChild(iconLink(k, links[k], "ring"));
  });

  // BEHIND THE SCREEN
  const about = c.about || {};
  if (about.title) {
    $("about-title").textContent = "";
    String(about.title).split("\n").forEach((line, i) => {
      if (i) $("about-title").appendChild(document.createElement("br"));
      $("about-title").appendChild(document.createTextNode(line));
    });
  }
  const aboutText = $("aboutText");
  aboutText.innerHTML = "";
  String(about.text || "").split(/\n\s*\n/).filter(Boolean).forEach((p) => aboutText.appendChild(el("p", "", p.trim())));
  if (about.photo) $("aboutPhoto").src = about.photo;
  setText("aboutLanguages", about.languages);
  setText("aboutBased", about.basedIn);
  $("aboutLanguages").closest("li").hidden = !about.languages;
  $("aboutBased").closest("li").hidden = !about.basedIn;

  // WHAT I DO
  const services = $("servicesList");
  services.innerHTML = "";
  (c.services || []).forEach((s) => {
    const card = el("article", "service");
    card.insertAdjacentHTML("beforeend", serviceIcon(s.title));
    card.appendChild(el("h3", "", s.title));
    if (s.text) card.appendChild(el("p", "", s.text));
    services.appendChild(card);
  });

  // PROJECTS
  renderWorks(Array.isArray(c.works) ? c.works : []);

  // TOOLS
  const tools = $("toolsList");
  tools.innerHTML = "";
  (c.tools || []).forEach((t) => tools.appendChild(el("li", String(t).length > 3 ? "long" : "", t)));
  $("tools").hidden = !(c.tools || []).length;

  // CONTACT
  const ci = $("contactIcons");
  ci.innerHTML = "";
  ["instagram", "telegram", "email"].forEach((k) => { if (links[k]) ci.appendChild(iconLink(k, links[k], "")); });
  const btn = $("contactBtn");
  btn.href = links.whatsapp || links.email || "#";
  if (/^https?:/.test(btn.href)) { btn.target = "_blank"; btn.rel = "noopener"; }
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

/* ---------------- projects ---------------- */
let allWorks = [];
let activeFilter = "All";

function renderWorks(works) {
  allWorks = works;
  const filters = $("filters");
  filters.innerHTML = "";
  $("empty").hidden = works.length > 0;
  if (!works.length) { $("grid").innerHTML = ""; return; }
  const cats = [...new Set(works.map((w) => w.category).filter(Boolean))];
  if (cats.length > 1 && works.length > 3) {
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
  allWorks.forEach((w) => {
    if (activeFilter !== "All" && w.category !== activeFilter) return;
    const fig = el("figure", "project " + (w.orientation === "horizontal" ? "horizontal" : "vertical"));
    const card = el("button", "card");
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
    if (w.type === "file" && window.matchMedia("(hover: hover)").matches) {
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
    card.addEventListener("click", () => openPlayer(w, card));

    const cap = el("figcaption");
    cap.appendChild(el("span", "title", w.title || ""));
    if (w.category || w.client) cap.appendChild(el("span", "cat", [w.category, w.client].filter(Boolean).join(" · ")));
    fig.append(card, cap);
    grid.appendChild(fig);
  });
}

/* ---------------- player (grows out of the card) ---------------- */
const player = $("player");
const frame = $("playerFrame");
const shade = $("playerShade");
const caption = $("playerCaption");
const closeBtn = $("playerClose");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(.2, .8, .2, 1)";
let sourceCard = null;
let closing = false;

// Keyframe that makes the big frame look exactly like the card:
// scale evenly (no stretching) until it covers the card, then crop the rest with clip-path.
function cardPose(rect) {
  const f = frame.getBoundingClientRect();
  const s = Math.max(rect.width / f.width, rect.height / f.height);
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const fx = f.left + f.width / 2, fy = f.top + f.height / 2;
  const visW = rect.width / s, visH = rect.height / s;           // card size in frame pixels
  const insX = Math.max(0, (f.width - visW) / 2), insY = Math.max(0, (f.height - visH) / 2);
  const r = 10 / s;
  return {
    transform: `translate(${cx - fx}px, ${cy - fy}px) scale(${s})`,
    clipPath: `inset(${insY}px ${insX}px ${insY}px ${insX}px round ${r}px)`,
  };
}
function fullPose() {
  const r = parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0;
  return { transform: "none", clipPath: `inset(0px 0px 0px 0px round ${r}px)` };
}

function openPlayer(w, card) {
  sourceCard = card || null;
  closing = false;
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
    node.src = w.src; node.controls = true; node.playsInline = true;
    const t = thumbFor(w);
    if (t) node.poster = t;
  }
  if (node.tagName === "IFRAME") {
    node.allow = "autoplay; fullscreen; picture-in-picture";
    node.allowFullscreen = true;
    node.title = w.title || "Video";
  }
  frame.appendChild(node);

  // the card's picture rides along while the frame grows, then fades out
  const thumb = thumbFor(w);
  let ghost = null;
  if (thumb) {
    ghost = el("img", "ghost");
    ghost.src = thumb; ghost.alt = "";
    frame.appendChild(ghost);
  }
  caption.textContent = [w.title, w.client].filter(Boolean).join(" — ");
  player.showModal();

  const startVideo = () => { if (node.tagName === "VIDEO") node.play().catch(() => {}); };
  const rect = sourceCard && sourceCard.getBoundingClientRect();
  if (reduceMotion || !rect || !rect.width) {
    if (ghost) ghost.remove();
    startVideo();
    return;
  }

  const D = 520;
  if (node.tagName === "VIDEO") node.controls = false;   // controls appear after it lands
  const grow = frame.animate([cardPose(rect), fullPose()], { duration: D, easing: EASE });
  shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D * 0.8, easing: "ease-out" });
  [caption, closeBtn].forEach((n) => n.animate(
    [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
    { duration: 300, delay: D * 0.7, easing: "ease-out", fill: "backwards" }
  ));
  if (sourceCard) sourceCard.style.visibility = "hidden"; // the card "lifts out" of the grid
  grow.onfinish = () => {
    if (ghost) {
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: "ease-out" }).onfinish = () => ghost.remove();
    }
    if (node.tagName === "VIDEO") node.controls = true;
    startVideo();
  };
}

function closePlayer() {
  if (closing || !player.open) return;
  closing = true;
  const media = frame.querySelector("video");
  if (media) { media.pause(); media.controls = false; }
  const iframe = frame.querySelector("iframe");
  if (iframe) iframe.style.visibility = "hidden";

  const finish = () => {
    frame.innerHTML = "";
    if (sourceCard) sourceCard.style.visibility = "";
    const y = window.scrollY;
    player.close();
    window.scrollTo(0, y);                                   // no page jump after closing
    if (sourceCard) sourceCard.focus({ preventScroll: true });
    closing = false;
  };
  const rect = sourceCard && sourceCard.getBoundingClientRect();
  if (reduceMotion || !rect || !rect.width) { finish(); return; }

  // put the card picture back on top so it shrinks home looking like the card
  const img = sourceCard.querySelector("img");
  if (img) {
    const ghost = el("img", "ghost");
    ghost.src = img.currentSrc || img.src; ghost.alt = "";
    frame.appendChild(ghost);
    ghost.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, fill: "forwards" });
  }
  const D = 440;
  [caption, closeBtn].forEach((n) => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }));
  shade.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D, easing: "ease-in", fill: "forwards" });
  const anim = frame.animate([fullPose(), cardPose(rect)], { duration: D, easing: EASE, fill: "forwards" });
  anim.onfinish = () => {
    finish();
    anim.cancel();
    shade.getAnimations().forEach((a) => a.cancel());
    [caption, closeBtn].forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
  };
}

closeBtn.addEventListener("click", closePlayer);
shade.addEventListener("click", closePlayer);
player.addEventListener("cancel", (e) => { e.preventDefault(); closePlayer(); }); // Esc key

/* ---------------- nav ---------------- */
$("year").textContent = new Date().getFullYear();
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
const burger = $("burger");
const navLinks = $("navLinks");
burger.addEventListener("click", () => {
  const open = !navLinks.classList.contains("open");
  navLinks.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
});
navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
  navLinks.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
}));

function reveal() {
  const targets = document.querySelectorAll(".online, .about-photo, .about-text, .block-head, .service, .project, .tools li, .contact");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.1 });
  targets.forEach((t) => { if (!t.classList.contains("in")) { t.classList.add("reveal"); io.observe(t); } });
}

/* ---------------- editing timeline (scroll progress) ---------------- */
function buildTimeline() {
  const sections = [
    ["Intro", document.querySelector(".hero"), "#ff3b30"],
    ["Online", $("online"), "#ff8a3d"],
    ["About", $("about"), "#c084fc"],
    ["Services", $("services"), "#6aa0ff"],
    ["Work", $("work"), "#ffd23f"],
    ["Tools", $("tools"), "#3ecf8e"],
    ["Contact", $("contact"), "#ff5c8a"],
  ].filter((x) => x[1] && !x[1].hidden);
  const clips = $("clips");
  const playhead = $("playhead");
  const timecode = $("timecode");
  const FPS = 25;
  const TOTAL_SECONDS = 90;

  function layout() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    clips.innerHTML = "";
    sections.forEach(([name, node, color], i) => {
      const top = Math.min(docH, Math.max(0, node.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3));
      const nextNode = sections[i + 1] && sections[i + 1][1];
      const next = nextNode ? Math.min(docH, Math.max(0, nextNode.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3)) : docH;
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

/* ---------------- load ---------------- */
fetch("/api/content", { cache: "no-store" })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((c) => { render(c); reveal(); buildTimeline(); })
  .catch(() => { $("empty").hidden = false; reveal(); buildTimeline(); });
