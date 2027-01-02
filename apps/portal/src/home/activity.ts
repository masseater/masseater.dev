import { verbatim } from "@r_masseater/plover";
import { Array as Arr, Option, Order, Predicate, Record as Rec, String as Str, pipe } from "effect";

import type { ACTIVITY_KINDS } from "#/config/index.ts";
import { ACTIVITY_KIND, messages } from "#/config/index.ts";
import type { SettingsValue, TransactionValue } from "#/money/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { dayOf, jstMinute, shownTime } from "#/show-time/index.ts";
import type { DeckValue } from "#/slide/index.ts";
import type { LifeItemValue, MemoValue, SessionValue } from "#/watashi/index.ts";
import { datedOf, placeOf } from "#/watashi/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/**
 * @hime5 portal.activity.kind-labels
 * @stability experimental
 */
export const KIND_LABELS: Readonly<Record<ActivityKind, () => LocalizedText>> = {
  record: () => messages.text("activityRecord"),
  memo: () => messages.text("navMemos"),
  conversation: () => messages.text("activityConversation"),
  transaction: () => messages.text("activityTransaction"),
  slide: () => messages.text("navSlides"),
};

/**
 * @hime5 portal.home.activity.activity
 * @stability experimental
 */
export type Activity = Readonly<{
  key: string;
  kind: ActivityKind;
  stamp: string;
  title: LocalizedText;
  context: LocalizedText;
  link: AppRouteValue;
}>;

/** @hime5 portal.activity.time-start */
const TIME_START = 11;

/** @hime5 portal.activity.time-end */
const TIME_END = 16;

const activityDay = (activity: Activity): string => dayOf(activity.stamp);

/** @stability experimental */
export const timeOf = (activity: Activity): LocalizedText =>
  Option.match(
    Option.liftPredicate(Str.slice(TIME_START, TIME_END)(activity.stamp), Str.isNonEmpty),
    {
      onNone: () => messages.text("activityCardNoTime"),
      onSome: (time) => verbatim(time),
    },
  );

const fromRecord = (item: LifeItemValue): Option.Option<Activity> =>
  pipe(
    datedOf(item),
    Option.map(({ key, shown, title }) => ({
      key,
      kind: "record",
      stamp: shown,
      title: verbatim(title),
      context: verbatim(item.place ?? item.kind ?? ""),
      link: AppRoute.Records({ search: {} }),
    })),
  );

const fromMemo = (memo: MemoValue): Activity => ({
  key: memo.ref,
  kind: ACTIVITY_KIND.memo,
  stamp: shownTime(memo.updatedAt),
  title: verbatim(memo.name),
  context: verbatim(memo.project),
  link: AppRoute.Memo({ params: { project: memo.project, name: memo.name } }),
});

const fromSession = (session: SessionValue): Activity => ({
  key: session.sessionId,
  kind: ACTIVITY_KIND.conversation,
  stamp: jstMinute(session.lastAt),
  title: verbatim(placeOf(session)),
  context: verbatim(session.source),
  link: AppRoute.Conversation({ params: { session: session.sessionId }, search: {} }),
});

const fromTransaction =
  (categoryOf: (id: string) => string) =>
  (transaction: TransactionValue): Activity => ({
    key: `transaction:${String(transaction.id)}`,
    kind: ACTIVITY_KIND.transaction,
    stamp: transaction.date,
    title: verbatim(transaction.description),
    context: verbatim(transaction.label ?? categoryOf(transaction.category)),
    link: AppRoute.Money({ search: {} }),
  });

const fromDeck = (deck: DeckValue): Activity => ({
  key: deck.file,
  kind: ACTIVITY_KIND.slide,
  stamp: dayOf(deck.updatedAt),
  title: verbatim(deck.title),
  context: verbatim(pipe(deck.tags, Arr.join("・"))),
  link: AppRoute.Slides({ search: {} }),
});

