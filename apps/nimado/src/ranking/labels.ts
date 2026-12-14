import { verbatim } from "@masseater.dev/plover";

import { KindSchema, PeriodSchema, SortSchema } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import type { Choices } from "#/ui/index.ts";

import type { KindValue, PeriodValue, SortValue } from "./search.ts";

/** @stability experimental */
export const sortLabels = (): Choices<SortValue> => [
  [SortSchema.enums.youtube, verbatim("YouTube")],
  [SortSchema.enums.nico, messages.text("sortNico")],
  [SortSchema.enums.youtubeLead, messages.text("sortYoutubeLead")],
  [SortSchema.enums.nicoLead, messages.text("sortNicoLead")],
];

/** @stability experimental */
export const periodLabels = (): Choices<PeriodValue> => [
  [PeriodSchema.enums.all, messages.text("periodAll")],
  [PeriodSchema.enums.one, messages.text("periodDays", { days: 1 })],
  [PeriodSchema.enums.seven, messages.text("periodDays", { days: 7 })],
  [PeriodSchema.enums.thirty, messages.text("periodDays", { days: 30 })],
  [PeriodSchema.enums.custom, messages.text("periodCustom")],
];

/** @stability experimental */
export const kindLabels = (): Choices<KindValue> => [
  [KindSchema.enums.original, messages.text("kindOriginal")],
  [KindSchema.enums.all, messages.text("kindAll")],
];

/** @hime5 nimado.labels.text */
export const TEXT = {
  title: "nimado",
  rank: "#",
  youtube: "YouTube",
  vocadb: "VocaDB",
} as const;
