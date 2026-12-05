# @masseater.dev/ui-gallery

This workspace renders each shared UI component of the `ui/*` subpaths of `@r_masseater/masseater-utils` in every variant and keeps one screenshot per component under `src/app/__screenshots__`. The `build-ui` skill in [masseater/skills](github:masseater/skills) links its situations table to these screenshots, so a model or the owner sees the real look without running anything.

- `verify` fails when a component's look changes and its screenshot does not. Update the screenshot in the same pull request with `vp test run --update` in this directory.
- When a component is added to or removed from those subpaths, add or remove its shot component and its entry in `src/app/gallery.test.support.ts` and the row of the situations table in the `build-ui` skill.
