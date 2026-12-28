import { Array as Arr, String as Str, pipe } from "effect";

/** @hime5 repositories.private-name-patterns.special */
const SPECIAL = /[.[\]*^$()+?{}|\\]/gu;

/** @hime5 repositories.private-name-patterns.separator */
const SEPARATOR = /[-_]/gu;

const outsideIdentifiers = (pattern: string): string =>
  `(^|[^A-Za-z0-9_])${pattern}([^A-Za-z0-9_]|$)`;

/** @internal */
export const patternsOf = ({
  name,
  ordinary,
}: Readonly<{ name: string; ordinary: boolean }>): readonly string[] => {
  const escaped = Str.replaceAll(SPECIAL, String.raw`\$&`)(name);
  const loose = Str.replaceAll(SEPARATOR, "[-_]?")(escaped);
  return pipe(
    [loose],
    Arr.filter((pattern) => !ordinary && pattern !== escaped),
    Arr.map(outsideIdentifiers),
    Arr.prepend(`(^|[^A-Za-z0-9_])masseater/${escaped}([^A-Za-z0-9_.-]|$)`),
  );
};
