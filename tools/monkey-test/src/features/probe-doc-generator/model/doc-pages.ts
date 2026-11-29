import { Array as Arr, Boolean as Bool, Option, Order, String as Str, pipe } from "effect";

const BULK_PREFIX = encodeURI("/bulk-skills/");
const BULK_PAGES = 6;
const AT_LEAST_ONE = 1;
const INDEX = "index.html";
const ROOT = "/";

const routeOf = (file: string): string =>
  Bool.match(file === INDEX, {
    onTrue: () => ROOT,
    onFalse: () => encodeURI(`/${Str.replace(INDEX, "")(file)}`),
  });

export const pagesOfSite = (files: readonly string[]): readonly string[] =>
  pipe(
    files,
    Arr.filter((file) => file === INDEX || Str.endsWith(`/${INDEX}`)(file)),
    Arr.map(routeOf),
    Arr.sortWith((route) => route, Order.String),
  );

const sampled = (input: Readonly<{ bulk: readonly string[]; seed: number }>): readonly string[] => {
  const stride = Math.max(AT_LEAST_ONE, Math.floor(input.bulk.length / BULK_PAGES));
  return pipe(
    Arr.chunksOf(input.bulk, stride),
    Arr.flatMap((chunk) => Option.toArray(Arr.get(chunk, input.seed % stride))),
    Arr.take(BULK_PAGES),
  );
};

export const chooseDocPages = (
  input: Readonly<{ routes: readonly string[]; seed: number }>,
): readonly string[] => {
  const isBulk = Str.startsWith(BULK_PREFIX);
  const bulk = pipe(
    input.routes,
    Arr.filter((route) => isBulk(route)),
  );
  const others = pipe(
    input.routes,
    Arr.filter((route) => !isBulk(route)),
  );
  return [...others, ...sampled({ bulk, seed: input.seed })];
};
