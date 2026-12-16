import { Icon } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";
import { Plus } from "lucide";

import { NembrookMessage, TABS } from "#/model/index.ts";
import type { AnyNembrookMessage, AnyNembrookModel, Markup, Tab } from "#/model/index.ts";
import { barsToSeconds } from "#/project/index.ts";
import type { Project } from "#/project/index.ts";

/** @hime5 nembrook.header.next */
const NEXT = 1;

/** @hime5 nembrook.header.copy */
const COPY = {
  project: "メドレー",
  name: "新しいメドレーの名前",
  create: "メドレーを作る",
  add: "新しいメドレーを作る",
  bpm: "BPM",
  bars: "小節",
} as const;

/** @hime5 nembrook.header.names */
const NAMES = {
  songs: "曲",
  explore: "探索",
  timeline: "タイムライン",
  release: "リリース",
} as const;

/**
 * @stability experimental
 * @hime5 nembrook.ui.header.top
 */
export interface Top {
  readonly html: Markup;
  readonly model: AnyNembrookModel;
  readonly projects: readonly Project[];
  readonly current: Option.Option<Project>;
  readonly bars: number;
}

const Picker = ({ html, projects, current }: Top): HtmlElement<AnyNembrookMessage, "select"> => {
  const options = pipe(
    projects,
    Arr.map((project) =>
      html.option.key(project.id).attr("value", project.id).children(project.name),
    ),
  );
  const chosen = pipe(
    current,
    Option.map((project) => project.id),
    Option.getOrElse(() => ""),
  );
  return html.select
    .attr("id", "project")
    .value(chosen)
    .on("change", ({ value }) => NembrookMessage.ChangedProject({ id: value }))
    .children(options);
};

const NameForm = ({ html, model }: Top): HtmlElement<AnyNembrookMessage, "form"> => {
  const input = html.input
    .attrs({ id: "newname", type: "text", "aria-label": COPY.name })
    .value(model.name)
    .on("input", ({ value }) => NembrookMessage.UpdatedName({ value }));
  return html.form
    .class("proj")
    .on("submit", NembrookMessage.SubmittedProject())
    .children(input, html.button.class("btn").attr("type", "submit").children(COPY.create));
};

const Creator = (
  top: Top,
): HtmlElement<AnyNembrookMessage, "button"> | HtmlElement<AnyNembrookMessage, "form"> => {
  const { html, model, projects } = top;
  const open = html.button
    .class("btn ico")
    .attrs({ type: "button", "aria-label": COPY.add })
    .on("click", NembrookMessage.ClickedNewProject())
    .children(Icon(html, { node: Plus }));
  return Bool.match(model.creating || Arr.isReadonlyArrayEmpty(projects), {
    onFalse: () => open,
    onTrue: () => NameForm(top),
  });
};

const Stats = (
  { html, model, bars }: Top,
  project: Project,
): readonly (
  | HtmlElement<AnyNembrookMessage, "label">
  | HtmlElement<AnyNembrookMessage, "span">
)[] => {
  const shown = Bool.match(model.typingBpm, {
    onFalse: () => String(project.bpm),
    onTrue: () => model.bpm,
  });
  const input = html.input
    .class("mono")
    .attrs({ id: "bpm", type: "number", min: "60", max: "240" })
    .value(shown)
    .on("input", ({ value }) => NembrookMessage.UpdatedBpm({ value }))
    .on("change", NembrookMessage.ChangedBpm());
  const length = clock(barsToSeconds({ bars, bpm: project.bpm }));
  return [
    html.label.class("stat").children(input, html.span.class("cap").children(COPY.bpm)),
    html.span.class("stat mono").children(String(bars), html.span.class("cap").children(COPY.bars)),
    html.span.class("stat mono").children(length),
  ];
};

/** @stability experimental */
export const Header = (top: Top): HtmlElement<AnyNembrookMessage, "header"> => {
  const { html, current, projects } = top;
  const label = html.label.class("sr").attr("for", "project").children(COPY.project);
  const picker = html.div
    .class("proj")
    .children(label, Arr.isReadonlyArrayNonEmpty(projects) && Picker(top), Creator(top));
  const stats = pipe(
    current,
    Option.map((project) => Stats(top, project)),
    Option.getOrElse(() => []),
  );
  return html.header.class("top").children(picker, stats);
};

/** @hime5 nembrook.ui.header.slot */
interface Slot {
  readonly current: Tab;
  readonly tab: Tab;
  readonly index: number;
}

const TabButton = (
  html: Markup,
  { current, tab, index }: Slot,
): HtmlElement<AnyNembrookMessage, "button"> =>
  html.button
    .key(tab)
    .class("tab", current === tab && "on")
    .attrs({ type: "button", "aria-current": `${current === tab}` })
    .on("click", NembrookMessage.ClickedTab({ tab }))
    .children(html.i(String(index + NEXT)), NAMES[tab]);

/** @stability experimental */
export const Tabs = ({
  html,
  tab,
}: Readonly<{ html: Markup; tab: Tab }>): HtmlElement<AnyNembrookMessage, "nav"> => {
  const buttons = pipe(
    TABS,
    Arr.map((name, index) => TabButton(html, { current: tab, tab: name, index })),
  );
  return html.nav.class("tabs").children(buttons);
};
