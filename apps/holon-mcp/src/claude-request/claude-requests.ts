import { failedAt } from "@masseater.dev/mcp-tool-call";
import type { drizzleD1Layer } from "@r_masseater/tarnivel";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  isNull,
  lte,
  max,
  notInArray,
  or,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import { Array as Arr, Clock, Context, Effect, Option, Order, pipe } from "effect";

import { claudeRequests } from "./claude-requests.table.ts";

type D1Drizzle = Context.Service.Shape<Parameters<typeof drizzleD1Layer<never>>[0]>;

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

export type ClaudeRequest = typeof claudeRequests.$inferSelect;

/** @hime5 holon-mcp.claude-requests.declared-caller */
export type DeclaredCaller = Readonly<{ client: string; from: string }>;

/** @hime5 holon-mcp.claude-requests.new-request */
export type NewRequest = Readonly<{
  text: string;
  sender: string;
  declared: Option.Option<DeclaredCaller>;
  project: Option.Option<string>;
  scheduleId: Option.Option<string>;
  slot: Option.Option<number>;
}>;

/** @hime5 holon-mcp.claude-requests.reply */
export type Reply = Readonly<{ id: number; reply: string; threadUrl?: string }>;

export class RequestsDb extends Context.Service<RequestsDb, D1Drizzle>()(
  "holon-mcp/claude-request/claude-requests/RequestsDb",
) {}

/** @hime5 holon-mcp.claude-requests.page-size */
const PAGE_SIZE = 50;

/** @hime5 holon-mcp.claude-requests.none-queued */
const NONE_QUEUED = 0;

const failed = failedAt("claude-requests");

const queryFailed = ({ message }: EffectDrizzleQueryError): UpstreamFailed => failed(message);

export const query = Effect.fn(function* query<Row>(
  run: (db: D1Drizzle["db"]) => Effect.Effect<Row, EffectDrizzleQueryError>,
) {
  const { db } = yield* RequestsDb;
  return yield* run(db).pipe(Effect.mapError(queryFailed));
});

const projectIs = (project: Option.Option<string>): SQL =>
  Option.match(project, {
    onNone: () => isNull(claudeRequests.project),
    onSome: (name) => eq(claudeRequests.project, name),
  });

const rowOf = (request: NewRequest, createdAt: number): typeof claudeRequests.$inferInsert => ({
  text: request.text,
  sender: request.sender,
  client: request.declared.pipe(
    Option.map(({ client }) => client),
    Option.getOrNull,
  ),
  declaredFrom: request.declared.pipe(
    Option.map(({ from }) => from),
    Option.getOrNull,
  ),
  createdAt,
  project: Option.getOrNull(request.project),
  scheduleId: Option.getOrNull(request.scheduleId),
  slot: Option.getOrNull(request.slot),
});

export const enqueue = Effect.fn(function* enqueue(request: NewRequest) {
  const createdAt = yield* Clock.currentTimeMillis;
  const rows = yield* query((db) =>
    db
      .insert(claudeRequests)
      .values(rowOf(request, createdAt))
      .returning({ id: claudeRequests.id }),
  );
  return yield* Effect.fromOption(Arr.head(rows)).pipe(
    Effect.mapError(() => failed("insert returned no row")),
  );
});

/** @hime5 holon-mcp.claude-requests.superseded */
const SUPERSEDED = "後の回にまとめた";

/** @hime5 holon-mcp.claude-requests.untaken-slot */
const untakenSlot = and(isNull(claudeRequests.takenAt), isNotNull(claudeRequests.scheduleId));

const staleSlots = (db: D1Drizzle["db"]): SQL | undefined => {
  const newest = db
    .select({ id: max(claudeRequests.id) })
    .from(claudeRequests)
    .where(untakenSlot)
    .groupBy(claudeRequests.scheduleId);
  return and(untakenSlot, notInArray(claudeRequests.id, newest));
};

const insertSlots =
  (closedAt: number) =>
  (
    rows: Arr.NonEmptyReadonlyArray<typeof claudeRequests.$inferInsert>,
  ): Effect.Effect<number, UpstreamFailed, RequestsDb> =>
    Effect.gen(function* slotsInserted() {
      const { db, atomically } = yield* RequestsDb;
      const results = yield* atomically([
        db.insert(claudeRequests).values(Arr.copy(rows)).onConflictDoNothing().returning({
          id: claudeRequests.id,
        }),
        db
          .update(claudeRequests)
          .set({ takenAt: closedAt, repliedAt: closedAt, reply: SUPERSEDED })
          .where(staleSlots(db)),
      ]).pipe(Effect.mapError(queryFailed));
      return Arr.headNonEmpty(results).length;
    });

export const enqueueSlots = Effect.fn(function* enqueueSlots(requests: readonly NewRequest[]) {
  const createdAt = yield* Clock.currentTimeMillis;
  const rows = pipe(
    requests,
    Arr.map((request) => rowOf(request, createdAt)),
  );
  return yield* Arr.match(rows, {
    onEmpty: () => Effect.succeed(NONE_QUEUED),
    onNonEmpty: insertSlots(createdAt),
  });
});

