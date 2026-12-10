import { untilUnmount } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Effect, pipe, Schema } from "effect";
import { Mount } from "effect/ui";
import { Html } from "effect/ui/html";

import { facilities, lead, units } from "#/home/base.ts";
import { startBase } from "#/home/start-base.ts";

/** @hime5 portfolio.home.home-page.destination */
type Destination = Readonly<{ name: string; description: string; href: string }>;

/** @hime5 portfolio.home-page.labels */
const LABELS = {
  nav: "サイトの行き先",
  sections: "セクション",
  projects: "作ったもの",
  loading: "読み込み中",
} as const;

/** @hime5 portfolio.home-page.shown-without-scene */
const SHOWN_WITHOUT_SCENE =
  "sr-only peer-data-[scene=unsupported]:not-sr-only peer-data-[scene=unsupported]:absolute noscript:not-sr-only noscript:absolute focus-within:not-sr-only focus-within:absolute focus-within:z-30";

/** @hime5 portfolio.home-page.hidden-once-settled */
const HIDDEN_ONCE_SETTLED =
  "peer-data-[scene=drawn]:hidden peer-data-[scene=unsupported]:hidden noscript:hidden";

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

const Loading = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> => {
  const bar = html.span.class(
    "bg-foreground block h-full w-1/3 animate-[home-loading_1.2s_ease-in-out_infinite] motion-reduce:animate-none",
  );
  return html.div
    .attr("role", "status")
    .class(
      `bg-background text-muted-foreground absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 text-sm ${HIDDEN_ONCE_SETTLED}`,
    )
    .children(
      html.span.children(LABELS.loading),
      html.span
        .attr("aria-hidden", "true")
        .class("bg-muted-foreground/30 h-px w-24 overflow-hidden")
        .children(bar),
    );
};

const Destinations = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col gap-6 p-6")
    .children(
      html.h1.class("text-2xl font-bold").children(lead.name),
      html.p.children(lead.description),
      LinkList({ html, label: LABELS.sections, destinations: facilities }),
      LinkList({ html, label: LABELS.projects, destinations: units }),
    );

const homeView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("relative h-dvh overflow-hidden")
    .children(
      html.div.class("peer absolute inset-0").onMount(StartBase()),
      Loading(html),
      html.nav
        .attr("aria-label", LABELS.nav)
        .class(`bg-background/90 absolute inset-0 z-10 overflow-y-auto ${SHOWN_WITHOUT_SCENE}`)
        .children(Destinations(html)),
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
