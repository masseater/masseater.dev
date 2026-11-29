import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, pipe } from "effect";

import { GALLERY_TITLE } from "#/pages/gallery/model/title.ts";
import { AppRoute } from "#/shared/config/index.ts";

const CharacterLink = <Msg>({
  html,
  slug,
  name,
}: Readonly<{ html: Html.H<Msg>; slug: string; name: string }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Mosaic({ params: { slug }, search: {} });
  return html.li
    .key(slug)
    .children(
      RouteLink({ html, routes: AppRoute, route })
        .class("hover:bg-accent block rounded-lg border p-4 font-medium")
        .children(name),
    );
};

const characterLinks = <Msg>(html: Html.H<Msg>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    CHARACTERS,
    Array.map(({ slug, name }) => CharacterLink({ html, slug, name })),
  );

/** @stability experimental */
export const GalleryPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-xl flex-col gap-6 p-8")
    .children(
      html.header
        .class("flex flex-col gap-2")
        .children(html.h1.class("text-2xl font-bold").children(GALLERY_TITLE)),
      html.ul.class("flex flex-col gap-2").attrs({ role: "list" }).children(characterLinks(html)),
    );
