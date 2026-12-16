# anyshokh.com

Portfolio site of Shohruhbek Kodirov: video editor, videographer and SMM.
Runs on a Cloudflare Worker; videos and site content are stored in Cloudflare R2.

## Editing the site

Go to **https://anyshokh.com/admin** and log in with the admin password.

- **Videos:** "Upload video" (works from a phone too; big files upload in parts). The cover is taken from the video automatically; tap "Cover" to change it. Add a title, client, category and shape, then **Save**.
- YouTube and Vimeo links work too.
- Texts, services, steps, About photo, contact links and an optional background showreel are all editable.
- Nothing is public until you press **Save**.

## How it's built

```
public/            the site (index.html, app.js, camera3d.js = 3D camera, styles.css)
public/admin/      the admin panel
public/vendor/     three.js (MIT)
src/worker.js      API: content, login, chunked uploads to R2, video streaming
src/default-content.js   starting texts (used until the first Save)
wrangler.jsonc     Worker config: R2 bucket "anyshokh-media", domains anyshokh.com + www
```

### Setup on Cloudflare (once)

1. R2 → create bucket **anyshokh-media**.
2. Workers & Pages → Create → **Import a repository** → this repo (deploys on every push to `main`).
3. Worker → Settings → Variables and secrets → add secret **ADMIN_PASSWORD**.
4. Remove the old GitHub Pages `A`/`CNAME` DNS records so the Worker can take over the domain.

### Local development

```
npm install
echo 'ADMIN_PASSWORD=test' > .dev.vars
npx wrangler dev
```
