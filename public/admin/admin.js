// anyshokh.com admin panel
const $ = (id) => document.getElementById(id);
const PART_SIZE = 20 * 1024 * 1024; // 20 MB chunks (R2 needs equal parts of 5 MB or more)

let content = null;
let dirty = false;
let pendingDeletes = new Set(); // uploaded files to remove after the next save

/* ---------------- api ---------------- */
async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { "x-admin": "1", ...(opts.body && !(opts.body instanceof Blob) ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) },
    credentials: "same-origin",
  });
  let data = {};
  try { data = await res.json(); } catch (_) { /* no body */ }
  if (res.status === 401 && path !== "/api/login") showLogin("Your session ended. Please log in again.");
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/* ---------------- login ---------------- */
function showLogin(msg = "") {
  $("editorView").hidden = true;
  $("loginView").hidden = false;
  $("loginMsg").textContent = msg;
  $("password").focus();
}

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginMsg").textContent = "";
  try {
    await api("/api/login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
    $("password").value = "";
    await openEditor();
  } catch (err) {
    $("loginMsg").textContent = err.message;
  }
});

$("logoutBtn").addEventListener("click", async () => {
  if (dirty && !confirm("You have unsaved changes. Log out anyway?")) return;
  await api("/api/logout", { method: "POST" }).catch(() => {});
  showLogin();
});

async function openEditor() {
  content = await (await fetch("/api/content", { cache: "no-store" })).json();
  content.works = content.works || [];
  content.services = content.services || [];
  content.tools = content.tools || [];
  content.hero = content.hero || {};
  content.about = content.about || {};
  content.contact = content.contact || {};
  $("loginView").hidden = true;
  $("editorView").hidden = false;
  renderAll();
  setDirty(false);
}

/* ---------------- dirty / save ---------------- */
function setDirty(v, msg) {
  dirty = v;
  const bar = $("savebar");
  bar.classList.toggle("dirty", v);
  bar.classList.remove("ok", "err");
  $("saveBtn").disabled = !v;
  $("saveMsg").textContent = msg || (v ? "Unsaved changes" : "All changes saved");
}

$("saveBtn").addEventListener("click", save);
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); if (dirty) save(); }
});
window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

