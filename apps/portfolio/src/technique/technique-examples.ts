import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Image as Picture, Link, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, ImagePriority } from "@masseater.dev/plover/ui";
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
  Link(html, { href, external: true }).children(label);

const ExampleFigure = <Msg>({
  html,
  image,
  caption,
  priority,
}: Readonly<{
  html: Html.H<Msg>;
  image: Image;
  caption: View.Children<Msg, never>;
  priority: ImagePriority;
}>): HtmlElement<Msg, "figure"> =>
  Stack(html.figure, { gap: "sm" }).children(
    Picture(html, {
      src: image.src,
      alt: verbatim(image.alt),
      width: image.width,
      height: image.height,
      priority,
    }),
    Text(html.figcaption, { size: "xs", quiet: true }).children(caption),
  );

const WikiFigure = <Msg>({
  html,
  href,
  label,
  image,
  priority,
}: Readonly<{
  html: Html.H<Msg>;
  href: string;
  label: string;
  image: WikiImage;
  priority: ImagePriority;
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
    priority,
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

const LinkExample = <Msg>(
  html: Html.H<Msg>,
  example: ExampleOf<"link">,
  priority: ImagePriority,
): View.Content<Msg> =>
  Option.match(example.image, {
    onNone: (): View.Content<Msg> =>
      ExternalLink({ html, href: example.href, label: verbatim(example.label) }),
    onSome: (image) =>
      WikiFigure({ html, href: example.href, label: example.label, image, priority }),
  });

const ImageExample = <Msg>(
  html: Html.H<Msg>,
  image: ExampleOf<"image">,
  priority: ImagePriority,
): View.Content<Msg> =>
  ExampleFigure({
    html,
    image,
    priority,
    caption: pipe(
      Option.fromUndefinedOr(image.credit),
      Option.map(({ href, text }) => ExternalLink({ html, href, label: verbatim(text) })),
      Option.toArray,
    ),
  });

const ExampleView = <Msg>(
  html: Html.H<Msg>,
  example: Example,
  priority: ImagePriority,
): View.Content<Msg> =>
  Match.value(example).pipe(
    Match.discriminatorsExhaustive("kind")({
      image: (image) => ImageExample(html, image, priority),
      youtube: ({ id, title }): View.Content<Msg> => YouTubeLink({ html, id, title, priority }),
      link: (link) => LinkExample(html, link, priority),
    }),
  );

const pictured = (example: Example): boolean =>
  example.kind !== "link" || Option.isSome(example.image);

const priorityOf =
  (examples: readonly Example[]) =>
  (index: number): ImagePriority => {
    if (Option.contains(Arr.findFirstIndex(examples, pictured), index)) {
      return "high";
    }
    return "lazy";
  };

/** @stability experimental */
export const TechniqueExamples = <Msg>({
  html,
  examples,
}: Readonly<{ html: Html.H<Msg>; examples: readonly Example[] }>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "lg" }).children(
    pipe(
      examples,
      Arr.map((example, index) =>
        html.div
          .key(String(Hash.hash(example)))
          .children(ExampleView(html, example, priorityOf(examples)(index))),
      ),
    ),
  );
