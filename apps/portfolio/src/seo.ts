import { Array as Arr, pipe } from "effect";
import { Head } from "effect/ui";
import { HtmlHead } from "effect/ui/html";

import { site } from "#/config/index.ts";

/**
 * @hime5 portfolio.seo.json-ld
 * @stability experimental
 */
export type JsonLd = Readonly<Record<string, unknown>>;

/**
 * @hime5 portfolio.seo.page-head
 * @stability experimental
 */
export type PageHead = readonly HtmlHead.Entry[];

/**
 * @hime5 portfolio.seo.image
 * @stability experimental
 */
export type Image = Readonly<{ path: string; alt: string }>;

/** @stability experimental */
export const absoluteUrl = (path: string): string => new URL(path, site.url).href;

/**
 * @hime5 portfolio.seo.default-image
 * @stability experimental
 */
export const defaultImage: Image = { path: site.ogImage.path, alt: site.name };

/** @stability experimental */
export const metaProperty = (name: string, content: string): HtmlHead.Entry =>
  HtmlHead.meta({ property: name, content });

const named = (name: string, content: string): HtmlHead.Entry => HtmlHead.meta({ name, content });

const imageHead = (image: Image): PageHead => [
  metaProperty("og:image", absoluteUrl(image.path)),
  metaProperty("og:image:type", site.ogImage.type),
  metaProperty("og:image:width", String(site.ogImage.width)),
  metaProperty("og:image:height", String(site.ogImage.height)),
  metaProperty("og:image:alt", image.alt),
  named("twitter:image:alt", image.alt),
];

/** @stability experimental */
export const seo = ({
  title,
  description,
  path,
  type,
  image,
  extra,
  structuredData,
}: Readonly<{
  title: string;
  description: string;
  path: string;
  type: "website" | "article";
  image: Image;
  extra: PageHead;
  structuredData: readonly JsonLd[];
}>): PageHead => {
  const url = absoluteUrl(path);
  const graphs = pipe(
    structuredData,
    Arr.map((data) => HtmlHead.jsonLd({ "@context": "https://schema.org", ...data })),
  );
  return [
    Head.title(title),
    named("description", description),
    metaProperty("og:title", title),
    metaProperty("og:description", description),
    metaProperty("og:type", type),
    metaProperty("og:url", url),
    ...imageHead(image),
    HtmlHead.link({ rel: "canonical", href: url }),
    ...extra,
    ...graphs,
  ];
};

/** @stability experimental */
export const pageTitle = (title: string): string => `${title} | ${site.name}`;

/**
 * @hime5 portfolio.seo.not-found-head
 * @stability experimental
 */
export const notFoundHead: PageHead = [Head.title(pageTitle("Not Found"))];

/**
 * @hime5 portfolio.seo.author
 * @stability experimental
 */
export const author: JsonLd = { "@type": "Person", name: site.name, url: site.url };
