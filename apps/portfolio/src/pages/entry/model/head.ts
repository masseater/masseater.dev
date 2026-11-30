import { categoryMeta, entryOgImagePath, entryPath } from "#/entities/entry/index.ts";
import type { Entry } from "#/entities/entry/index.ts";
import { sectionPath, site } from "#/shared/config/index.ts";
import { absoluteUrl, author, metaProperty, pageTitle, seo } from "#/shared/lib/index.ts";
import type { JsonLd, PageHead } from "#/shared/lib/index.ts";

const breadcrumb = (entry: Entry): JsonLd => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: site.name, item: absoluteUrl("/") },
    {
      "@type": "ListItem",
      position: 2,
      name: categoryMeta[entry.category].title,
      item: absoluteUrl(sectionPath(entry.category)),
    },
    { "@type": "ListItem", position: 3, name: entry.title },
  ],
});

const article = (entry: Entry): JsonLd => ({
  "@type": categoryMeta[entry.category].schemaType,
  headline: entry.title,
  description: entry.description,
  url: absoluteUrl(entryPath(entry)),
  mainEntityOfPage: absoluteUrl(entryPath(entry)),
  image: absoluteUrl(entryOgImagePath(entry)),
  datePublished: entry.date,
  dateModified: entry.updated,
  inLanguage: site.locale,
  keywords: entry.tags,
  author,
  publisher: author,
});

/** @stability experimental */
export const entryHead = (entry: Entry): PageHead =>
  seo({
    title: pageTitle(entry.title),
    description: entry.description,
    path: entryPath(entry),
    type: "article",
    image: { path: entryOgImagePath(entry), alt: entry.title },
    extra: [
      metaProperty("article:published_time", entry.date),
      metaProperty("article:modified_time", entry.updated),
      metaProperty("article:section", categoryMeta[entry.category].title),
    ],
    structuredData: [article(entry), breadcrumb(entry)],
  });
