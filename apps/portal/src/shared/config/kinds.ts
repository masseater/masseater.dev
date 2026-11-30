import { Schema } from "effect";

export const ACTIVITY_KINDS = ["record", "memo", "conversation", "transaction", "slide"] as const;

export const FLOW_VIEWS = ["detail", "summary"] as const;

export const MonthSchema = Schema.String.check(Schema.isPattern(/^\d{4}-(?:0[1-9]|1[0-2])$/u));
