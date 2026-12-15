import { plain } from "@masseater.dev/plover";
import { Heading, Main } from "@masseater.dev/plover/ui";
import { Schema } from "effect";

import { messages } from "#/messages.ts";

/** @stability experimental */
export const AboutPage = plain("AboutPage", Schema.Struct({}), (html) =>
  Main(html).children(
    Heading(html, { level: 1 }).attr("id", "about").children(messages.text("aboutHeading")),
  ),
);
