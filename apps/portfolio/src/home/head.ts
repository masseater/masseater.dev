import { Array as Arr, pipe } from "effect";

import { site } from "#/config/index.ts";
import { author, defaultImage, seo } from "#/seo.ts";
import type { PageHead } from "#/seo.ts";

/**
 * @hime5 portfolio.head.home-head
 * @stability experimental
 */
export const homeHead: PageHead = seo({
  title: site.name,
  description: site.description,
  path: "/",
  type: "website",
  image: defaultImage,
  extra: [],
  structuredData: [
    {
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      description: site.description,
      inLanguage: site.locale,
      author: {
        ...author,
        sameAs: pipe(
          site.links,
          Arr.map(({ href }) => href),
        ),
      },
    },
  ],
});
