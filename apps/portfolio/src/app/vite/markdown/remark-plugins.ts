import remarkDirective from "remark-directive";
import type { PluggableList } from "unified";

import { remarkDialogue } from "./remark-dialogue.ts";
import { remarkFigure } from "./remark-figure.ts";
import { remarkImageSizes } from "./remark-image-sizes.ts";
import { remarkYouTube } from "./remark-youtube.ts";

export const remarkSitePlugins: PluggableList = [
  remarkDirective,
  remarkYouTube,
  remarkFigure,
  remarkDialogue,
  remarkImageSizes,
];
