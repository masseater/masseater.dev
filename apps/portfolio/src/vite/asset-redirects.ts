import { Array as Arr, Effect, Order, String as Str, pipe } from "effect";
import type { Plugin } from "vite-plus";

import { sectionPath } from "#/config/index.ts";
import { categoryDirectory } from "#/entry/index.server.ts";

/** @hime5 portfolio.asset-redirects.client-environment */
const CLIENT_ENVIRONMENT = "client";

/** @hime5 portfolio.asset-redirects.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

/** @hime5 portfolio.asset-redirects.start */
const START = 0;

/** @hime5 portfolio.asset-redirects.moved-status */
const MOVED_STATUS = 301;

const slugsOf = (names: readonly string[]): readonly string[] =>
  pipe(
    names,
    Arr.filter(Str.endsWith(MARKDOWN_EXTENSION)),
    Arr.map((name) => Str.slice(START, name.length - MARKDOWN_EXTENSION.length)(name)),
  );

export const movedSlugs = ({
  slog,
  blogs,
}: Readonly<{ slog: readonly string[]; blogs: readonly string[] }>): readonly string[] =>
  pipe(slugsOf(slog), Arr.difference(slugsOf(blogs)), Arr.sortWith(String, Order.String));

const redirect = (from: string, to: string): string => `${from} ${to} ${String(MOVED_STATUS)}`;

export const redirectLines = (slugs: readonly string[]): readonly string[] =>
  pipe(
    slugs,
    Arr.flatMap((slug) => [
      redirect(`${sectionPath("blogs")}/${slug}`, `${sectionPath("slog")}/${slug}`),
      redirect(`/og${sectionPath("blogs")}/${slug}.png`, `/og${sectionPath("slog")}/${slug}.png`),
    ]),
  );

export const assetRedirects = (): Plugin => {
  let root = "";
  return {
    name: "asset-redirects",
    apply: "build",
    configResolved: (config): void => {
      ({ root } = config);
    },
    generateBundle(): Promise<void> {
      if (this.environment.name !== CLIENT_ENVIRONMENT) {
        return Promise.resolve();
      }
      const { fs } = this;
      const listed = (directory: string): Effect.Effect<string[]> =>
        Effect.promise(() => fs.readdir(`${root}/content/${directory}`));
      const emitted = Effect.all(
        { slog: listed(categoryDirectory.slog), blogs: listed(categoryDirectory.blogs) },
        { concurrency: 1 },
      ).pipe(
        Effect.map((names) => redirectLines(movedSlugs(names))),
        Effect.flatMap((lines) =>
          Effect.sync(() => {
            this.emitFile({
              type: "asset",
              fileName: "_redirects",
              source: pipe([...lines, ""], Arr.join("\n")),
            });
          }),
        ),
      );
      return Effect.runPromise(emitted);
    },
  };
};
