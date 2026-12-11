import { loadFonts, renderPng, sansFontFiles } from "@masseater.dev/og-card/render";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import { Base64 } from "effect/encoding";
import type { ReactNode } from "react";
import type { Plugin } from "vite-plus";
import { parse } from "yaml";

import { site } from "#/config/index.ts";
import { categories, categoryDirectory, entryOgImagePath } from "#/entry/index.server.ts";

import { cardBackdropElement, cardElement, siteElement } from "./og-card.ts";
import type { Card, CardArt } from "./og-card.ts";

/** @hime5 portfolio.og-image.client-environment */
const CLIENT_ENVIRONMENT = "client";

/** @hime5 portfolio.og-image.frontmatter-delimiter */
const FRONTMATTER_DELIMITER = "---";

/** @hime5 portfolio.og-image.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

/** @hime5 portfolio.og-image.leading-slash */
const LEADING_SLASH = "/";

/** @hime5 portfolio.og-image.start */
const START = 0;

/** @hime5 portfolio.og.og-image.og-frontmatter */
const OgFrontmatter = Schema.Struct({ title: Schema.String, published: Schema.Boolean });

const decodeFrontmatter = Schema.decodeUnknownOption(OgFrontmatter);

/** @hime5 portfolio.og.og-image.source */
type Source = Readonly<{
  root: string;
  readdir: (path: string) => Promise<string[]>;
  readFile: (path: string) => Promise<Uint8Array>;
}>;

/** @hime5 portfolio.vite.og.og-image.file */
type File = Readonly<{ category: Card["category"]; name: string }>;

const readBytes = (source: Source, path: string): Effect.Effect<Uint8Array> =>
  Effect.promise(() => source.readFile(`${source.root}/${path}`));

const frontmatterOf = (markdown: string): Option.Option<typeof OgFrontmatter.Type> =>
  pipe(
    Str.replaceAll("\r\n", "\n")(markdown),
    Str.split("\n"),
    Option.liftPredicate((lines) => Option.contains(Arr.head(lines), FRONTMATTER_DELIMITER)),
    Option.flatMap(Arr.tail),
    Option.flatMap((rest) =>
      pipe(
        Arr.findFirstIndex(rest, (line) => line === FRONTMATTER_DELIMITER),
        Option.map((end) => pipe(Arr.take(rest, end), Arr.join("\n"))),
      ),
    ),
    Option.flatMap((yaml) => decodeFrontmatter(parse(yaml))),
  );

const cardOf = (source: Source, { category, name }: File): Effect.Effect<Option.Option<Card>> =>
  readBytes(source, `content/${categoryDirectory[category]}/${name}`).pipe(
    Effect.map((bytes) =>
      pipe(
        frontmatterOf(new TextDecoder().decode(bytes)),
        Option.filter(({ published }) => published),
        Option.map(({ title }) => ({
          category,
          slug: Str.slice(START, name.length - MARKDOWN_EXTENSION.length)(name),
          title,
        })),
      ),
    ),
  );

const filesOf = (source: Source, category: Card["category"]): Effect.Effect<readonly File[]> =>
  Effect.promise(() =>
    source.readdir(`${source.root}/content/${categoryDirectory[category]}`),
  ).pipe(
    Effect.map((names) =>
      pipe(
        names,
        Arr.filter(Str.endsWith(MARKDOWN_EXTENSION)),
        Arr.map((name) => ({ category, name })),
      ),
    ),
  );

const cardsOf = (source: Source): Effect.Effect<readonly Card[]> =>
  pipe(
    categories,
    (items) => Effect.forEach(items, (category) => filesOf(source, category), { concurrency: 1 }),
    Effect.map(Arr.flatten),
    Effect.flatMap((items) =>
      Effect.forEach(items, (file) => cardOf(source, file), { concurrency: 1 }),
    ),
    Effect.map(Arr.getSomes),
  );

const dataUrlOf = (png: Uint8Array): string => `data:image/png;base64,${Base64.encode(png)}`;

const avatarOf = (source: Source): Effect.Effect<string> =>
  readBytes(source, "public/avatars/masseater.png").pipe(Effect.map(dataUrlOf));

/** @hime5 portfolio.og.og-image.png */
type Png = Readonly<{ fileName: string; png: Uint8Array }>;

const toFileName = (path: string): string => {
  if (Str.startsWith(LEADING_SLASH)(path)) {
    return Str.slice(LEADING_SLASH.length)(path);
  }
  return path;
};

const itemsOf =
  (cards: readonly Card[]) =>
  (art: CardArt): readonly Readonly<{ element: ReactNode; fileName: string }>[] =>
    pipe(
      cards,
      Arr.map((card) => ({
        element: cardElement(art)(card),
        fileName: toFileName(entryOgImagePath(card)),
      })),
      Arr.prepend({ element: siteElement(art.avatar), fileName: toFileName(site.ogImage.path) }),
    );

const renderCards = (source: Source): Effect.Effect<readonly Png[]> =>
  Effect.all(
    {
      cards: cardsOf(source),
      avatar: avatarOf(source),
      fonts: loadFonts({ files: sansFontFiles, readFile: source.readFile }),
    },
    { concurrency: 1 },
  ).pipe(
    Effect.flatMap(({ cards, avatar, fonts }) => {
      const pngOf = (element: ReactNode): Effect.Effect<Uint8Array> =>
        renderPng({ fonts, element });
      return pngOf(cardBackdropElement).pipe(
        Effect.map((png) => itemsOf(cards)({ avatar, backdrop: dataUrlOf(png) })),
        Effect.flatMap((items) =>
          Effect.forEach(
            items,
            ({ element, fileName }) =>
              pngOf(element).pipe(Effect.map((png) => ({ fileName, png }))),
            { concurrency: 1 },
          ),
        ),
      );
    }),
  );

export const ogImage = (): Plugin => {
  let root = "";
  return {
    name: "og-image",
    apply: "build",
    configResolved: (config): void => {
      ({ root } = config);
    },
    generateBundle(): Promise<void> {
      if (this.environment.name !== CLIENT_ENVIRONMENT) {
        return Promise.resolve();
      }
      const { fs } = this;
      const rendered = renderCards({
        root,
        readdir: (path) => fs.readdir(path),
        readFile: (path) => fs.readFile(path),
      });
      const emitted = rendered.pipe(
        Effect.flatMap((pngs) =>
          Effect.sync(() => {
            for (const { fileName, png } of pngs) {
              this.emitFile({ type: "asset", fileName, source: png });
            }
          }),
        ),
      );
      return Effect.runPromise(emitted);
    },
  };
};
