import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import {
  KIND_LABELS,
  activitiesOf,
  byDay,
  foldConversations,
  timeOf,
} from "#/features/home/model/activity.ts";
import type { Activity, ActivityDay, ActivityKind } from "#/features/home/model/activity.ts";
import { ACTIVITY_KINDS } from "#/shared/config/index.ts";
import type { OverviewValue, TransactionValue } from "#/shared/money/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { DeckValue } from "#/shared/slide/index.ts";
import { CHIP, ChipLinks, Section, currentOf } from "#/shared/ui/index.ts";
import type { LifeItemValue, MemoValue, SessionValue } from "#/shared/watashi/index.ts";

/** @hime5 portal.activity-card.text */
const TEXT = {
  title: "最近の動き",
  empty: "この種類の動きはまだありません",
  all: "すべて",
  filter: "種類で絞り込む",
  noTime: "—",
} as const;

/** @hime5 portal.activity-card.shown */
const SHOWN = 40;

export type ActivityData = Readonly<{
  overview: OverviewValue;
  transactions: readonly TransactionValue[];
  records: readonly LifeItemValue[];
  memos: readonly MemoValue[];
  sessions: readonly SessionValue[];
  decks: readonly DeckValue[];
}>;

const shownOf = (
  activities: readonly Activity[],
  kind: Option.Option<ActivityKind>,
): readonly Activity[] =>
  Option.match(kind, {
    onNone: () => foldConversations(activities),
    onSome: (only) =>
      pipe(
        activities,
        Arr.filter((activity) => activity.kind === only),
      ),
  });

const KindChip = <Msg>({
  html,
  current,
  search,
  label,
}: Readonly<{
  html: Html.H<Msg>;
  current: boolean;
  search: Readonly<{ kind?: ActivityKind }>;
  label: string;
}>): HtmlElement<Msg, "li"> =>
  html.li.key(label).children(
    RouteLink({ html, routes: AppRoute, route: AppRoute.Home({ search }) })
      .class(CHIP)
      .attr("aria-current", currentOf(current))
      .children(label),
  );

const kindChips = <Msg>({
  html,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  current: Option.Option<ActivityKind>;
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    ACTIVITY_KINDS,
    Arr.map((kind) =>
      KindChip({
        html,
        current: Option.contains(current, kind),
        search: { kind },
        label: KIND_LABELS[kind],
      }),
    ),
  );

const KindFilter = <Msg>({
  html,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  current: Option.Option<ActivityKind>;
}>): HtmlElement<Msg, "ul"> =>
  ChipLinks({ html, label: TEXT.filter }).children(
    KindChip({ html, current: Option.isNone(current), search: {}, label: TEXT.all }),
    ...kindChips({ html, current }),
  );

const ActivityRow = <Msg>({
  html,
  activity,
}: Readonly<{ html: Html.H<Msg>; activity: Activity }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(activity.key)
    .class("flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5 text-sm sm:flex-nowrap")
    .children(
      html.span
        .class("text-muted-foreground w-12 shrink-0 tabular-nums")
        .children(timeOf(activity) || TEXT.noTime),
      html.span
        .class("text-muted-foreground w-20 shrink-0 text-xs font-bold")
        .children(KIND_LABELS[activity.kind]),
      html.span
        .class("min-w-0 flex-1 truncate")
        .children(
          RouteLink({ html, routes: AppRoute, route: activity.link })
            .class("text-link underline underline-offset-3 hover:decoration-2")
            .children(activity.title),
        ),
      html.span
        .class("text-muted-foreground w-full truncate pl-35 text-xs sm:w-auto sm:max-w-48 sm:pl-0")
        .children(activity.context),
    );

const rowsOf = <Msg>({
  html,
  activities,
}: Readonly<{
  html: Html.H<Msg>;
  activities: readonly Activity[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    activities,
    Arr.map((activity) => ActivityRow({ html, activity })),
  );

const DayGroup = <Msg>({
  html,
  group,
}: Readonly<{ html: Html.H<Msg>; group: ActivityDay }>): HtmlElement<Msg, "section"> =>
  html.section
    .key(group.day)
    .class("flex flex-col")
    .children(
      html.h3
        .class("text-muted-foreground border-b pb-1 text-xs font-bold tabular-nums")
        .children(group.day),
      html.ul
        .class("divide-border divide-y")
        .attrs({ "aria-label": group.day, role: "list" })
        .children(rowsOf({ html, activities: group.activities })),
    );

/** @stability experimental */
export const ActivityCard = <Msg>({
  html,
  data,
  kind,
}: Readonly<{
  html: Html.H<Msg>;
  data: ActivityData;
  kind: Option.Option<ActivityKind>;
}>): HtmlElement<Msg, "section"> => {
  const days = pipe(
    activitiesOf({
      records: data.records,
      memos: data.memos,
      sessions: data.sessions,
      transactions: data.transactions,
      categories: data.overview.settings.categories,
      decks: data.decks,
    }),
    (activities) => shownOf(activities, kind),
    Arr.take(SHOWN),
    byDay,
  );
  return Section({
    html,
    title: TEXT.title,
    meta: Option.some(`${data.overview.asOf} 時点`),
    children: [
      KindFilter({ html, current: kind }),
      Arr.match(days, {
        onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.empty),
        onNonEmpty: (found) =>
          html.div.class("flex flex-col gap-4").children(
            pipe(
              found,
              Arr.map((group) => DayGroup({ html, group })),
            ),
          ),
      }),
    ],
  });
};
