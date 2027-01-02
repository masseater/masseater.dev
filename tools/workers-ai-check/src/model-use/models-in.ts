import {
  Array as Arr,
  Function as Fn,
  Option,
  Order,
  Predicate,
  String as Str,
  pipe,
} from "effect";
import { Visitor, parseSync as parseModule } from "vite/rolldown/utils";

/** @hime5 workers-ai-check.model-use.model-prefix */
const MODEL_PREFIX = "@cf/";

/** @hime5 workers-ai-check.model-use.model-segments */
const MODEL_SEGMENTS = 3;

/** @hime5 workers-ai-check.model-use.source */
export type Source = Readonly<{ file: string; text: string }>;

const isPlain = (segment: string): boolean =>
  Str.isNonEmpty(segment) && encodeURIComponent(segment) === segment;

const isModel = (segments: readonly string[]): boolean =>
  segments.length === MODEL_SEGMENTS && pipe(segments, Arr.tail, Option.exists(Arr.every(isPlain)));

const modelOf = (value: string): Option.Option<string> =>
  pipe(
    Str.indexOf(MODEL_PREFIX)(value),
    Option.map((at) => pipe(Str.slice(at)(value), Str.split("/"), Arr.take(MODEL_SEGMENTS))),
    Option.filter(isModel),
    Option.map(Arr.join("/")),
  );

const stringsOf = ({ file, text }: Source): readonly string[] => {
  const found: string[] = [];
  const parsed = parseModule(file, text, { lang: "ts", sourceType: "module" });
  new Visitor({
    Literal: ({ value }): void => {
      if (Predicate.isString(value)) {
        found.push(value);
      }
    },
    TemplateElement: ({ value }): void => {
      found.push(value.cooked ?? value.raw);
    },
  }).visit(parsed.program);
  return found;
};

export const modelsIn = (sources: readonly Source[]): readonly string[] =>
  pipe(
    sources,
    Arr.flatMap(stringsOf),
    Arr.map(modelOf),
    Arr.getSomes,
    Arr.dedupe,
    Arr.sortWith(Fn.identity, Order.String),
  );
