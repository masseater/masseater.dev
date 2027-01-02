import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 workers-ai-check.model-use.catalog-entry */
export type CatalogEntry = Readonly<{ name: string; retiresOn: Option.Option<string> }>;

/** @hime5 workers-ai-check.model-use.finding */
export type Finding = Readonly<{ model: string; problem: "retiring" | "missing"; on: string }>;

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
