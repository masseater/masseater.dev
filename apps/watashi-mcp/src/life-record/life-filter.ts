import { Array as Arr, Option, Order, String as Str, pipe } from "effect";

import { factStateOf, stringsAt } from "./life-entry.ts";
import type { Entry } from "./life-entry.ts";
import { NO_TEXT, lower, stringAt, textAt } from "./life-record.ts";

/** @hime5 watashi-mcp.life-record.life-filter.filter */
export type Filter = (entry: Entry) => boolean;

/** @hime5 watashi-mcp.life-record.life-filter.filter-input */
export type FilterInput = Readonly<{
  kinds?: readonly string[];
  people?: readonly string[];
  place?: string;
  tags?: readonly string[];
  about?: string;
  topics?: readonly string[];
  mediaType?: string;
  status?: string;
  creator?: string;
}>;

/** @hime5 watashi-mcp.life-record.life-filter.fact-view */
export type FactView = Readonly<{
  asOf: Option.Option<string>;
  withHistory: boolean;
  today: string;
}>;

const pass: Filter = () => true;

export const contains =
  (needle: string) =>
  (hay: string): boolean =>
    Str.includes(lower(needle))(lower(hay));

const onRecord =
  (record: string, test: Filter): Filter =>
  (entry) =>
    entry.row.record !== record || test(entry);

const optionalFilter = <Value>(
  value: Value | undefined,
  build: (present: Value) => Filter,
): Filter =>
  pipe(Option.fromUndefinedOr(value), Option.match({ onNone: () => pass, onSome: build }));

const kindFilter = (kinds: readonly string[]): Filter =>
  onRecord("life_event", (entry) => pipe(kinds, Arr.contains(entry.row.label)));

export const peopleFilter =
  (people: readonly string[]): Filter =>
  (entry) => {
    const names = [...stringsAt("people")(entry.body), entry.row.about];
    return pipe(
      people,
      Arr.some((wanted) => pipe(names, Arr.some(contains(wanted)))),
    );
  };

const textFilter =
  (key: string) =>
  (wanted: string): Filter =>
  (entry) =>
    contains(wanted)(textAt(key)(entry.body));

const tagFilter =
  (tags: readonly string[]): Filter =>
  (entry) =>
    pipe(
      stringsAt("tags")(entry.body),
      Arr.some((tag) => pipe(tags, Arr.contains(tag))),
    );

const aboutFilter =
  (about: string): Filter =>
  (entry) =>
    contains(about)(entry.row.about);

const topicFilter = (topics: readonly string[]): Filter =>
  onRecord("profile_fact", (entry) => pipe(topics, Arr.contains(entry.row.label)));

const equalFilter =
  (key: string) =>
  (wanted: string): Filter =>
  (entry) =>
    stringAt(key)(entry.body).pipe(Option.contains(wanted));

export const filtersOf = (input: FilterInput): readonly Filter[] => [
  optionalFilter(input.kinds, kindFilter),
  optionalFilter(input.people, peopleFilter),
  optionalFilter(input.place, textFilter("place")),
  optionalFilter(input.tags, tagFilter),
  optionalFilter(input.about, aboutFilter),
  optionalFilter(input.topics, topicFilter),
  optionalFilter(input.mediaType, equalFilter("mediaType")),
  optionalFilter(input.status, equalFilter("status")),
  optionalFilter(input.creator, textFilter("creator")),
];

const holdsOn =
  (day: string) =>
  ({ row }: Entry): boolean =>
    row.dayStart <= day && (row.dayEnd === NO_TEXT || day < row.dayEnd);

export const factFilter = ({ asOf, withHistory, today }: FactView): Filter => {
  if (withHistory) {
    return pass;
  }
  return Option.match(asOf, {
    onNone: () => onRecord("profile_fact", (entry) => factStateOf(today)(entry) !== "ended"),
    onSome: (day) => onRecord("profile_fact", holdsOn(day)),
  });
};

export const matchesAll =
  (filters: readonly Filter[]) =>
  (entry: Entry): boolean =>
    pipe(
      filters,
      Arr.every((filter) => filter(entry)),
    );

export const scoreText =
  (terms: readonly string[]) =>
  (text: string): number =>
    pipe(
      terms,
      Arr.filter((term) => contains(term)(text)),
      Arr.length,
    );

export const ordered =
  ({ order, terms }: Readonly<{ order: string; terms: readonly string[] }>) =>
  (entries: readonly Entry[]): readonly Entry[] => {
    if (order === "time") {
      return pipe(
        entries,
        Arr.sortWith((entry: Entry) => entry.row.dayStart, Order.String),
      );
    }
    if (order === "relevance") {
      return pipe(
        entries,
        Arr.sortWith(
          (entry: Entry) => scoreText(terms)(entry.row.searchText),
          Order.flip(Order.Number),
        ),
      );
    }
    return entries;
  };

export const defaultOrder = (terms: readonly string[]): string =>
  Arr.match(terms, { onEmpty: () => "recent", onNonEmpty: () => "relevance" });
