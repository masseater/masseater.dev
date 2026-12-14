import type { Component } from "@masseater.dev/entry-markdown/effect-ui";
import { Stack, Text } from "@masseater.dev/plover/ui";
import { Match, Option, String as Str, pipe } from "effect";

import type { FigureName } from "#/entry/figure.ts";

import { CascadeFailure } from "./cascade-figure.ts";

/**
 * @hime5 portfolio.entry.figure-view.figure-props
 * @stability experimental
 */
export type FigureProps = Readonly<{ name: FigureName; caption: string }>;

/** @stability experimental */
export const Figure: Component<FigureProps> =
  ({ name, caption }) =>
  (html) => {
    const body = Match.value(name).pipe(
      Match.when("cascade-failure", () => CascadeFailure(html, { key: name })),
      Match.exhaustive,
    );
    const captions = pipe(
      Option.liftPredicate(caption, Str.isNonEmpty),
      Option.map((text) => Text(html.figcaption, { align: "center" }).children(text)),
      Option.toArray,
    );
    return [Stack(html.figure).children(body, ...captions)];
  };