async function save() {
  $("saveBtn").disabled = true;
  $("saveMsg").textContent = "Saving…";
  try {
    await api("/api/content", { method: "PUT", body: JSON.stringify(content) });
    // clean up files that were removed from the site
    const stillUsed = new Set(JSON.stringify(content).match(/uploads\/[^"\\]+/g) || []);
    for (const key of pendingDeletes) {
      if (!stillUsed.has(key)) await api("/api/media?key=" + encodeURIComponent(key), { method: "DELETE" }).catch(() => {});
    }
    pendingDeletes = new Set();
    setDirty(false, "Saved ✓ — live on the site");
    $("savebar").classList.add("ok");
  } catch (err) {
    $("saveBtn").disabled = false;
    $("saveMsg").textContent = "Not saved: " + err.message;
    $("savebar").classList.add("err");
  }
}

function forget(url) {
  if (typeof url === "string" && url.startsWith("/media/uploads/")) pendingDeletes.add(url.slice(7));
}

/* ---------------- uploads ---------------- */
function uploadPartXHR(url, blob, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("x-admin", "1");
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded); };
    xhr.onload = () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch (_) { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new Error(data.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(blob);
  });
}

// Uploads a file in chunks; returns its public URL (/media/uploads/...)
async function uploadFile(file, onProgress = () => {}) {
  const { key, uploadId } = await api("/api/upload/create", {
    method: "POST", body: JSON.stringify({ name: file.name || "file", type: file.type || "application/octet-stream" }),
  });
  const parts = [];
  const total = file.size || 1;
  let done = 0;
  try {
    for (let i = 0, n = 1; i < Math.max(file.size, 1); i += PART_SIZE, n++) {
      const chunk = file.slice(i, i + PART_SIZE);
      let attempt = 0;
      for (;;) {
        try {
          const part = await uploadPartXHR(
            `/api/upload/part?key=${encodeURIComponent(key)}&uploadId=${encodeURIComponent(uploadId)}&part=${n}`,
            chunk, (loaded) => onProgress((done + loaded) / total));
          parts.push(part);
          break;
        } catch (err) {
          if (++attempt >= 3) throw err;
          await new Promise((r) => setTimeout(r, 1500 * attempt));
        }
      }
      done += chunk.size;
      onProgress(done / total);
    }
    const res = await api("/api/upload/complete", { method: "POST", body: JSON.stringify({ key, uploadId, parts }) });
    return res.url;
  } catch (err) {
    api("/api/upload/abort", { method: "POST", body: JSON.stringify({ key, uploadId }) }).catch(() => {});
    throw err;
  }
}

// Grabs a frame from a video file as a JPEG, and tells us if it's vertical
function videoInfo(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    let finished = false;
    const finish = (blob) => {
      if (finished) return;
      finished = true;
      const orientation = v.videoWidth > v.videoHeight ? "horizontal" : "vertical";
      URL.revokeObjectURL(url);
      resolve({ thumb: blob, orientation, duration: isFinite(v.duration) ? Math.round(v.duration) : 0 });
    };
    v.addEventListener("loadedmetadata", () => {
      v.currentTime = Math.min(1, (v.duration || 2) / 3);
    });
    v.addEventListener("seeked", () => {
      try {
        const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(v.videoWidth * scale); c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        c.toBlob((b) => finish(b), "image/jpeg", 0.82);
      } catch (_) { finish(null); }
    });
    v.addEventListener("error", () => finish(null));
    setTimeout(() => finish(null), 15000);
  });
}

function progressRow(label) {
  const row = document.createElement("div");
  row.className = "upload";
  row.innerHTML = `<div class="name"></div><div class="bar"><span></span></div>`;
  row.querySelector(".name").textContent = label;
  $("uploads").appendChild(row);
  return {
    set(p, text) {
      row.querySelector(".bar span").style.width = Math.round(p * 100) + "%";
      if (text) row.querySelector(".name").textContent = text;
    },
    fail(msg) { row.classList.add("error"); row.querySelector(".name").textContent = msg; },
    done() { row.remove(); },
  };
}

$("videoInput").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  for (const file of files) await addVideoFile(file);
});

async function addVideoFile(file) {
  const mb = (file.size / 1048576).toFixed(1);
  const row = progressRow(`Preparing ${file.name} (${mb} MB)…`);
  try {
    const info = await videoInfo(file);
    const src = await uploadFile(file, (p) => row.set(p * 0.95, `Uploading ${file.name} — ${Math.round(p * 100)}%`));
    let thumb = "";
    if (info.thumb) {
      const t = new File([info.thumb], (file.name || "video").replace(/\.[^.]+$/, "") + "-cover.jpg", { type: "image/jpeg" });
      thumb = await uploadFile(t);
    }
    const title = (file.name || "New video").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
    content.works.unshift({ id: crypto.randomUUID(), title, client: "", category: "", type: "file", src, thumb, orientation: info.orientation, duration: info.duration || 0 });
    renderWorks();
    setDirty(true, "Video uploaded — add a title, then Save");
    row.done();
  } catch (err) {
    row.fail(`${file.name}: ${err.message}`);
  }
}

$("linkBtn").addEventListener("click", () => {
  const url = $("linkInput").value.trim();
  if (!url) return;
  const type = /vimeo\.com/.test(url) ? "vimeo" : /youtu/.test(url) ? "youtube" : "";
  if (!type) { alert("Please paste a YouTube or Vimeo link."); return; }
  content.works.unshift({
    id: crypto.randomUUID(), title: "New video", client: "", category: "", type, src: url, thumb: "",
    orientation: /shorts\//.test(url) ? "vertical" : "horizontal",
  });
  $("linkInput").value = "";
  renderWorks();
  setDirty(true);
});

