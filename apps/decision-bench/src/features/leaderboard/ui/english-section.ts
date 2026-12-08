import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { percent } from "bench-summary/schema";
import { String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { CircleAlert, ExternalLink, FlaskConical, Languages, Server, Sigma } from "lucide";

import { colorOf, englishRows, englishSource, gap } from "#/shared/benchmark/index.ts";
import type { EnglishRow } from "#/shared/benchmark/index.ts";
import { sortingOf } from "#/shared/page-shell/index.ts";
import type { PageControls } from "#/shared/page-shell/index.ts";
import { SortableTable } from "#/shared/sort-table/index.ts";
import type { TableColumn } from "#/shared/sort-table/index.ts";
import { NoteList, Section } from "#/shared/ui/index.ts";
import type { Note } from "#/shared/ui/index.ts";

/** @hime5 decision-bench.english-section.commit-start */
const COMMIT_START = 0;

/** @hime5 decision-bench.english-section.short-commit */
const SHORT_COMMIT = 7;

/** @hime5 decision-bench.english-section.caption */
const CAPTION = "英語（DecideBench）と日本語（業務ルール判定）の正解率";

/** @hime5 decision-bench.english-section.label */
const LABEL = "モデル";

/** @hime5 decision-bench.english-section.table-id */
const TABLE_ID = "english";

/** @hime5 decision-bench.english-section.notes */
const NOTES: readonly Note[] = [
  {
    icon: Languages,
    text: "英語は DecideBench の Choice 400 問（200 対）、日本語は業務ルール判定の Noul 500 問。どちらも 1 か所だけ違う事例の対で、対の正解率は両方に正解した割合",
  },
  {
    icon: CircleAlert,
    text: "言語のほかに問題の中身も形式も違うので、差のすべてが言語によるものとは言えない",
  },
  {
    icon: FlaskConical,
    text: "DecideBench は選択肢ごとに解いた例を 1 つずつ見せる。JEV と GPT-6 Luna は例なしでも正解率がほぼ変わらない（DecideBench の zero-shot 列）",
  },
  {
    icon: Server,
    text: "DecideBench の Kev-4B は自前ホスト、JEV と Clef は AI Space 経由。このベンチはすべて OpenRouter 経由",
  },
  {
    icon: Sigma,
    text: "差は日本語から英語を引いたポイント。英語の値は DecideBench の結果ファイルから計算し直し、README の表と一致することを確かめた",
  },
];

/** @hime5 decision-bench.english-section.source-label */
const sourceLabel = `${englishSource.name}（${pipe(englishSource.commit, Str.slice(COMMIT_START, SHORT_COMMIT))}、${englishSource.retrievedAt} 取得、${englishSource.license}）`;

const accuracyDrop = ({ english, japanese }: EnglishRow): number =>
  japanese.accuracy - english.accuracy;
const pairDrop = ({ english, japanese }: EnglishRow): number =>
  japanese.pairAccuracy - english.pairAccuracy;

/** @hime5 decision-bench.english-section.columns */
const COLUMNS: readonly TableColumn<EnglishRow>[] = [
  {
    id: "english-accuracy",
    header: "英語 正解率",
    sortValue: ({ english }) => english.accuracy,
    display: ({ english }) => percent(english.accuracy),
  },
  {
    id: "japanese-accuracy",
    header: "日本語 正解率",
    sortValue: ({ japanese }) => japanese.accuracy,
    display: ({ japanese }) => percent(japanese.accuracy),
  },
  {
    id: "accuracy-drop",
    header: "差",
    sortValue: accuracyDrop,
    display: (row) => gap(accuracyDrop(row)),
  },
  {
    id: "english-pairs",
    header: "英語 対の正解率",
    sortValue: ({ english }) => english.pairAccuracy,
    display: ({ english }) => percent(english.pairAccuracy),
  },
  {
    id: "japanese-pairs",
    header: "日本語 対の正解率",
    sortValue: ({ japanese }) => japanese.pairAccuracy,
    display: ({ japanese }) => percent(japanese.pairAccuracy),
  },
  {
    id: "pair-drop",
    header: "差",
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
    title: "英語との比較（参考）",
    children: [
      SortableTable({
        html,
        ...sortingOf({ controls, id: TABLE_ID }),
        caption: CAPTION,
        label: LABEL,
        rows: englishRows,
        keyOf: ({ model }) => model.model,
        labelOf: ({ model }) => model.label,
        colorOf: ({ model }) => colorOf(model.model),
        columns: COLUMNS,
      }),
      NoteList({ html, notes: NOTES }),
      html.a
        .class("text-primary flex items-center gap-2 text-sm underline")
        .attr("href", `${englishSource.url}/tree/${englishSource.commit}`)
        .children(Icon({ html, node: ExternalLink }), sourceLabel),
    ],
  });
