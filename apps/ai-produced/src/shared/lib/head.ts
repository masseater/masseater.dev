import { pageHeadsOf } from "@masseater.dev/start-shell/page-head";

import { site } from "#/shared/config/index.ts";

export const { pageHead, notFoundHead } = pageHeadsOf({
  name: site.name,
  url: site.url,
  titleSeparator: " | ",
});
