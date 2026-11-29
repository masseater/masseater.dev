import { Head } from "@effect/ui";
import { HtmlHead } from "@effect/ui/html";
import { Option, pipe } from "effect";

export interface Card {
  readonly title: string;
  readonly description: string;
  readonly image: string;
  readonly url: string;
}

const cardHead = (card: Card): readonly HtmlHead.Entry[] => [
  Head.title(card.title),
  HtmlHead.meta({ name: "description", content: card.description }),
  HtmlHead.meta({ property: "og:type", content: "website" }),
  HtmlHead.meta({ property: "og:title", content: card.title }),
  HtmlHead.meta({ property: "og:description", content: card.description }),
  HtmlHead.meta({ property: "og:image", content: card.image }),
  HtmlHead.meta({ property: "og:url", content: card.url }),
  HtmlHead.meta({ name: "twitter:card", content: "summary_large_image" }),
];

/** @stability experimental */
export const optionalCardHead = (card: Option.Option<Card>): readonly HtmlHead.Entry[] =>
  pipe(
    card,
    Option.map(cardHead),
    Option.getOrElse((): readonly HtmlHead.Entry[] => []),
  );
