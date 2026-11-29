import type { HtmlHead } from "@effect/ui/html";
import { metaOf, pageHead, siteHead } from "@masseater.dev/effect-ui";
import type { PageHeadInput } from "@masseater.dev/effect-ui";
import { ogImageMeta } from "@masseater.dev/og-card/head";
import { Array as Arr, Option } from "effect";

import { site } from "#/shared/config/index.ts";

const SITE = { name: site.name, url: site.url, titleSeparator: " | " } as const;

/** @stability experimental */
export const rootHead: readonly HtmlHead.Entry[] = siteHead({
  name: site.name,
  extra: Arr.flatMap(ogImageMeta({ siteUrl: site.url, alt: site.name }), metaOf),
});

/** @stability experimental */
export const sitePageHead = (input: Omit<PageHeadInput, "site">): readonly HtmlHead.Entry[] =>
  pageHead({ site: SITE, ...input });

/** @stability experimental */
export const notFoundHead: readonly HtmlHead.Entry[] = sitePageHead({
  title: Option.some("ページが見つからない"),
  description: site.description,
  path: "/404",
  type: "website",
  extra: [],
});
