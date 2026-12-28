import { beforeEach, expect, it } from "@effect/vitest";
import { authInfoOf } from "@masseater.dev/mcp-tool-call";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { makeD1 } from "@r_masseater/kelvorin";
import {
  Array as Arr,
  Cron,
  DateTime,
  Effect,
  Option,
  Schema,
  String as Str,
  pipe,
  Boolean as Bool,
} from "effect";
import { TestClock } from "effect/testing";

import { provideRequests } from "#/claude-request/index.ts";
import type { Services, RequestBindings } from "#/claude-request/index.ts";
import { Schedules } from "#/config/index.ts";
import type { ScheduleDefinition } from "#/config/index.ts";
import { dispatchSchedules, scheduleDetail, scheduleViews } from "#/run-schedules/index.ts";

import { holonServer } from "./tools.ts";

/** @hime5 holon-mcp.mcp.tools.schedules.test.migrations */
const MIGRATIONS = new URL("../../migrations/", import.meta.url).href;

/** @hime5 holon-mcp.mcp.tools.schedules.test.d1 */
const d1 = makeD1({
  migrations: MIGRATIONS,
  tables: ["claude_requests"],
});

/** @hime5 holon-mcp.mcp.tools.schedules.test.wakes */
const wakes: {
  outcome: Exclude<Awaited<ReturnType<RequestBindings["CLAUDE_ROUTINE"]["fire"]>>, "waiting">;
  count: number;
  projects: (string | undefined)[];
} = {
  outcome: "fired",
  count: 0,
  projects: [],
};

/** @hime5 holon-mcp.mcp.tools.schedules.test.routine */
const routine: RequestBindings["CLAUDE_ROUTINE"] = {
  fire: (project) => {
    wakes.count += 1;
    wakes.projects.push(project);
    return Promise.resolve(wakes.outcome);
  },
  register: () => Promise.resolve(true),
  unregister: () => Promise.resolve(true),
};

/** @hime5 holon-mcp.mcp.tools.schedules.test.bindings */
const bindings: Effect.Effect<RequestBindings> = d1.database.pipe(
  Effect.map((database) => ({ CLAUDE_REQUESTS: database, CLAUDE_ROUTINE: routine })),
);

const { resetDatabase } = d1;

/** @hime5 holon-mcp.mcp.tools.schedules.test.args */
type Args = Readonly<Record<string, unknown>>;

/** @hime5 holon-mcp.mcp.tools.schedules.test.called */
type Called = Readonly<{ isError: boolean; text: string }>;

/** @hime5 holon-mcp.mcp.tools.schedules.test.owner */
const OWNER = "owner@example.com";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const mcpRequest = (body: string): Request =>
  new Request("https://holon.masseater.dev/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body,
  });

/** @hime5 holon-mcp.mcp.tools.schedules.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.String })),
  isError: Schema.optionalKey(Schema.Boolean),
});

const decodeResult = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Struct({ result: CallResult })),
);

/** @hime5 holon-mcp.mcp.tools.schedules.test.data-prefix */
const DATA_PREFIX = "data: ";

const dataLineOf = (line: string): Option.Option<string> => {
  if (!Str.startsWith(DATA_PREFIX)(line) || line.length === DATA_PREFIX.length) {
    return Option.none();
  }
  return Option.some(Str.slice(DATA_PREFIX.length)(line));
};

const payloadOf = (text: string): string =>
  pipe(
    text,
    Str.split("\n"),
    Arr.findFirst(dataLineOf),
    Option.getOrElse(() => text),
  );

const call =
  (client: string) =>
  (name: string) =>
  (args: Args): Effect.Effect<Called> =>
    Effect.gen(function* called() {
      const body = yield* encodeJson({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      });
      const found = yield* bindings;
      const response = yield* Effect.promise(() =>
        createMcpHandler(holonServer(found)).fetch(mcpRequest(body), {
          authInfo: authInfoOf({
            claims: { email: OWNER },
            headers: new Headers({ "x-forwarded-user-agent": client }),
          }),
        }),
      );
      const text = yield* Effect.promise(() => response.text());
      const { result } = yield* decodeResult(payloadOf(text));
      const joined = pipe(
        result.content,
        Arr.map((item) => item.text),
        Arr.join("\n"),
      );
      return { isError: result.isError ?? false, text: joined };
    }).pipe(Effect.orDie);

const decodeJson = Schema.decodeEffect(Schema.fromJsonString(Schema.Unknown));

const value =
  (client: string) =>
  (name: string) =>
  (args: Args): Effect.Effect<unknown> =>
    call(client)(name)(args).pipe(
      Effect.flatMap(({ isError, text }) =>
        Bool.match(isError, {
          onTrue: () => Effect.die(text),
          onFalse: () => decodeJson(text).pipe(Effect.orDie),
        }),
      ),
    );

const toolValue = (name: string): Effect.Effect<unknown> => value("claude-code")(name)({});

beforeEach(() => Effect.runPromise(resetDatabase));

const provided = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Services>,
): Effect.Effect<Value> =>
  bindings.pipe(
    Effect.flatMap((found) => effect.pipe(provideRequests(found))),
    Effect.orDie,
  );

/** @hime5 holon-mcp.tools.schedules.test.queued */
const Queued = Schema.Struct({
  scheduleId: Schema.NullOr(Schema.String),
  slot: Schema.NullOr(Schema.Int),
  sender: Schema.String,
  text: Schema.String,
});