/* ---------------- render: videos ---------------- */
function youtubeThumb(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : "";
}

function field(label, value, onInput, type = "input", options) {
  const l = document.createElement("label");
  l.textContent = label;
  let input;
  if (type === "select") {
    input = document.createElement("select");
    options.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; input.appendChild(o); });
    input.value = value || options[0][0];
    input.addEventListener("change", () => { onInput(input.value); setDirty(true); });
  } else {
    input = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type === "textarea") input.rows = 3;
    input.value = value || "";
    input.addEventListener("input", () => { onInput(input.value); setDirty(true); });
  }
  l.appendChild(input);
  return l;
}

function toolButtons(list, index, rerender, onRemove) {
  const tools = document.createElement("div");
  tools.className = "tools";
  const mk = (txt, title, fn, cls = "") => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "icon-btn " + cls; b.textContent = txt; b.title = title; b.setAttribute("aria-label", title);
    b.addEventListener("click", fn);
    tools.appendChild(b);
  };
  mk("↑", "Move up", () => { if (index > 0) { [list[index - 1], list[index]] = [list[index], list[index - 1]]; rerender(); setDirty(true); } });
  mk("↓", "Move down", () => { if (index < list.length - 1) { [list[index + 1], list[index]] = [list[index], list[index + 1]]; rerender(); setDirty(true); } });
  mk("✕", "Remove", () => {
    if (!confirm("Remove this from the site?")) return;
    const [removed] = list.splice(index, 1);
    if (onRemove) onRemove(removed);
    rerender(); setDirty(true);
  }, "danger");
  return tools;
}

function renderWorks() {
  const list = $("worksList");
  list.innerHTML = "";
  $("worksEmpty").hidden = content.works.length > 0;

  content.works.forEach((w, i) => {
    const row = document.createElement("div");
    row.className = "work";

    const thumb = document.createElement("div");
    thumb.className = "thumb " + (w.orientation === "horizontal" ? "horizontal" : "");
    const cover = w.thumb || (w.type === "youtube" ? youtubeThumb(w.src) : "");
    if (cover) {
      const img = document.createElement("img"); img.src = cover; img.alt = ""; thumb.appendChild(img);
    } else if (w.type === "file") {
      const v = document.createElement("video"); v.src = w.src + "#t=0.5"; v.muted = true; v.preload = "metadata"; thumb.appendChild(v);
    }
    const coverBtn = document.createElement("label");
    coverBtn.className = "cover-btn";
    coverBtn.textContent = "Cover";
    const coverInput = document.createElement("input");
    coverInput.type = "file"; coverInput.accept = "image/*"; coverInput.hidden = true;
    coverInput.addEventListener("change", async () => {
      const f = coverInput.files[0];
      if (!f) return;
      const pr = progressRow("Uploading cover…");
      try {
        const url = await uploadFile(f, (p) => pr.set(p));
        forget(w.thumb);
        w.thumb = url;
        renderWorks(); setDirty(true); pr.done();
      } catch (err) { pr.fail(err.message); }
    });
    coverBtn.appendChild(coverInput);
    thumb.appendChild(coverBtn);

    const fields = document.createElement("div");
    fields.className = "fields";
    fields.append(
      field("Title", w.title, (v) => (w.title = v)),
      field("Client", w.client, (v) => (w.client = v)),
      field("Category (filter)", w.category, (v) => (w.category = v)),
      field("Shape", w.orientation, (v) => { w.orientation = v; thumb.classList.toggle("horizontal", v === "horizontal"); }, "select",
        [["vertical", "Vertical (reel)"], ["horizontal", "Horizontal"]]),
    );
    const src = document.createElement("p");
    src.className = "src";
    src.textContent = w.type === "file" ? "Uploaded video" : w.src;
    fields.appendChild(src);

    row.append(thumb, fields, toolButtons(content.works, i, renderWorks, (removed) => { forget(removed.src); forget(removed.thumb); }));
    list.appendChild(row);
  });
}