const categoryIn =
  (categories: SettingsValue["categories"]) =>
  (id: string): string =>
    pipe(
      categories,
      Arr.findFirst((category) => category.id === id),
      Option.match({ onNone: () => id, onSome: (category) => category.label }),
    );

/** @hime5 portal.home.activity.activity-sources */
export type ActivitySources = Readonly<{
  records: readonly LifeItemValue[];
  memos: readonly MemoValue[];
  sessions: readonly SessionValue[];
  transactions: readonly TransactionValue[];
  categories: SettingsValue["categories"];
  decks: readonly DeckValue[];
}>;

/** @stability experimental */
export const activitiesOf = (sources: ActivitySources): readonly Activity[] => {
  const memos = pipe(sources.memos, Arr.map(fromMemo));
  const sessions = pipe(sources.sessions, Arr.map(fromSession));
  const toActivity = fromTransaction(categoryIn(sources.categories));
  const transactions = pipe(sources.transactions, Arr.map(toActivity));
  const decks = pipe(sources.decks, Arr.map(fromDeck));
  return pipe(
    sources.records,
    Arr.map(fromRecord),
    Arr.getSomes,
    Arr.appendAll(memos),
    Arr.appendAll(sessions),
    Arr.appendAll(transactions),
    Arr.appendAll(decks),
    Arr.sortWith((activity) => activity.stamp, Order.flip(Str.Order)),
  );
};

/**
 * @hime5 portal.home.activity.activity-day
 * @stability experimental
 */
export type ActivityDay = Readonly<{
  day: string;
  label: LocalizedText;
  activities: readonly Activity[];
}>;

/** @stability experimental */
export const byDay = (activities: readonly Activity[]): readonly ActivityDay[] =>
  pipe(
    activities,
    Arr.groupBy(activityDay),
    Rec.toEntries,
    Arr.map(([day, group]) => ({ day, label: verbatim(day), activities: group })),
    Arr.sortWith((group) => group.day, Order.flip(Str.Order)),
  );

/** @stability experimental */
export const countSince = ({
  activities,
  kind,
  since,
}: Readonly<{ activities: readonly Activity[]; kind: ActivityKind; since: string }>): number =>
  pipe(
    activities,
    Arr.filter((activity) => activity.kind === kind && activityDay(activity) >= since),
    Arr.length,
  );

/** @hime5 portal.activity.places-shown */
const PLACES_SHOWN = 3;

/** @hime5 portal.activity.sole-entry */
const SOLE_ENTRY = 1;

const isConversation = (activity: Activity): boolean =>
  activity.kind === ACTIVITY_KIND.conversation;

const summaryOf = ([day, group]: readonly [
  string,
  Arr.NonEmptyReadonlyArray<Activity>,
]): Activity => ({
  key: `conversations:${day}`,
  kind: ACTIVITY_KIND.conversation,
  stamp: Arr.headNonEmpty(group).stamp,
  title: messages.text("conversationCount", { count: Arr.length(group) }),
  context: pipe(
    group,
    Arr.map((activity) => activity.title),
    Arr.dedupe,
    Arr.take(PLACES_SHOWN),
    Arr.join("・"),
    verbatim,
  ),
  link: AppRoute.Conversations(),
});

const foldedDay = (
  entry: readonly [string, Arr.NonEmptyReadonlyArray<Activity>],
): readonly Activity[] => {
  const [, group] = entry;
  if (Arr.length(group) > SOLE_ENTRY) {
    return [summaryOf(entry)];
  }
  return group;
};

/** @stability experimental */
export const foldConversations = (activities: readonly Activity[]): readonly Activity[] => {
  const others = pipe(activities, Arr.filter(Predicate.not(isConversation)));
  const conversations = pipe(activities, Arr.filter(isConversation));
  const folded = pipe(
    conversations,
    Arr.groupBy(activityDay),
    Rec.toEntries,
    Arr.flatMap(foldedDay),
  );
  return pipe(
    others,
    Arr.appendAll(folded),
    Arr.sortWith((activity) => activity.stamp, Order.flip(Str.Order)),
  );
};
