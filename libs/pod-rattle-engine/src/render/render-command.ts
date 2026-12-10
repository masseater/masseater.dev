import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Effect, FileSystem, Schema, pipe } from "effect";
import type { PlatformError } from "effect/PlatformError";

import { createEngine } from "#engine";
import type { Engine } from "#engine";

/** @hime5 pod-rattle-engine.render-command.block */
const BLOCK = 128;

/** @hime5 pod-rattle-engine.render-command.channels */
const CHANNELS = 2;

/** @hime5 pod-rattle-engine.render-command.right */
const RIGHT = 1;

/** @hime5 pod-rattle-engine.render-command.silence */
const SILENCE = 0;

/** @hime5 pod-rattle-engine.render-command.step */
const STEP = 1;

/** @hime5 pod-rattle-engine.render-command.scenarios */
const SCENARIOS = "scenarios.json";

/** @hime5 pod-rattle-engine.render-command.output-dir */
const OUTPUT_DIR = "reference";

/** @hime5 pod-rattle-engine.render-command.event-schema */
const Event = Schema.StructWithRest(Schema.Struct({ at: Schema.Finite, type: Schema.String }), [
  Schema.Record(Schema.String, Schema.Unknown),
]);

/** @hime5 pod-rattle-engine.render-command.scenario-schema */
const ScenarioSchema = Schema.Struct({
  name: Schema.String,
  sampleRate: Schema.Finite,
  seconds: Schema.Finite,
  params: Schema.Record(Schema.String, Schema.Finite),
  auto: Schema.Record(Schema.String, Schema.Unknown),
  events: Schema.Array(Event),
});

type Scenario = typeof ScenarioSchema.Type;

const decodeScenarios = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Array(ScenarioSchema)),
);

/** @hime5 pod-rattle-engine.render-command.scheduled */
type Scheduled = Readonly<{ event: Scenario["events"][number]; sample: number }>;

/** @hime5 pod-rattle-engine.render-command.audio-block */
type Block = Readonly<{
  out: Float64Array;
  left: Float64Array;
  right: Float64Array;
  pos: number;
  length: number;
}>;

const interleave = ({ out, left, right, pos, length }: Block): void => {
  for (let index = 0; index < length; index += STEP) {
    out[(pos + index) * CHANNELS] = left[index] ?? SILENCE;
    out[(pos + index) * CHANNELS + RIGHT] = right[index] ?? SILENCE;
  }
};

const scheduleOf = (scenario: Scenario): readonly Scheduled[] =>
  pipe(
    scenario.events,
    Arr.map((event) => ({ event, sample: Math.round(event.at * scenario.sampleRate) })),
  );

const dispatch = (engine: Engine, schedule: readonly Scheduled[], pos: number): void => {
  for (const { event, sample } of schedule) {
    if (sample >= pos && sample < pos + BLOCK) {
      engine.msg(event);
    }
  }
};

const render = (scenario: Scenario): Float64Array => {
  const engine = createEngine(scenario.sampleRate, {
    audio: true,
    params: scenario.params,
    auto: scenario.auto,
  });
  const total = Math.round(scenario.sampleRate * scenario.seconds);
  const block = {
    out: new Float64Array(total * CHANNELS),
    left: new Float64Array(BLOCK),
    right: new Float64Array(BLOCK),
  };
  const schedule = scheduleOf(scenario);
  for (let pos = 0; pos < total; pos += BLOCK) {
    dispatch(engine, schedule, pos);
    const length = Math.min(BLOCK, total - pos);
    engine.run(block.left, block.right, length);
    interleave({ ...block, pos, length });
  }
  return block.out;
};

const write =
  (fileSystem: FileSystem.FileSystem) =>
  (scenario: Scenario): Effect.Effect<void, PlatformError> =>
    fileSystem.writeFile(
      `${OUTPUT_DIR}/${scenario.name}.f64`,
      new Uint8Array(render(scenario).buffer),
    );

/** @hime5 pod-rattle-engine.render-command.program */
const program = Effect.gen(function* renderReference() {
  const fileSystem = yield* FileSystem.FileSystem;
  const text = yield* fileSystem.readFileString(SCENARIOS);
  const scenarios = yield* decodeScenarios(text);
  yield* fileSystem.makeDirectory(OUTPUT_DIR, { recursive: true });
  yield* Effect.forEach(scenarios, write(fileSystem), { concurrency: 1, discard: true });
});

export const runRender = (): void => {
  program.pipe(
    Effect.withSpan("pod-rattle-engine.parity.render"),
    runMain("pod-rattle-engine-render"),
  );
};
