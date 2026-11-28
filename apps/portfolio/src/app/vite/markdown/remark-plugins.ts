import remarkDirective from "remark-directive";
import type { PluggableList } from "unified";

import { remarkDialogue } from "./remark-dialogue.ts";
import { remarkFigure } from "./remark-figure.ts";
import { remarkWikiLink } from "./remark-wiki-link.ts";
import { remarkYouTube } from "./remark-youtube.ts";

export const remarkSitePlugins: PluggableList = [
  remarkWikiLink,
  remarkDirective,
  remarkYouTube,
  remarkFigure,
  remarkDialogue,
];
