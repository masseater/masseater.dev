import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Icon, Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { CircleAlert, ExternalLink, FlaskConical, Languages, Server, Sigma } from "lucide";

import { tintOf, englishRows, englishSource, gap, percent } from "#/benchmark/index.ts";
import type { EnglishRow } from "#/benchmark/index.ts";
import { messages } from "#/config/index.ts";
import { sortingOf } from "#/page-shell/index.ts";
import type { PageControls } from "#/page-shell/index.ts";
import { SortableTable } from "#/sort-table/index.ts";
import type { TableColumn } from "#/sort-table/index.ts";
import { NoteList, Section } from "#/ui/index.ts";
import type { Note } from "#/ui/index.ts";

/** @hime5 decision-bench.english-section.commit-start */
const COMMIT_START = 0;

/** @hime5 decision-bench.english-section.short-commit */
const SHORT_COMMIT = 7;

/** @hime5 decision-bench.english-section.table-id */
const TABLE_ID = "english";

const notes = (): readonly Note[] => [
  { icon: Languages, text: messages.text("englishPairs") },
  { icon: CircleAlert, text: messages.text("englishCaveat") },
  { icon: FlaskConical, text: messages.text("englishShots") },
  { icon: Server, text: messages.text("englishHosts") },
  { icon: Sigma, text: messages.text("englishGap") },
];

const sourceLabel = (): LocalizedText =>
  messages.text("englishSource", {
    name: englishSource.name,
    commit: pipe(englishSource.commit, Str.slice(COMMIT_START, SHORT_COMMIT)),
    retrieved: englishSource.retrievedAt,
    license: englishSource.license,
  });

const accuracyDrop = ({ english, japanese }: EnglishRow): number =>
  japanese.accuracy - english.accuracy;
const pairDrop = ({ english, japanese }: EnglishRow): number =>
  japanese.pairAccuracy - english.pairAccuracy;

const columns = (): readonly TableColumn<EnglishRow>[] => [
  {
    id: "english-accuracy",
    header: messages.text("englishAccuracy"),
    sortValue: ({ english }) => english.accuracy,
    display: ({ english }) => percent(english.accuracy),
  },
  {
    id: "japanese-accuracy",
    header: messages.text("japaneseAccuracy"),
    sortValue: ({ japanese }) => japanese.accuracy,
    display: ({ japanese }) => percent(japanese.accuracy),
  },
  {
    id: "accuracy-drop",
    header: messages.text("gap"),
    sortValue: accuracyDrop,
    display: (row) => gap(accuracyDrop(row)),
  },
  {
    id: "english-pairs",
    header: messages.text("englishPairAccuracy"),
    sortValue: ({ english }) => english.pairAccuracy,
    display: ({ english }) => percent(english.pairAccuracy),
  },
  {
    id: "japanese-pairs",
    header: messages.text("japanesePairAccuracy"),
    sortValue: ({ japanese }) => japanese.pairAccuracy,
    display: ({ japanese }) => percent(japanese.pairAccuracy),
  },
  {
    id: "pair-drop",
    header: messages.text("gap"),
    sortValue: pairDrop,
    display: (row) => gap(pairDrop(row)),
  },
];

/** @stability experimental */
export const EnglishSection = <Msg>({
  html,
  controls,
}: Readonly<{ html: Html.H<Msg>; controls: PageControls<Msg> }>): HtmlElement<Msg, "section"> =>
  Section({
    html,
    id: "english",
    title: messages.text("englishTitle"),
    children: [
      SortableTable({
        html,
        ...sortingOf({ controls, id: TABLE_ID }),
        caption: messages.text("englishCaption"),
        label: messages.text("model"),
        rows: englishRows,
        keyOf: ({ model }) => model.model,
        labelOf: ({ model }) => verbatim(model.label),
        tintOf: ({ model }) => tintOf(model.model),
        columns: columns(),
      }),
      NoteList({ html, notes: notes() }),
      Text(
        Link(html, {
          href: `${englishSource.url}/tree/${englishSource.commit}`,
          tone: Tone.primary,
        }),
        { size: "sm" },
      ).children(Icon(html, { node: ExternalLink }), sourceLabel()),
    ],
  });
