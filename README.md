# anyshokh.com

Portfolio site of Shohruhbek Kodirov — video editor, videographer and SMM.
Plain HTML, CSS and JavaScript. No build step.

## Add or change videos

Edit **`site-config.js`** only. Add one block per video to `works` (newest first):

```js
{
  title: "Grand opening reel",
  client: "Café name, Andijan",
  category: "Food",                 // used for the filter buttons
  type: "youtube",                  // "youtube" | "vimeo" | "file"
  src: "https://youtube.com/shorts/VIDEO_ID",
  orientation: "vertical",          // "vertical" (9:16) or "horizontal" (16:9)
  thumb: ""                         // optional cover image, e.g. "thumbs/cafe.jpg"
},
```

- **YouTube** (best): upload as unlisted or public, paste the link. Covers are made automatically.
- **Files**: put mp4s in `videos/` and covers in `thumbs/`. Keep each file small (under ~20 MB, 1080p, H.264), because GitHub limits file sizes.
- Add Instagram, TikTok or Telegram links at the top of `site-config.js`; empty ones stay hidden.
- Optional: a short muted mp4 as `showreel` plays behind the top of the page.

## Put it online (GitHub Pages)

1. GitHub → this repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `(root)` → Save.
2. At your domain registrar, add these DNS records for `anyshokh.com`:
   - `A` records for `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` for `www`: `beckzodiy.github.io`
3. Back in **Settings → Pages**, the custom domain should show `anyshokh.com` (from the `CNAME` file). Tick **Enforce HTTPS** once it's available.

DNS can take a few hours to work.
