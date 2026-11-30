import { Mount } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { untilUnmount } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Effect, pipe } from "effect";

import { facilities, lead, units } from "#/pages/home/model/base.ts";
import { startBase } from "#/pages/home/model/start-base.ts";

type Destination = Readonly<{ name: string; description: string; href: string }>;

const LABELS = { nav: "サイトの行き先", sections: "セクション", projects: "作ったもの" } as const;

const HIDDEN_BY_SCENE =
  "peer-data-[scene=drawn]:sr-only peer-data-[scene=drawn]:focus-within:not-sr-only peer-data-[scene=drawn]:focus-within:absolute";

const StartBase = Mount.make("StartBase", {}, (host: HTMLElement) =>
  untilUnmount(Effect.sync(() => startBase(host))),
);

const LinkList = <Msg>({
  html,
  label,
  destinations,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  destinations: readonly Destination[];
}>): HtmlElement<Msg, "ul"> =>
  html.ul
    .attrs({ "aria-label": label, role: "list" })
    .class("flex flex-col gap-2")
    .children(
      pipe(
        destinations,
        Arr.map(({ name, description, href }) =>
          html.li
            .key(`${name}:${href}`)
            .children(
              html.a.class("underline underline-offset-4").attr("href", href).children(name),
              html.span.class("text-muted-foreground ml-2").children(description),
            ),
        ),
      ),
    );

/** @stability experimental */
export const HomePage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main.class("relative h-dvh overflow-hidden").children(
    html.div.class("peer absolute inset-0").onMount(StartBase()),
    html.nav
      .attr("aria-label", LABELS.nav)
      .class(
        `bg-background/90 absolute inset-0 z-10 flex flex-col gap-6 overflow-y-auto p-6 ${HIDDEN_BY_SCENE}`,
      )
      .children(
        html.h1.class("text-2xl font-bold").children(lead.name),
        html.p.children(lead.description),
        LinkList({ html, label: LABELS.sections, destinations: facilities }),
        LinkList({ html, label: LABELS.projects, destinations: units }),
      ),
  );
