/*
  anyshokh.com — Cloudflare Worker
  - Serves the static site from /public (assets binding)
  - /api/content        GET  public site content (JSON)
  - /api/content        PUT  save content (admin)
  - /api/login|logout|me     password login with a signed cookie
  - /api/upload/*            chunked uploads to R2 (admin)
  - /api/media          GET list, DELETE remove (admin)
  - /media/<key>             files from R2, with Range support for video
  Needs: R2 binding MEDIA, secret ADMIN_PASSWORD.
*/
import { DEFAULT_CONTENT } from "./default-content.js";

const CONTENT_KEY = "content.json";
const SESSION_DAYS = 30;
const MAX_CONTENT_BYTES = 1_000_000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      if (path.startsWith("/media/")) {
        return await serveMedia(request, env, decodeURIComponent(path.slice(7)));
      }

      if (path === "/api/content" && method === "GET") {
        return json(await readContent(env), 200, { "cache-control": "no-store" });
      }
      if (path === "/api/login" && method === "POST") return await login(request, env);
      if (path === "/api/logout" && method === "POST") return logout();
      if (path === "/api/me" && method === "GET") {
        return json({ loggedIn: await isAuthed(request, env), passwordSet: !!env.ADMIN_PASSWORD });
      }

      if (path.startsWith("/api/")) {
        if (!(await isAuthed(request, env))) return json({ error: "Please log in again." }, 401);
        if (method !== "GET" && request.headers.get("x-admin") !== "1") {
          return json({ error: "Bad request." }, 400);
        }
        if (!env.MEDIA) return json({ error: "Storage (R2) is not connected." }, 500);

        if (path === "/api/content" && method === "PUT") return await saveContent(request, env);
        if (path === "/api/upload/create" && method === "POST") return await uploadCreate(request, env);
        if (path === "/api/upload/part" && method === "PUT") return await uploadPart(request, env, url);
        if (path === "/api/upload/complete" && method === "POST") return await uploadComplete(request, env);
        if (path === "/api/upload/abort" && method === "POST") return await uploadAbort(request, env);
        if (path === "/api/media" && method === "GET") return await listMedia(env);
        if (path === "/api/media" && method === "DELETE") return await deleteMedia(env, url);
        return json({ error: "Not found." }, 404);
      }

      return env.ASSETS.fetch(request);
    } catch (err) {
      return json({ error: "Server error: " + (err && err.message ? err.message : String(err)) }, 500);
    }
  },
};

/* ---------------- helpers ---------------- */
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

async function readContent(env) {
  if (env.MEDIA) {
    const obj = await env.MEDIA.get(CONTENT_KEY);
    if (obj) {
      try {
        const saved = await obj.json();
        const merged = { ...DEFAULT_CONTENT, ...saved };
        for (const k of ["hero", "about", "contact"]) merged[k] = { ...DEFAULT_CONTENT[k], ...(saved[k] || {}) };
        return merged;
      } catch (_) { /* fall back to defaults */ }
    }
  }
  return DEFAULT_CONTENT;
}

async function saveContent(request, env) {
  const text = await request.text();
  if (text.length > MAX_CONTENT_BYTES) return json({ error: "Content is too large." }, 413);
  let data;
  try { data = JSON.parse(text); } catch (_) { return json({ error: "Invalid JSON." }, 400); }
  if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "Invalid content." }, 400);
  if (data.works && !Array.isArray(data.works)) return json({ error: "Works must be a list." }, 400);
  await env.MEDIA.put(CONTENT_KEY, JSON.stringify(data), {
    httpMetadata: { contentType: "application/json" },
  });
  return json({ ok: true });
}

/* ---------------- auth ---------------- */
const enc = new TextEncoder();

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return "";
}

async function isAuthed(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const token = getCookie(request, "session");
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac("session:" + env.ADMIN_PASSWORD, exp));
}

