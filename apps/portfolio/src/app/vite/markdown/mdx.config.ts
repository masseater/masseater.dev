import { markdownPlugin } from "@masseater.dev/entry-markdown/vite";

import { remarkSitePlugins } from "./remark-plugins.ts";

export default markdownPlugin(remarkSitePlugins);
