import remarkDirective from "remark-directive";
import type { PluggableList } from "unified";

import { remarkDialogue } from "./remark-dialogue.ts";
import { remarkFigure } from "./remark-figure.ts";
import { remarkImageSizes } from "./remark-image-sizes.ts";
import { remarkLeadImage } from "./remark-lead-image.ts";
import { remarkYouTube } from "./remark-youtube.ts";

/** @hime5 portfolio.remark-plugins.remark-site-plugins */
export const remarkSitePlugins: PluggableList = [
  remarkDirective,
  remarkYouTube,
  remarkFigure,
  remarkDialogue,
  remarkImageSizes,
  remarkLeadImage,
];
