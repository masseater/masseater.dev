import type { HtmlTagDescriptor, Plugin } from "vite-plus";

const STYLESHEET = "@masseater.dev/ui/view-transition.css";

export const viewTransitionTags: readonly HtmlTagDescriptor[] = [
  {
    tag: "script",
    attrs: { type: "module" },
    children: `import "${STYLESHEET}";`,
    injectTo: "head",
  },
];

export const viewTransitionStylesheet = STYLESHEET;

export const viewTransitions = (): Plugin => ({
  name: "view-transitions",
  transformIndexHtml: { order: "pre", handler: () => [...viewTransitionTags] },
});
