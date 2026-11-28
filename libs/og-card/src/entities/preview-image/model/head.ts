import { Array as Arr, pipe } from "effect";

import { OG_IMAGE } from "#/shared/config/index.ts";

export type Meta = Readonly<Record<string, string>>;

export type PreviewImage = Readonly<{ origin: string; alt: string }>;

export const ogImageMeta = ({ origin, alt }: PreviewImage): Meta[] => [
  { property: "og:image", content: new URL(OG_IMAGE.path, origin).href },
  { property: "og:image:type", content: OG_IMAGE.type },
  { property: "og:image:width", content: `${OG_IMAGE.width}` },
  { property: "og:image:height", content: `${OG_IMAGE.height}` },
  { property: "og:image:alt", content: alt },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image:alt", content: alt },
];

export type MetaTag = Readonly<{ tag: "meta"; attrs: Meta; injectTo: "head" }>;

export const ogImageTags = (image: PreviewImage): MetaTag[] =>
  pipe(
    ogImageMeta(image),
    Arr.map((attrs) => ({ tag: "meta" as const, attrs, injectTo: "head" as const })),
  );
