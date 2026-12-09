import { KindSchema, PeriodSchema, SortSchema } from "#/config/index.ts";
import type { Choices } from "#/ui/index.ts";

import type { KindValue, PeriodValue, SortValue } from "./search.ts";

/** @hime5 nimado.labels.sort-labels */
export const SORT_LABELS: Choices<SortValue> = [
  [SortSchema.enums.youtube, "YouTube"],
  [SortSchema.enums.nico, "ニコニコ"],
  [SortSchema.enums.youtubeLead, "YouTube が多い"],
  [SortSchema.enums.nicoLead, "ニコニコが多い"],
];

/** @hime5 nimado.labels.period-labels */
export const PERIOD_LABELS: Choices<PeriodValue> = [
  [PeriodSchema.enums.all, "累計"],
  [PeriodSchema.enums.one, "1 日"],
  [PeriodSchema.enums.seven, "7 日"],
  [PeriodSchema.enums.thirty, "30 日"],
  [PeriodSchema.enums.custom, "期間指定"],
];

/** @hime5 nimado.labels.kind-labels */
export const KIND_LABELS: Choices<KindValue> = [
  [KindSchema.enums.original, "オリジナル"],
  [KindSchema.enums.all, "カバーも含む"],
];

/** @hime5 nimado.labels.text */
export const TEXT = {
  title: "nimado",
  description: "ボカロ曲のニコニコ動画と YouTube の再生数を並べて比べる",
  about: "このサイトについて",
  sort: "並び順",
  period: "期間",
  kind: "種類",
  search: "曲名・作者",
  from: "から",
  to: "まで",
  rank: "#",
  song: "曲",
  nico: "ニコニコ",
  youtube: "YouTube",
  gap: "差",
  vocadb: "VocaDB",
  previous: "前へ",
  next: "次へ",
  loading: "読み込み中",
  failed: "データを読み込めませんでした",
  short: "この期間のデータはまだない",
  empty: "該当なし",
  asOf: "時点",
  notFound: "ページが見つからない",
  backToRanking: "ランキングに戻る",
} as const;
