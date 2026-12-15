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
const MODEL_SEGMENTS = 2;

/** @hime5 workers-ai-check.model-use.text-before-model */
const TEXT_BEFORE_MODEL = 1;

/** @hime5 workers-ai-check.model-use.catalog-entry */
export type CatalogEntry = Readonly<{ name: string; retiresOn: Option.Option<string> }>;

/** @hime5 workers-ai-check.model-use.finding */
export type Finding = Readonly<{ model: string; problem: "retiring" | "missing"; on: string }>;

const stringsOf = (file: string, source: string): readonly string[] => {
  const found: string[] = [];
  new Visitor({
    Literal: ({ value }): void => {
      if (Predicate.isString(value)) {
        found.push(value);
      }
    },
    TemplateElement: ({ value }): void => {
      found.push(value.raw);
    },
  }).visit(parseModule(file, source, { sourceType: "module" }).program);
  return found;
};

const modelAfterPrefix = (rest: string): Option.Option<string> =>
  pipe(
    Str.split(rest, "/"),
    Arr.take(MODEL_SEGMENTS),
    Option.liftPredicate(
      (parts) =>
        parts.length === MODEL_SEGMENTS && pipe(parts, Arr.every(Predicate.not(Str.isEmpty))),
    ),
    Option.map((parts) => `${MODEL_PREFIX}${Arr.join(parts, "/")}`),
  );

const modelsInString = (text: string): readonly string[] =>
  pipe(
    Str.split(text, MODEL_PREFIX),
    Arr.drop(TEXT_BEFORE_MODEL),
    Arr.map(modelAfterPrefix),
    Arr.getSomes,
  );

export const modelsIn = (
  sources: readonly Readonly<{ file: string; source: string }>[],
): readonly string[] =>
  pipe(
    sources,
    Arr.flatMap(({ file, source }) => stringsOf(file, source)),
    Arr.flatMap(modelsInString),
    Arr.dedupe,
    Arr.sortWith(Fn.identity, Order.String),
  );

export const searchTermOf = (model: string): string =>
  pipe(
    Str.split(model, "/"),
    Arr.last,
    Option.getOrElse(() => model),
  );

const findingOf =
  (catalog: readonly CatalogEntry[]) =>
  (model: string): Option.Option<Finding> =>
    pipe(
      catalog,
      Arr.findFirst((entry) => entry.name === model),
      Option.match({
        onNone: () => Option.some<Finding>({ model, problem: "missing", on: "" }),
        onSome: (entry) =>
          pipe(
            entry.retiresOn,
            Option.map((on): Finding => ({ model, problem: "retiring", on })),
          ),
      }),
    );

export const findingsOf = ({
  models,
  catalog,
}: Readonly<{ models: readonly string[]; catalog: readonly CatalogEntry[] }>): readonly Finding[] =>
  pipe(models, Arr.map(findingOf(catalog)), Arr.getSomes);
