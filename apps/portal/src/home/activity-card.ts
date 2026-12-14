import { Heading, Link, Rows, Stack, Text, Tone } from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { ACTIVITY_KINDS, messages } from "#/config/index.ts";
import { KIND_LABELS, activitiesOf, byDay, foldConversations, timeOf } from "#/home/activity.ts";
import type { Activity, ActivityDay, ActivityKind } from "#/home/activity.ts";
import type { OverviewValue, TransactionValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { DeckValue } from "#/slide/index.ts";
import { Chip, ChipLinks, Section, asOfNote } from "#/ui/index.ts";
import type { LifeItemValue, MemoValue, SessionValue } from "#/watashi/index.ts";

/** @hime5 portal.activity-card.shown */
const SHOWN = 40;

/** @hime5 portal.home.activity-card.activity-data */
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
}>): HtmlElement<Msg, "li"> => {
  const href = AppRoute.print(AppRoute.Home({ search }));
  return html.li.key(label).children(Chip({ html, href, current }).children(label));
};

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
        label: KIND_LABELS[kind](),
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
  ChipLinks({ html, label: messages.text("activityCardFilter") }).children(
    KindChip({
      html,
      current: Option.isNone(current),
      search: {},
      label: messages.text("activityCardAll"),
    }),
    ...kindChips({ html, current }),
  );

const ActivityRow = <Msg>({
  html,
  activity,
}: Readonly<{ html: Html.H<Msg>; activity: Activity }>): HtmlElement<Msg, "li"> => {
  const link = Link(html, { href: AppRoute.print(activity.link), tone: Tone.primary });
  return Text(html.li.key(activity.key), { size: "sm" }).children(
    Text(html.span, { quiet: true, numeric: true }).children(timeOf(activity)),
    Text(html.span, { size: "xs", quiet: true, bold: true }).children(KIND_LABELS[activity.kind]()),
    Text(link, { truncate: true }).children(activity.title),
    Text(html.span, { size: "xs", quiet: true, truncate: true }).children(activity.context),
  );
};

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
  Stack(html.section.key(group.day), { gap: "xs" }).children(
    Text<HeadingElement<Msg>>(Heading(html, { level: 3, size: "xs" }), {
      quiet: true,
      numeric: true,
    }).children(group.label),
    Rows(html.ul, { columns: ["fit", "fit", "fill", "fit"] })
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
    title: messages.text("activityCardTitle"),
    meta: asOfNote(data.overview.asOf),
    children: [
      KindFilter({ html, current: kind }),
      Arr.match(days, {
        onEmpty: () =>
          Text(html.p, { size: "sm", quiet: true }).children(messages.text("activityCardEmpty")),
        onNonEmpty: (found) =>
          Stack(html.div, { gap: "md" }).children(
            pipe(
              found,
              Arr.map((group) => DayGroup({ html, group })),
            ),
          ),
      }),
    ],
  });
};
