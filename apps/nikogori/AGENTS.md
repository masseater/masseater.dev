# nikogori

This workspace is `nikogori.masseater.dev`, a static site of pictures the owner's AI drew with code alone. It was split out of the portfolio, and `masseater.dev/nikogori/*` redirects here.

Each picture is one page, `pages/<slug>/index.html`, with its preview image at `public/<slug>/thumb.webp`. A page is a canvas drawn by its own module script, and it needs no other file. `pages/index.html` lists the pictures, so add a new picture to that list and to `PAGES` in `src/shared/config/site.ts`.

`security-headers/vite` writes `_headers` at build time with one Content-Security-Policy per page, so every page needs its own inline style hashed. Vite moves each module script into `assets/`, so scripts stay `'self'`.

The site is an assets-only Worker with no script, so every request is a static asset request, which Cloudflare does not bill.
