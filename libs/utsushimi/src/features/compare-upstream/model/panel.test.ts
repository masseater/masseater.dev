import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, String as Str, pipe } from "effect";

import { MODEL_NAMES } from "#/shared/config/index.ts";

import { Panels, Steps } from "./panel-probe.test.support.ts";
import type { Step } from "./panel-probe.test.support.ts";

const TIMEOUT_MS = 120_000;
const ALL_OPEN = "open=prefs,author,manual,tune,physics,eye,export";
const PORT = "/src/features/compare-upstream/ui/port.test.html";
const SERVER_WINDOW = "起動した黒い窓（サーバー）は、開いたままにします。";
const FIRST = 0;
const THIRD = 2;
const LIMIT = 30;
const OPEN = 1.3;
const TASTE = 1.5;
const TUNE = 0.9;

interface Scenario {
  readonly id: string;
  readonly query: string;
  readonly steps: readonly Step[];
  readonly touched: boolean;
}

const SCENARIOS: readonly Scenario[] = [
  { id: "closed", query: "sim=2", steps: [], touched: false },
  { id: "open", query: `exp=通常&${ALL_OPEN}`, steps: [], touched: false },
  {
    id: "touched",
    query: `sim=2&${ALL_OPEN}`,
    steps: [
      Steps.click('#presets button[data-i="2"]', FIRST),
      Steps.slide("#p_limits input[type=range]", LIMIT),
      Steps.click("#dirs button", THIRD),
      Steps.click("#vowelrow button", FIRST),
      Steps.slide("#vowels input[type=range]", OPEN),
      Steps.slide("#physuserbox input[type=range]", TASTE),
      Steps.slide("#tune input[type=range]", TUNE),
      Steps.click("#exprs .favs button", THIRD),
      Steps.click("#exprtoggle", FIRST),
      Steps.click('#bgs button[data-bg="green"]', FIRST),
      Steps.click("#hair", FIRST),
      Steps.click('.sec[data-sec="eye"] > .sechead', FIRST),
      Steps.click("#obsurl", FIRST),
    ],
    touched: true,
  },
];

const CASES = pipe(
  MODEL_NAMES,
  Arr.flatMap((model) =>
    pipe(
      SCENARIOS,
      Arr.map((scenario) => ({ model, scenario })),
    ),
  ),
);

describe("the control panel against upstream", () => {
  it.live.each(CASES)(
    "shows the $scenario.id panel for $model like upstream",
    ({ model, scenario }) =>
      Effect.gen(function* compare() {
        const query = `model=${model}&${scenario.query}`;
        const upstream = yield* Panels.shoot(`/upstream/index.html?${query}`, scenario.steps);
        const port = yield* Panels.shoot(`${PORT}?${query}&assets=/upstream/`, scenario.steps);

        expect(port.nodes).toStrictEqual(upstream.nodes);
        expect(port.message).toBe(pipe(upstream.message, Str.replace(SERVER_WINDOW, "")));
        expect(port.body).toStrictEqual(upstream.body);
        expect(port.storage).toStrictEqual(upstream.storage);
        expect(port.obs).toStrictEqual(upstream.obs);
        expect(Arr.isReadonlyArrayNonEmpty(upstream.storage)).toBe(scenario.touched);
        expect(Arr.isReadonlyArrayNonEmpty(upstream.obs)).toBe(scenario.touched);
      }),
    TIMEOUT_MS,
  );
});
