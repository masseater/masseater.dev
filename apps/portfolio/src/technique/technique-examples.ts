import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Hash, Match, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { creditOf } from "#/technique/credit.ts";
import type { Example, WikiImage } from "#/technique/technique.ts";
import { YouTubeLink } from "#/ui/index.ts";

/** @hime5 portfolio.technique.technique-examples.image */
type Image = Readonly<{ src: string; alt: string; width: number; height: number }>;

type ExampleOf<Kind extends Example["kind"]> = Extract<Example, Readonly<{ kind: Kind }>>;

const ExternalLink = <Msg>({
  html,
  href,
  label,
}: Readonly<{ html: Html.H<Msg>; href: string; label: LocalizedText }>): HtmlElement<Msg, "a"> =>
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
  html.figure.class("flex flex-col gap-2").children(
    html.img.class("bg-muted w-full rounded-lg object-contain").attrs({
      alt: image.alt,
      loading: "lazy",
      src: image.src,
      width: String(image.width),
      height: String(image.height),
    }),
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
}>): HtmlElement<Msg, "figure"> => {
  const artist = creditOf(image);
  const parts = messages.rich("imageCaption", { label, artist, license: image.license });
  const fileOf = (name: string): string => {
    if (name === "credit") {
      return image.file;
    }
    return href;
  };
  return ExampleFigure({
    html,
    image: { alt: label, src: image.src, width: image.width, height: image.height },
    caption: pipe(
      parts,
      Arr.map(({ text, tag }) =>
        Option.match(tag, {
          onNone: () => text,
          onSome: (name) => ExternalLink({ html, href: fileOf(name), label: text }),
        }),
      ),
    ),
  });
};

const LinkExample = <Msg>(html: Html.H<Msg>, example: ExampleOf<"link">): View.Content<Msg> =>
  Option.match(example.image, {
    onNone: (): View.Content<Msg> =>
      ExternalLink({ html, href: example.href, label: verbatim(example.label) }),
    onSome: (image) => WikiFigure({ html, href: example.href, label: example.label, image }),
  });

const ImageExample = <Msg>(html: Html.H<Msg>, image: ExampleOf<"image">): View.Content<Msg> =>
  ExampleFigure({
    html,
    image,
    caption: pipe(
      Option.fromUndefinedOr(image.credit),
      Option.map(({ href, text }) => ExternalLink({ html, href, label: verbatim(text) })),
      Option.toArray,
    ),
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
