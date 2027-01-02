import { Option } from "effect";
import { HtmlHead } from "effect/ui/html";

import { articleNamed } from "#/article/index.ts";

/** @stability experimental */
export const articleTimes = (slug: string): readonly HtmlHead.Entry[] =>
  articleNamed(slug).pipe(
    Option.match({
      onNone: () => [],
      onSome: ({ date, updated }) => [
        HtmlHead.meta({ property: "og:type", content: "article" }),
        HtmlHead.meta({ property: "article:published_time", content: date }),
        HtmlHead.meta({ property: "article:modified_time", content: updated }),
      ],
    }),
  );
