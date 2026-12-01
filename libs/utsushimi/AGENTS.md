# @masseater.dev/utsushimi

This workspace is a port of the Keshin2D engine (rotejin/Keshin2D at commit 028bd9a) to TypeScript and Effect. apps/labs serves it at `/utsushimi/`.

- `startViewer({ search })` reads the URL parameters and runs the viewer on `#view`. The comparison harness also passes `draw` to seed its random numbers.
- `src/features/compare-upstream` draws every pose in `poses.test.support.ts` with upstream and with the port in the test browser and compares the pixels. `vp run test` runs it.
- The allowed difference per pose is the noise between two upstream runs, recorded in `noise.json` by `noise.test.ts`. Record it again only when upstream or the poses change.
- The harness seeds `Math.random` for upstream and gives the port a `Random` service with the same sequence, because Effect itself draws from `Math.random`. Draw every random number in the port through `Random`, in the same order as upstream.
- Keep upstream's arithmetic order. A change that only reorders a sum can move pixels and fail the comparison.
- The upstream files are fetched at the pinned commit into `node_modules/.cache/upstream`. Do not commit them, the Face Landmarker model or the MediaPipe wasm files. The labs build emits them.
- `src/widgets/control-panel` builds upstream's control panel next to `#view`, and `src/panel.css` is upstream's panel style. Pages that run the viewer import `@masseater.dev/utsushimi/panel.css`.
- `panel.test.ts` opens upstream and the port side by side, runs the same clicks, and compares every panel element (text, attributes, values, layout), the saved settings in `localStorage` and the OBS URL. Keep the panel's markup, text and storage keys identical to upstream. The one intended difference is that the OBS message leaves out upstream's sentence about keeping the local server window open, because the port runs on the web.
- The owner chose porting the mechanism to TypeScript and Effect over running upstream (2026-11-28), and Python is banned. Keep upstream's `model.json` format so the bundled MIT models can verify parity, and keep upstream's license notices. The model builder has no parity oracle, so port its procedure as a skill plus TypeScript CLI tools that run in a session, not line by line. Run image generation only after showing the cost and getting the owner's OK.
