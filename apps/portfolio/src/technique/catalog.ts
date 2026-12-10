/** @hime5 portfolio.technique.catalog.image-credit */
export type ImageCredit = Readonly<{ text: string; href: string }>;

/** @hime5 portfolio.technique.catalog.catalog-example */
export type CatalogExample =
  | Readonly<{
      kind: "image";
      src: string;
      alt: string;
      width: number;
      height: number;
      credit?: ImageCredit;
    }>
  | Readonly<{ kind: "youtube"; id: string; title: string }>
  | Readonly<{ kind: "link"; href: string; label: string }>;

/** @hime5 portfolio.technique.catalog.catalog-item */
export type CatalogItem = Readonly<{
  group: string;
  name: string;
  summary: readonly string[];
  examples: readonly CatalogExample[];
}>;