async function login(request, env) {
  if (!env.ADMIN_PASSWORD) return json({ error: "The admin password has not been set yet." }, 500);
  let body = {};
  try { body = await request.json(); } catch (_) { /* empty */ }
  const given = String(body.password || "");
  // Compare HMACs so timing doesn't reveal the password length.
  const ok = safeEqual(await hmac("pw", given), await hmac("pw", env.ADMIN_PASSWORD));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800));
    return json({ error: "Wrong password." }, 401);
  }
  const exp = String(Date.now() + SESSION_DAYS * 86400_000);
  const token = exp + "." + (await hmac("session:" + env.ADMIN_PASSWORD, exp));
  return json({ ok: true }, 200, {
    "set-cookie": `session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}`,
  });
}

function logout() {
  return json({ ok: true }, 200, {
    "set-cookie": "session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0",
  });
}

/* ---------------- uploads (R2 multipart) ---------------- */
function slugify(name) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "file";
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) : "";
  return ext ? `${base}.${ext}` : base;
}

function validKey(key) {
  return typeof key === "string" && key.startsWith("uploads/") && !key.includes("..") && key.length < 300;
}

async function uploadCreate(request, env) {
  const { name = "file", type = "application/octet-stream" } = await request.json();
  const key = `uploads/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}-${slugify(String(name))}`;
  const upload = await env.MEDIA.createMultipartUpload(key, { httpMetadata: { contentType: String(type) } });
  return json({ key, uploadId: upload.uploadId });
}

async function uploadPart(request, env, url) {
  const key = url.searchParams.get("key");
  const uploadId = url.searchParams.get("uploadId");
  const partNumber = Number(url.searchParams.get("part"));
  if (!validKey(key) || !uploadId || !(partNumber >= 1 && partNumber <= 10000)) return json({ error: "Bad upload part." }, 400);
  if (!request.body) return json({ error: "Empty part." }, 400);
  const upload = env.MEDIA.resumeMultipartUpload(key, uploadId);
  const part = await upload.uploadPart(partNumber, request.body);
  return json({ partNumber: part.partNumber, etag: part.etag });
}

async function uploadComplete(request, env) {
  const { key, uploadId, parts } = await request.json();
  if (!validKey(key) || !uploadId || !Array.isArray(parts) || !parts.length) return json({ error: "Bad upload." }, 400);
  const upload = env.MEDIA.resumeMultipartUpload(key, uploadId);
  await upload.complete(parts.map((p) => ({ partNumber: Number(p.partNumber), etag: String(p.etag) })));
  return json({ ok: true, key, url: "/media/" + key });
}

async function uploadAbort(request, env) {
  const { key, uploadId } = await request.json();
  if (validKey(key) && uploadId) {
    try { await env.MEDIA.resumeMultipartUpload(key, uploadId).abort(); } catch (_) { /* already gone */ }
  }
  return json({ ok: true });
}

async function listMedia(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.MEDIA.list({ prefix: "uploads/", cursor });
    for (const o of page.objects) out.push({ key: o.key, url: "/media/" + o.key, size: o.size, uploaded: o.uploaded });
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return json({ files: out });
}

async function deleteMedia(env, url) {
  const key = url.searchParams.get("key");
  if (!validKey(key)) return json({ error: "Bad file." }, 400);
  await env.MEDIA.delete(key);
  return json({ ok: true });
}

/* ---------------- serving media ---------------- */
async function serveMedia(request, env, key) {
  if (!env.MEDIA || !validKey(key)) return new Response("Not found", { status: 404 });
  const hasRange = request.headers.has("range");
  const obj = await env.MEDIA.get(key, {
    onlyIf: request.headers,
    ...(hasRange ? { range: request.headers } : {}),
  });
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("accept-ranges", "bytes");
  headers.set("cache-control", "public, max-age=31536000, immutable");

  if (!("body" in obj) || !obj.body) return new Response(null, { status: 304, headers });

  if (hasRange && obj.range) {
    const r = obj.range;
    const offset = r.offset !== undefined ? r.offset : obj.size - r.suffix;
    const length = r.length !== undefined ? r.length : obj.size - offset;
    headers.set("content-range", `bytes ${offset}-${offset + length - 1}/${obj.size}`);
    headers.set("content-length", String(length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("content-length", String(obj.size));
  return new Response(obj.body, { headers });
}