export const take = (
  project: Option.Option<string>,
): Effect.Effect<readonly ClaudeRequest[], UpstreamFailed, RequestsDb> =>
  Clock.currentTimeMillis.pipe(
    Effect.flatMap((takenAt) =>
      query((db) =>
        db
          .update(claudeRequests)
          .set({ takenAt })
          .where(and(isNull(claudeRequests.takenAt), projectIs(project)))
          .returning(),
      ),
    ),
    Effect.map(Arr.sortWith((request: ClaudeRequest) => request.id, Order.Number)),
  );

export const answer = Effect.fn(function* answer({ id, reply, threadUrl }: Reply) {
  const repliedAt = yield* Clock.currentTimeMillis;
  const rows = yield* query((db) =>
    db
      .update(claudeRequests)
      .set({ reply, repliedAt, threadUrl })
      .where(eq(claudeRequests.id, id))
      .returning({ id: claudeRequests.id }),
  );
  return { id, replied: Arr.isArrayNonEmpty(rows) };
});

const dueAfter = (rewakeBefore: number): SQL | undefined => {
  const lastWoken = max(claudeRequests.wokenAt);
  const lastTaken = max(claudeRequests.takenAt);
  const untaken = gt(count(claudeRequests.id), count(claudeRequests.takenAt));
  const quiet = or(isNull(lastWoken), lte(lastWoken, rewakeBefore), gte(lastTaken, lastWoken));
  return and(untaken, quiet);
};

const projectOf = ({ project }: Readonly<{ project: string | null }>): Option.Option<string> =>
  Option.fromNullishOr(project);

const dueWhere = (
  where: Option.Option<SQL>,
  rewakeBefore: number,
): Effect.Effect<readonly Option.Option<string>[], UpstreamFailed, RequestsDb> =>
  query((db) =>
    db
      .select({ project: claudeRequests.project })
      .from(claudeRequests)
      .where(Option.getOrUndefined(where))
      .groupBy(claudeRequests.project)
      .having(dueAfter(rewakeBefore)),
  ).pipe(Effect.map(Arr.map(projectOf)));

export const dueProjects = (
  rewakeBefore: number,
): Effect.Effect<readonly Option.Option<string>[], UpstreamFailed, RequestsDb> =>
  dueWhere(Option.none(), rewakeBefore);

export const isDue = ({
  project,
  rewakeBefore,
}: Readonly<{ project: Option.Option<string>; rewakeBefore: number }>): Effect.Effect<
  boolean,
  UpstreamFailed,
  RequestsDb
> =>
  dueWhere(project.pipe(projectIs, Option.some), rewakeBefore).pipe(
    Effect.map(Arr.isReadonlyArrayNonEmpty),
  );

export const markWoken = Effect.fn(function* markWoken(project: Option.Option<string>) {
  const wokenAt = yield* Clock.currentTimeMillis;
  yield* query((db) =>
    db
      .update(claudeRequests)
      .set({ wokenAt })
      .where(and(isNull(claudeRequests.takenAt), projectIs(project))),
  );
});

/** @hime5 holon-mcp.claude-requests.requests */
export type Requests = Effect.Effect<readonly ClaudeRequest[], UpstreamFailed, RequestsDb>;

const scheduleIs = (schedule: Option.Option<string>): SQL | undefined =>
  schedule.pipe(
    Option.map((id) => eq(claudeRequests.scheduleId, id)),
    Option.getOrUndefined,
  );

const latest = (schedule: Option.Option<string>): Requests =>
  query((db) =>
    db
      .select()
      .from(claudeRequests)
      .where(scheduleIs(schedule))
      .orderBy(desc(claudeRequests.id))
      .limit(PAGE_SIZE),
  );

const after =
  (schedule: Option.Option<string>) =>
  (id: number): Requests => {
    const newer = and(gt(claudeRequests.id, id), scheduleIs(schedule));
    return query((db) =>
      db
        .select()
        .from(claudeRequests)
        .where(newer)
        .orderBy(asc(claudeRequests.id))
        .limit(PAGE_SIZE),
    );
  };

export const listed = ({
  from,
  schedule,
}: Readonly<{
  from: Option.Option<number>;
  schedule: Option.Option<string>;
}>): Requests => Option.match(from, { onNone: () => latest(schedule), onSome: after(schedule) });

const fromSchedule = (request: ClaudeRequest): boolean => request.scheduleId !== null;

/** @hime5 holon-mcp.claude-requests.last-runs */
export const lastRuns: Requests = query((db) => {
  const newest = db
    .select({ id: max(claudeRequests.id) })
    .from(claudeRequests)
    .groupBy(claudeRequests.scheduleId);
  return db.select().from(claudeRequests).where(inArray(claudeRequests.id, newest));
}).pipe(Effect.map(Arr.filter(fromSchedule)));
