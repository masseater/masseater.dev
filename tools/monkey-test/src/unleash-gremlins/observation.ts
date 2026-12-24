import { Array as Arr, String as Str, pipe } from "effect";

import { findingOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";

/** @hime5 monkey-test.observation.surface */
export type Surface = "page" | "desktop";

/** @hime5 monkey-test.observation.phase-by-name */
export const PHASE = { load: "load", monkey: "monkey" } as const;

const PHASES = [PHASE.load, PHASE.monkey] as const;

export type Phase = (typeof PHASES)[number];

/** @hime5 monkey-test.observation.observation */
export type Observation = Readonly<{
  phase: Phase;
  source: "error" | "server-error" | "missing" | "blocked";
  text: string;
}>;

/** @hime5 monkey-test.observation.resource-failure */
const RESOURCE_FAILURE = "Failed to load resource";

/** @hime5 monkey-test.observation.policy-failure */
const POLICY_FAILURE = "Content Security Policy directive";

/** @hime5 monkey-test.observation.site-faults */
const SITE_FAULTS: readonly Observation["source"][] = ["missing", "blocked"];

/** @hime5 monkey-test.observation.shape-length */
const SHAPE_LENGTH = 160;

export const isReportable = ({ text }: Observation): boolean =>
  !Str.startsWith(RESOURCE_FAILURE)(text) && !Str.includes(POLICY_FAILURE)(text);

const isPagesFault = ({ phase, source }: Observation): boolean =>
  phase === PHASE.monkey || Arr.contains(SITE_FAULTS, source);

const stripTokenQuery = (token: string): string => {
  if (URL.canParse(token)) {
    const parsed = new URL(token);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  }
  return pipe(Str.split(token, "?"), Arr.headNonEmpty, Str.split("#"), Arr.headNonEmpty);
};

const stripQueries = (text: string): string =>
  pipe(Str.split(text, " "), Arr.map(stripTokenQuery), Arr.join(" "));

const shape = (text: string): string =>
  pipe(text, stripQueries, Str.replaceAll(/\d+/gu, "0"), Str.takeLeft(SHAPE_LENGTH));

const keyOf = (observation: Observation): string =>
  `${observation.source} ${shape(observation.text)}`;

export const findingsOfObservations = (
  input: Readonly<{ surface: Surface; target: string; observations: readonly Observation[] }>,
): readonly Finding[] => {
  const reportable = pipe(input.observations, Arr.filter(isReportable));
  const known = pipe(
    reportable,
    Arr.filter((observation) => !isPagesFault(observation)),
    Arr.map(keyOf),
  );
  return pipe(
    reportable,
    Arr.filter(isPagesFault),
    Arr.filter((observation) => !Arr.contains(known, keyOf(observation))),
    Arr.dedupeWith((left, right) => keyOf(left) === keyOf(right)),
    Arr.map(({ source, text }) =>
      findingOf({
        kind: `${input.surface}-${source}`,
        target: input.target,
        detail: text,
      }),
    ),
  );
};
