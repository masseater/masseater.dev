import type { HtmlTagDescriptor, Plugin } from "vite-plus";

const STYLESHEET = "@r_masseater/masseater-utils/ui/view-transition.css";

export const viewTransitionTags: readonly HtmlTagDescriptor[] = [
  {
    tag: "script",
    attrs: { type: "module" },
    children: `import "${STYLESHEET}";`,
    injectTo: "head",
  },
];

export const viewTransitions = (): Plugin => ({
  name: "view-transitions",
  transformIndexHtml: { order: "pre", handler: () => [...viewTransitionTags] },
});
