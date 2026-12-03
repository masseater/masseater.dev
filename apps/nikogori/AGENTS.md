# nikogori

This workspace is `masseater.dev/nikogori`, a static site of pictures the owner's AI drew with code alone.

To add a picture, add it to the list in `pages/nikogori/index.html` and to `PAGES` in `src/shared/config/site.ts`.

Browsers and tools also dispatch plain `Event`s named `keydown` or `pointermove`, as autofill and gremlins.js do, so an input handler first checks `instanceof KeyboardEvent` or `instanceof PointerEvent` and returns otherwise.

The list shows only images, with no title, description or model name. Add every picture that an AI drew from a prompt, still or moving, without being asked. Turn an inline `<script>` into `type="module"` so that the build bundles it, because the CSP is `script-src 'self'`. Make the preview of a moving picture by reading the canvas with `toDataURL` in headless Chromium, and read a WebGL canvas inside `requestAnimationFrame`.
