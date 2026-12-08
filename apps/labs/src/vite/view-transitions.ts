import type { HtmlTagDescriptor, Plugin } from "vite-plus";

/** @hime5 labs.view-transitions.stylesheet */
const STYLESHEET = "@r_masseater/react-ui/view-transition.css";

/** @hime5 labs.view-transitions.view-transition-tags */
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
