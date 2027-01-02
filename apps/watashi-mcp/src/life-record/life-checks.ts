import { Array as Arr, Effect, Option, Result, Schema, pipe } from "effect";

import { InvalidRecord } from "#/api/index.ts";
import type { LifeRecordName } from "#/db/index.ts";
import {
  EventKindBody,
  LifeEventBody,
  MediaItemBody,
  MetricDefinitionBody,
  MetricGoalBody,
  OwnerReflectionBody,
  ProfileFactBody,
  TodoBody,
} from "#/life-record/life-body.ts";

import { checkMediaIds } from "./life-media-ids.ts";
import { isLifeRecord, normalizeTimes, parseRef } from "./life-record.ts";
import type { Body, Normalized } from "./life-record.ts";
import type { IdKey } from "./life-store.server.ts";
import type { Notice } from "./life-vocabulary.server.ts";

/** @hime5 watashi-mcp.life-record.life-checks.item-notices */
export type ItemNotices = Readonly<{ ref: string; notices: readonly Notice[] }>;

/** @hime5 watashi-mcp.life-record.life-checks.validate */
type Validate = (input: unknown) => Effect.Effect<Body, Schema.SchemaError>;

/** @hime5 watashi-mcp.life-checks.strict */
const STRICT = { onExcessProperty: "error" } as const;

/** @hime5 watashi-mcp.life-checks.validators */
const VALIDATORS: Readonly<Record<LifeRecordName, Validate>> = {
  life_event: Schema.decodeUnknownEffect(LifeEventBody, STRICT),
  media_item: Schema.decodeUnknownEffect(MediaItemBody, STRICT),
  profile_fact: Schema.decodeUnknownEffect(ProfileFactBody, STRICT),
  metric_goal: Schema.decodeUnknownEffect(MetricGoalBody, STRICT),
  owner_reflection: Schema.decodeUnknownEffect(OwnerReflectionBody, STRICT),
  todo: Schema.decodeUnknownEffect(TodoBody, STRICT),
  event_kind: Schema.decodeUnknownEffect(EventKindBody, STRICT),
  metric_definition: Schema.decodeUnknownEffect(MetricDefinitionBody, STRICT),
};

export const invalid = (message: string): InvalidRecord => InvalidRecord.make({ message });

const accept = (body: Body): Effect.Effect<Body, InvalidRecord> => Effect.succeed(body);

/** @hime5 watashi-mcp.life-checks.extra-checks */
const EXTRA_CHECKS: Readonly<
  Record<LifeRecordName, (body: Body) => Effect.Effect<Body, InvalidRecord>>
> = {
  life_event: accept,
  media_item: checkMediaIds(invalid),
  profile_fact: accept,
  metric_goal: accept,
  owner_reflection: accept,
  todo: accept,
  event_kind: accept,
  metric_definition: accept,
};

export const normalize =
  (record: LifeRecordName) =>
  (body: Body): Effect.Effect<Normalized, InvalidRecord> =>
    pipe(normalizeTimes(record)(body), Result.mapError(invalid), Effect.fromResult);

export const validateBody =
  (record: LifeRecordName) =>
  (body: Body): Effect.Effect<Body, InvalidRecord> =>
    VALIDATORS[record](body).pipe(
      Effect.mapError((failure) => invalid(`${record} is not valid: ${failure.message}`)),
      Effect.flatMap(EXTRA_CHECKS[record]),
    );

export const assumedNotices =
  (ref: string) =>
  (assumed: readonly string[]): readonly Notice[] =>
    Arr.match(assumed, {
      onEmpty: () => [],
      onNonEmpty: (fields) => [
        {
          type: "assumed_time_zone",
          ref,
          fields,
          note: "The time had no zone, so it was read as Asia/Tokyo.",
        },
      ],
    });

export const lifeKeyOf = (ref: string): Effect.Effect<IdKey, InvalidRecord> =>
  pipe(
    parseRef(ref),
    Option.flatMap((parsed) =>
      pipe(
        Option.liftPredicate(parsed.record, isLifeRecord),
        Option.map((record): IdKey => ({ record, id: parsed.id })),
      ),
    ),
    Effect.fromOption,
    Effect.mapError(() =>
      invalid(`${ref} is not a life record. Change work memos (memory:N) with memory_write.`),
    ),
  );
