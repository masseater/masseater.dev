# nikogori

This workspace is `masseater.dev/nikogori`, a static site of pictures the owner's AI drew with code alone. A Workers route sends `masseater.dev/nikogori*` here and everything else on `masseater.dev` to the portfolio. `nikogori.masseater.dev` redirects here from the zone stack.

Each picture is one page, `pages/nikogori/<slug>/index.html`, with its preview image at `public/nikogori/<slug>/thumb.webp`. The `nikogori/` directories put the build output under the route's path, and `assetsDir` is `nikogori/assets` for the same reason. A page is a canvas drawn by its own module script, and it needs no other file. `pages/nikogori/index.html` lists the pictures, so add a new picture to that list and to `PAGES` in `src/shared/config/site.ts`.

`security-headers/vite` writes `_headers` at build time with one Content-Security-Policy per page, so every page needs its own inline style hashed. Vite moves each module script into `assets/`, so scripts stay `'self'`.

The site has no Worker script, so every request is a static asset request, which Cloudflare does not bill.

Browsers and tools also dispatch plain `Event`s named `keydown` or `pointermove`, as autofill and gremlins.js do, so an input handler first checks `instanceof KeyboardEvent` or `instanceof PointerEvent` and returns otherwise. `src/shared/config/site.test.ts` opens every page in `PAGES` in Chromium, fires such plain events at it and fails on any uncaught error.

The list shows only images, with no title, description or model name. Add every picture that an AI drew from a prompt, still or moving, without being asked. Turn an inline `<script>` into `type="module"` so that the build bundles it, because the CSP is `script-src 'self'`. Make the preview of a moving picture by reading the canvas with `toDataURL` in headless Chromium, and read a WebGL canvas inside `requestAnimationFrame`.