/* ---------------- render: lists (services / process) ---------------- */
function renderList(name) {
  const box = $(name + "List");
  box.innerHTML = "";
  const list = content[name];
  list.forEach((item, i) => {
    const row = document.createElement("div");
    row.className = "item";
    const f = document.createElement("div");
    f.append(field("Title", item.title, (v) => (item.title = v)), field("Text", item.text, (v) => (item.text = v), "textarea"));
    row.append(f, toolButtons(list, i, () => renderList(name)));
    box.appendChild(row);
  });
}
document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
  const name = b.dataset.add;
  content[name].push({ title: "", text: "" });
  renderList(name); setDirty(true);
}));

/* ---------------- render: simple fields ---------------- */
function getPath(obj, path) { return path.split(".").reduce((o, k) => (o ? o[k] : undefined), obj); }
function setPath(obj, path, value) {
  const keys = path.split(".");
  let o = obj;
  keys.slice(0, -1).forEach((k) => { o[k] = o[k] || {}; o = o[k]; });
  o[keys[keys.length - 1]] = value;
}

document.querySelectorAll("[data-bind]").forEach((input) => {
  input.addEventListener("input", () => { setPath(content, input.dataset.bind, input.value); setDirty(true); });
});
$("toolsInput").addEventListener("input", (e) => {
  content.tools = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
  setDirty(true);
});
$("portraitInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const pr = progressRow("Uploading portrait…");
  try {
    const url = await uploadFile(f, (p) => pr.set(p));
    forget(content.hero.portrait);
    content.hero.portrait = url;
    $("portraitPreview").src = url;
    setDirty(true); pr.done();
  } catch (err) { pr.fail(err.message); }
});

function renderAll() {
  document.querySelectorAll("[data-bind]").forEach((input) => { input.value = getPath(content, input.dataset.bind) || ""; });
  $("portraitPreview").src = content.hero.portrait || "/assets/hero-portrait.webp";
  $("toolsInput").value = (content.tools || []).join(", ");
  renderWorks();
  renderList("services");
  renderShowreel();
  $("aboutPhoto").src = content.about.photo || "/assets/shohruh.jpg";
}

/* ---------------- showreel + photo ---------------- */
function renderShowreel() {
  $("showreelName").textContent = content.showreel ? "Uploaded ✓" : "None";
  $("showreelRemove").hidden = !content.showreel;
}
$("showreelInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const pr = progressRow("Uploading showreel…");
  try {
    const url = await uploadFile(f, (p) => pr.set(p, `Uploading showreel — ${Math.round(p * 100)}%`));
    forget(content.showreel);
    content.showreel = url;
    renderShowreel(); setDirty(true); pr.done();
  } catch (err) { pr.fail(err.message); }
});
$("showreelRemove").addEventListener("click", () => {
  forget(content.showreel);
  content.showreel = "";
  renderShowreel(); setDirty(true);
});
$("photoInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const pr = progressRow("Uploading photo…");
  try {
    const url = await uploadFile(f, (p) => pr.set(p));
    forget(content.about.photo);
    content.about.photo = url;
    $("aboutPhoto").src = url;
    setDirty(true); pr.done();
  } catch (err) { pr.fail(err.message); }
});

/* ---------------- start ---------------- */
(async () => {
  try {
    const me = await (await fetch("/api/me", { cache: "no-store" })).json();
    if (me.loggedIn) await openEditor();
    else showLogin(me.passwordSet ? "" : "The admin password hasn't been set up yet.");
  } catch (_) {
    showLogin("Can't reach the server.");
  }
})();
