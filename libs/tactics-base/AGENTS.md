# @masseater.dev/tactics-base

This workspace draws the base: a 3D pixel-art hex map with one robot per project and one facility per site section. The home page of `apps/portfolio` (masseater.dev) mounts it as its navigation hub.

The page owns the data. It passes the lead, the projects, the sections, the clock and the callbacks to `mountBase`, and this workspace only draws them and reports what the visitor chose.

- The scene is progressive enhancement. The page must keep real links to every destination in its own markup, because this workspace renders only to a canvas.
- Models are data. Robot, facility and scenery shapes live in the JSON files next to the code that draws them, and shaders live in `src/entities/screen/shaders`.
- The test clock is injected. `clock.now` drives every animation, so a visual test freezes the scene by passing a constant.
- `src/app/__screenshots__` holds the baseline images of the visual tests. Update them with `vp test run --update` only when the look is meant to change.
