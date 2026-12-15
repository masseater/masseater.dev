import { untilUnmount, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import {
  Cluster,
  Heading,
  Link,
  Scene,
  SceneFallback,
  SceneHost,
  SceneLoading,
  Stack,
  Text,
  MainRegion,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Effect, pipe, Schema } from "effect";
import { Mount } from "effect/ui";
import { Html } from "effect/ui/html";

import { facilities, lead, units } from "#/home/base.ts";
import { messages } from "#/messages.ts";

/** @hime5 portfolio.home.home-page.destination */
type Destination = Readonly<{ name: string; description: string; href: string }>;

const StartBase = Mount.make("StartBase", {}, (host: HTMLElement) =>
  untilUnmount(
    Effect.promise(() => import("#/home/start-base.ts")).pipe(
      Effect.map(({ startBase }) => startBase(host)),
    ),
  ),
);

const LinkList = <Msg>({
  html,
  label,
  destinations,
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  destinations: readonly Destination[];
}>): HtmlElement<Msg, "ul"> =>
  Stack(html.ul, { gap: "sm" })
    .attr("aria-label", label)
    .children(
      pipe(
        destinations,
        Arr.map(({ name, description, href }) =>
          Cluster(html.li.key(`${name}:${href}`), { gap: "sm" }).children(
            Link(html, { href }).children(verbatim(name)),
            Text(html.span, { quiet: true }).children(verbatim(description)),
          ),
        ),
      ),
    );

const Destinations = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "nav"> => {
  const content = Stack(html.div, { gap: "lg" }).children(
    Heading(html, { level: 1, size: "lg" }).children(verbatim(lead.name)),
    Text(html.p).children(verbatim(lead.description)),
    LinkList({ html, label: messages.text("sections"), destinations: facilities }),
    LinkList({ html, label: messages.text("projectsLabel"), destinations: units }),
  );
  return SceneFallback(html.nav).attr("aria-label", messages.text("homeNav")).children(content);
};

const homeView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  Scene(MainRegion(html)).children(
    SceneHost(html.div).onMount(StartBase()),
    SceneLoading(html.div).children(messages.text("loading")),
    Destinations(html),
  );

/** @stability experimental */
export const HomePage = Html.component({
  name: "HomePage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: homeView,
});
