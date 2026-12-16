(function () {
  "use strict";
  var S = window.SITE || {};
  var works = Array.isArray(S.works) ? S.works : [];

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  /* ---------- year ---------- */
  $("year").textContent = new Date().getFullYear();

  /* ---------- nav background on scroll ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- hero showreel ---------- */
  if (S.showreel) {
    var reel = $("heroReel");
    reel.src = S.showreel;
    reel.hidden = false;
  }

  /* ---------- video helpers ---------- */
  function youtubeId(url) {
    var m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    return m ? m[1] : "";
  }
  function vimeoId(url) {
    var m = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? m[1] : "";
  }
  function thumbFor(w) {
    if (w.thumb) return w.thumb;
    if (w.type === "youtube") {
      var id = youtubeId(w.src);
      return id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "";
    }
    return "";
  }

  /* ---------- work grid ---------- */
  var grid = $("grid");
  var filters = $("filters");
  var active = "All";

  function render() {
    grid.innerHTML = "";
    var gv = el("div", "grid-v"), gh = el("div", "grid-h");
    grid.appendChild(gv); grid.appendChild(gh);
    works.forEach(function (w, i) {
      if (active !== "All" && w.category !== active) return;
      var card = el("button", "card " + (w.orientation === "horizontal" ? "horizontal" : "vertical"));
      card.type = "button";
      card.setAttribute("aria-label", "Play: " + (w.title || "video"));

      var t = thumbFor(w);
      if (t) {
        var img = el("img");
        img.src = t; img.alt = ""; img.loading = "lazy";
        card.appendChild(img);
      } else if (w.type === "file") {
        var v = el("video");
        v.src = w.src + "#t=0.5"; v.muted = true; v.preload = "metadata"; v.playsInline = true;
        card.appendChild(v);
        card.addEventListener("mouseenter", function () { v.play().catch(function () {}); });
        card.addEventListener("mouseleave", function () { v.pause(); });
      } else {
        card.appendChild(el("div", "noimg"));
      }

      card.appendChild(el("span", "play"));
      var meta = el("span", "meta");
      if (w.category) meta.appendChild(el("span", "tag", w.category));
      if (w.title) meta.appendChild(el("span", "title", w.title));
      if (w.client) meta.appendChild(el("span", "client", w.client));
      card.appendChild(meta);

      card.addEventListener("click", function () { openPlayer(works[i]); });
      (w.orientation === "horizontal" ? gh : gv).appendChild(card);
    });
  }

  function buildFilters() {
    var cats = [];
    works.forEach(function (w) { if (w.category && cats.indexOf(w.category) < 0) cats.push(w.category); });
    if (cats.length < 2) return;
    ["All"].concat(cats).forEach(function (c) {
      var b = el("button", "filter", c);
      b.type = "button";
      b.setAttribute("aria-pressed", c === active ? "true" : "false");
      b.addEventListener("click", function () {
        active = c;
        Array.prototype.forEach.call(filters.children, function (x) {
          x.setAttribute("aria-pressed", x.textContent === c ? "true" : "false");
        });
        render();
      });
      filters.appendChild(b);
    });
  }

  if (works.length) {
    buildFilters();
    render();
  } else {
    $("empty").hidden = false;
  }

  /* ---------- player ---------- */
  var player = $("player");
  var frame = $("playerFrame");
  var caption = $("playerCaption");

  function openPlayer(w) {
    frame.innerHTML = "";
    frame.className = "player-frame " + (w.orientation === "horizontal" ? "horizontal" : "vertical");
    var node;
    if (w.type === "youtube") {
      node = el("iframe");
      node.src = "https://www.youtube-nocookie.com/embed/" + youtubeId(w.src) + "?autoplay=1&rel=0&playsinline=1";
    } else if (w.type === "vimeo") {
      node = el("iframe");
      node.src = "https://player.vimeo.com/video/" + vimeoId(w.src) + "?autoplay=1";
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
    caption.textContent = [w.title, w.client].filter(Boolean).join(" — ");
    if (typeof player.showModal === "function") player.showModal();
    else player.setAttribute("open", "");
  }
  function closePlayer() {
    frame.innerHTML = "";
    if (typeof player.close === "function") player.close();
    else player.removeAttribute("open");
  }
  $("playerClose").addEventListener("click", closePlayer);
  player.addEventListener("click", function (e) { if (e.target === player) closePlayer(); });
  player.addEventListener("close", function () { frame.innerHTML = ""; });

  /* ---------- contact buttons ---------- */
  var actions = $("contactActions");
  function addAction(href, label, primary) {
    var a = el("a", "btn " + (primary ? "btn-primary" : "btn-ghost"), label);
    a.href = href;
    if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    actions.appendChild(a);
  }
  if (S.whatsapp) addAction("https://wa.me/" + String(S.whatsapp).replace(/\D/g, ""), "WhatsApp me", true);
  if (S.email) addAction("mailto:" + S.email, S.email, false);
  if (S.instagram) addAction(S.instagram, "Instagram", false);
  if (S.tiktok) addAction(S.tiktok, "TikTok", false);
  if (S.telegram) addAction(S.telegram, "Telegram", false);

  /* ---------- reveal on scroll ---------- */
  var targets = document.querySelectorAll(".section-head, .service, .process li, .about-photo, .about-text, .contact h2, .contact-actions, .empty");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    Array.prototype.forEach.call(targets, function (t) { t.classList.add("reveal"); io.observe(t); });
  }
})();
