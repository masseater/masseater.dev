import { Schema } from "effect";

/** @hime5 portal.kinds.activity-kinds-by-name */
export const ACTIVITY_KIND = {
  record: "record",
  memo: "memo",
  conversation: "conversation",
  transaction: "transaction",
  slide: "slide",
} as const;

export const ACTIVITY_KINDS = [
  ACTIVITY_KIND.record,
  ACTIVITY_KIND.memo,
  ACTIVITY_KIND.conversation,
  ACTIVITY_KIND.transaction,
  ACTIVITY_KIND.slide,
] as const;

/** @hime5 portal.kinds.flow-views */
export const FLOW_VIEW = { detail: "detail", summary: "summary" } as const;

export const FLOW_VIEWS = [FLOW_VIEW.detail, FLOW_VIEW.summary] as const;

/** @hime5 portal.config.kinds.month-schema */
export const MonthSchema = Schema.String.check(Schema.isPattern(/^\d{4}-(?:0[1-9]|1[0-2])$/u));
