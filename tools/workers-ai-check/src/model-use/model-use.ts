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
import type { ESTree } from "vite/rolldown/utils";

/** @hime5 workers-ai-check.model-use.model-prefix */
const MODEL_PREFIX = "@cf/";

/** @hime5 workers-ai-check.model-use.model-segments */
const MODEL_SEGMENTS = 3;

/** @hime5 workers-ai-check.model-use.catalog-entry */
export type CatalogEntry = Readonly<{ name: string; retiresOn: Option.Option<string> }>;

/** @hime5 workers-ai-check.model-use.finding */
export type Finding = Readonly<{ model: string; problem: "retiring" | "missing"; on: string }>;

/** @hime5 workers-ai-check.model-use.source */
export type Source = Readonly<{ file: string; text: string }>;

const isModel = (segments: readonly string[]): boolean =>
  segments.length === MODEL_SEGMENTS && pipe(segments, Arr.every(Str.isNonEmpty));

const modelOf = (value: string): Option.Option<string> =>
  pipe(
    Str.indexOf(MODEL_PREFIX)(value),
    Option.map((at) => pipe(Str.slice(at)(value), Str.split("/"), Arr.take(MODEL_SEGMENTS))),
    Option.filter(isModel),
    Option.map(Arr.join("/")),
  );

const literalText = (node: { readonly value: unknown }): Option.Option<string> =>
  Option.liftPredicate(node.value, Predicate.isString);

const templateText = (node: ESTree.TemplateElement): Option.Option<string> =>
  Option.fromNullishOr(node.value.cooked);

const stringsOf = ({ file, text }: Source): readonly string[] => {
  const found: string[] = [];
  const parsed = parseModule(file, text, { lang: "ts", sourceType: "module" });
  new Visitor({
    Literal: (node): void => {
      found.push(...Option.toArray(literalText(node)));
    },
    TemplateElement: (node): void => {
      found.push(...Option.toArray(templateText(node)));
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
