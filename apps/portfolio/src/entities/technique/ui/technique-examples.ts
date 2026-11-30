import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Hash, Match, Option, pipe } from "effect";

import { IMAGE_SEPARATOR, imageCredit } from "#/entities/technique/model/credit.ts";
import type { Example, WikiImage } from "#/entities/technique/model/technique.ts";
import { YouTubeLink } from "#/shared/ui/index.ts";

type Image = Readonly<{ src: string; alt: string; width?: number; height?: number }>;

type ExampleOf<Kind extends Example["kind"]> = Extract<Example, Readonly<{ kind: Kind }>>;

const sizeOf = ({ width, height }: Image): Readonly<Record<string, string>> =>
  pipe(
    Option.all({ width: Option.fromUndefinedOr(width), height: Option.fromUndefinedOr(height) }),
    Option.map((size) => ({ width: String(size.width), height: String(size.height) })),
    Option.getOrElse(() => ({})),
  );

const ExternalLink = <Msg>({
  html,
  href,
  label,
}: Readonly<{ html: Html.H<Msg>; href: string; label: string }>): HtmlElement<Msg, "a"> =>
  html.a
    .class("decoration-foreground/30 hover:decoration-foreground underline underline-offset-4")
    .attrs({ href, rel: "noreferrer", target: "_blank" })
    .children(label);

const ExampleFigure = <Msg>({
  html,
  image,
  caption,
}: Readonly<{
  html: Html.H<Msg>;
  image: Image;
  caption: View.Children<Msg, never>;
}>): HtmlElement<Msg, "figure"> =>
  html.figure
    .class("flex flex-col gap-2")
    .children(
      html.img
        .class("bg-muted w-full rounded-lg object-contain")
        .attrs({ alt: image.alt, loading: "lazy", src: image.src, ...sizeOf(image) }),
      html.figcaption.class("text-muted-foreground text-xs leading-relaxed").children(caption),
    );

const WikiFigure = <Msg>({
  html,
  href,
  label,
  image,
}: Readonly<{
  html: Html.H<Msg>;
  href: string;
  label: string;
  image: WikiImage;
}>): HtmlElement<Msg, "figure"> =>
  ExampleFigure({
    html,
    image: { alt: label, src: image.src, width: image.width, height: image.height },
    caption: [
      ExternalLink({ html, href, label }),
      IMAGE_SEPARATOR,
      ExternalLink({ html, href: image.file, label: imageCredit(image) }),
    ],
  });

const LinkExample = <Msg>(html: Html.H<Msg>, example: ExampleOf<"link">): View.Content<Msg> =>
  Option.match(example.image, {
    onNone: (): View.Content<Msg> =>
      ExternalLink({ html, href: example.href, label: example.label }),
    onSome: (image) => WikiFigure({ html, href: example.href, label: example.label, image }),
  });

const ImageExample = <Msg>(html: Html.H<Msg>, image: ExampleOf<"image">): View.Content<Msg> =>
  ExampleFigure({
    html,
    image,
    caption: [ExternalLink({ html, href: image.credit.href, label: image.credit.text })],
  });

const ExampleView = <Msg>(html: Html.H<Msg>, example: Example): View.Content<Msg> =>
  Match.value(example).pipe(
    Match.discriminatorsExhaustive("kind")({
      image: (image) => ImageExample(html, image),
      youtube: ({ id, title }): View.Content<Msg> => YouTubeLink({ html, id, title }),
      link: (link) => LinkExample(html, link),
    }),
  );

/** @stability experimental */
export const TechniqueExamples = <Msg>({
  html,
  examples,
}: Readonly<{ html: Html.H<Msg>; examples: readonly Example[] }>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-6").children(
    pipe(
      examples,
      Arr.map((example) =>
        html.div.key(String(Hash.hash(example))).children(ExampleView(html, example)),
      ),
    ),
  );