const decodeQueued = Schema.decodeUnknownEffect(Schema.Struct({ requests: Schema.Array(Queued) }));

const queuedOf = (id: string): Effect.Effect<readonly (typeof Queued.Type)[]> =>
  toolValue("take_claude_requests").pipe(
    Effect.flatMap(decodeQueued),
    Effect.map(({ requests }) =>
      pipe(
        requests,
        Arr.filter(({ scheduleId }) => scheduleId === id),
      ),
    ),
    Effect.orDie,
  );

/** @hime5 holon-mcp.mcp.tools.schedules.test.minute */
const MINUTE = 60_000;

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check */
const DAILY_CHECK = "daily-check";

/** @hime5 holon-mcp.mcp.tools.schedules.test.tokyo-hour-of-daily-check */
const TOKYO_HOUR_OF_DAILY_CHECK = 14;

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check-definition */
const dailyCheck: ScheduleDefinition = {
  id: DAILY_CHECK,
  name: "点検",
  description: "毎日の点検",
  cron: "10 14 * * *",
  timezone: "Asia/Tokyo",
  prompt: "点検する。",
};

/** @hime5 holon-mcp.mcp.tools.schedules.test.schedules */
const schedules: readonly ScheduleDefinition[] = [
  dailyCheck,
  { ...dailyCheck, id: "weekly-check", cron: "54 9 * * 6", project: "other" },
];

const scheduled = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Services>,
): Effect.Effect<Value> => provided(effect.pipe(Effect.provideService(Schedules, schedules)));

const tokyoHourOf = (at: number): number =>
  DateTime.makeUnsafe(at).pipe(DateTime.setZoneNamedUnsafe("Asia/Tokyo"), DateTime.getPart("hour"));

/** @hime5 holon-mcp.mcp.tools.schedules.test.next-slot */
const nextSlot = Cron.next(Cron.parseUnsafe(dailyCheck.cron, dailyCheck.timezone)).getTime();

it.effect("一覧は定義をそのまま返し、すべての定義が次の実行時刻を持つ", () =>
  Effect.gen(function* listed() {
    const found = yield* scheduled(scheduleViews);
    const idsOf = Arr.map(({ id }: Readonly<{ id: string }>) => id);

    expect(idsOf(found)).toStrictEqual(idsOf(schedules));
    expect(
      pipe(
        found,
        Arr.every(({ nextRun }) => nextRun !== null),
      ),
    ).toBe(true);
  }),
);

it.effect("次の実行時刻は、定義の時間帯で読んだ cron になる", () =>
  Effect.gen(function* zoned() {
    const found = yield* scheduled(scheduleViews);
    const next = pipe(
      found,
      Arr.findFirst(({ id }) => id === DAILY_CHECK),
      Option.flatMap(({ nextRun }) => Option.fromNullishOr(nextRun)),
      Option.map(tokyoHourOf),
      Option.getOrThrow,
    );

    expect(next).toBe(TOKYO_HOUR_OF_DAILY_CHECK);
  }),
);

const dispatchAt = (at: number): Effect.Effect<unknown> =>
  TestClock.setTime(at).pipe(Effect.andThen(scheduled(dispatchSchedules)));

it.effect("毎分の配りは、直近 10 分に時刻の来た枠を定義の指示文とともに渡す", () =>
  Effect.gen(function* dispatched() {
    yield* dispatchAt(nextSlot + MINUTE);
    const mine = yield* queuedOf(DAILY_CHECK);

    expect(mine).toMatchObject([{ scheduleId: DAILY_CHECK, slot: nextSlot, sender: "schedule" }]);
    expect(
      pipe(
        mine,
        Arr.every(({ text }) => Str.includes(dailyCheck.prompt)(text)),
      ),
    ).toBe(true);
  }),
);

const detailOf = (id: string): Effect.Effect<Effect.Success<ReturnType<typeof scheduleDetail>>> =>
  scheduled(scheduleDetail(id));

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check-times */
const DAILY_CHECK_TIMES = ["14:10"];

/** @hime5 holon-mcp.mcp.tools.schedules.test.upcoming */
const UPCOMING = 3;

it.effect("詳細は、1 日の実行時刻と次の 3 回と、これまでの実行の記録を返す", () =>
  Effect.gen(function* detailed() {
    yield* dispatchAt(nextSlot + MINUTE);
    const found = yield* detailOf(DAILY_CHECK);
    const view = Option.getOrThrow(found);

    expect(view.times).toStrictEqual(DAILY_CHECK_TIMES);
    expect(view.nextRuns).toHaveLength(UPCOMING);
    expect(view.runs).toMatchObject([{ slot: nextSlot }]);
    expect(view.lastRun).toMatchObject({ slot: nextSlot });
  }),
);

it.effect("無い定義の詳細は返さない", () =>
  Effect.gen(function* missing() {
    const found = yield* detailOf("nothing");

    expect(Option.isNone(found)).toBe(true);
  }),
);

it.effect("本番には定義が無く、一覧は空で、配るものも無い", () =>
  Effect.gen(function* empty() {
    yield* TestClock.setTime(nextSlot + MINUTE);
    yield* provided(dispatchSchedules);

    const listed = yield* toolValue("list_schedules");
    const queued = yield* queuedOf(DAILY_CHECK);

    expect(listed).toStrictEqual({ schedules: [] });
    expect(queued).toStrictEqual([]);
  }),
);
