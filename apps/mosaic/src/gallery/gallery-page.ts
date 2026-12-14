import { verbatim } from "@masseater.dev/plover";
import { ButtonLink, List, Page, PageHeader } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, pipe, Schema } from "effect";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

const CharacterLink = <Msg>({
  html,
  slug,
  name,
}: Readonly<{ html: Html.H<Msg>; slug: string; name: string }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Mosaic({ params: { slug }, search: {} });
  return html.li
    .key(slug)
    .children(
      ButtonLink(html, {
        href: AppRoute.print(route),
        variant: "outline",
        size: "lg",
        wide: true,
      }).children(verbatim(name)),
    );
};

const characterLinks = <Msg>(html: Html.H<Msg>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    CHARACTERS,
    Array.map(({ slug, name }) => CharacterLink({ html, slug, name })),
  );

const galleryView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const title = messages.text("galleryTitle");
  return Page(html.main, { width: "sm", gap: "lg", padding: "xl" }).children(
    PageHeader(html, { title: [title] }),
    List(html.ul, { gap: "sm" }).attrs({ role: "list" }).children(characterLinks(html)),
  );
};

/** @stability experimental */
export const GalleryPage = Html.component({
  name: "GalleryPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: galleryView,
});
