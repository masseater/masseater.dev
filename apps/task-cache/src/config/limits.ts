import { Context } from "effect";

/** @hime5 task-cache.limits.kib */
const KIB = 1024;

/** @hime5 task-cache.limits.mib */
const MIB = KIB * KIB;

/** @hime5 task-cache.limits.gib */
const GIB = MIB * KIB;

/** @hime5 task-cache.limits.request-mib */
const REQUEST_MIB = 32;

/** @hime5 task-cache.limits.inline-value-kib */
const INLINE_VALUE_KIB = 256;

/** @hime5 task-cache.limits.response-mib */
const RESPONSE_MIB = 8;

/** @hime5 task-cache.limits.object-gib */
const OBJECT_GIB = 20;

/** @hime5 task-cache.limits.inline-gib */
const INLINE_GIB = 2;

/** @hime5 task-cache.limits.seconds-per-day */
export const SECONDS_PER_DAY = 86_400;

/** @hime5 task-cache.limits.limit-values */
export interface LimitValues {
  readonly requestBytes: number;
  readonly inlineValueBytes: number;
  readonly responseBytes: number;
  readonly entriesPerKey: number;
  readonly objectBytes: number;
  readonly inlineBytes: number;
  readonly retentionDays: number;
  readonly uploadsPerDay: number;
  readonly objectReadsPerDay: number;
  readonly requestsPerDay: number;
  readonly requestsPerMinute: number;
}

/** @hime5 task-cache.limits.limits */
export const LIMITS: LimitValues = {
  requestBytes: REQUEST_MIB * MIB,
  inlineValueBytes: INLINE_VALUE_KIB * KIB,
  responseBytes: RESPONSE_MIB * MIB,
  entriesPerKey: 8,
  objectBytes: OBJECT_GIB * GIB,
  inlineBytes: INLINE_GIB * GIB,
  retentionDays: 7,
  uploadsPerDay: 30_000,
  objectReadsPerDay: 300_000,
  requestsPerDay: 220_000,
  requestsPerMinute: 1200,
};

/** @hime5 task-cache.config.limits.limits */
export const Limits = Context.Reference<LimitValues>("task-cache/Limits", {
  defaultValue: () => LIMITS,
});
