import { Array as Arr, Boolean as Bool, String as Str, pipe } from "effect";

/** @hime5 monkey-test.kitchen-sink-body.base-length */
const BASE_LENGTH = 120;

/** @hime5 monkey-test.kitchen-sink-body.length-step */
const LENGTH_STEP = 70;

/** @hime5 monkey-test.kitchen-sink-body.length-choices */
const LENGTH_CHOICES = 6;

/** @hime5 monkey-test.kitchen-sink-body.url-segments */
const URL_SEGMENTS = 40;

/** @hime5 monkey-test.kitchen-sink-body.url-segment-choices */
const URL_SEGMENT_CHOICES = 20;

/** @hime5 monkey-test.kitchen-sink-body.code-units */
const CODE_UNITS = 1500;

/** @hime5 monkey-test.kitchen-sink-body.code-lines */
const CODE_LINES = 2500;

/** @hime5 monkey-test.kitchen-sink-body.small-table-rows */
const SMALL_TABLE_ROWS = 5;

/** @hime5 monkey-test.kitchen-sink-body.narrow-table-columns */
const NARROW_TABLE_COLUMNS = 3;

/** @hime5 monkey-test.kitchen-sink-body.tall-table-rows */
const TALL_TABLE_ROWS = 400;

/** @hime5 monkey-test.kitchen-sink-body.table-columns */
const TABLE_COLUMNS = 24;

/** @hime5 monkey-test.kitchen-sink-body.table-column-choices */
const TABLE_COLUMN_CHOICES = 24;

/** @hime5 monkey-test.kitchen-sink-body.nesting */
const NESTING = 24;

/** @hime5 monkey-test.kitchen-sink-body.nesting-choices */
const NESTING_CHOICES = 24;

/** @hime5 monkey-test.kitchen-sink-body.long-every */
const LONG_EVERY = 5;

/** @hime5 monkey-test.kitchen-sink-body.no-remainder */
const NO_REMAINDER = 0;

/** @hime5 monkey-test.kitchen-sink-body.heading-words */
const HEADING_WORDS = 120;

/** @hime5 monkey-test.kitchen-sink-body.cell-padding */
const CELL_PADDING = 10;

/** @hime5 monkey-test.kitchen-sink-body.zero-width-run */
const ZERO_WIDTH_RUN = 400;

/** @hime5 monkey-test.kitchen-sink-body.prose-words */
const PROSE_WORDS = 3000;

/** @hime5 monkey-test.kitchen-sink-body.backslashes */
const BACKSLASHES = 300;

/** @hime5 monkey-test.kitchen-sink-body.japanese-run */
const JAPANESE_RUN = 60;

/** @hime5 monkey-test.kitchen-sink-body.zero-width */
const ZERO_WIDTH = "\u200B";

/** @hime5 monkey-test.kitchen-sink-body.rtl-override */
const RTL_OVERRIDE = "\u202E";

/** @hime5 monkey-test.kitchen-sink-body.pop-direction */
const POP_DIRECTION = "\u202C";

/** @hime5 monkey-test.kitchen-sink-body.script-scheme */
const SCRIPT_SCHEME = Arr.join(["java", "script:"], "");

const repeated = (unit: string, count: number): string => Str.repeat(count)(unit);

const lengthOf = (seed: number): number => BASE_LENGTH + (seed % LENGTH_CHOICES) * LENGTH_STEP;

/** @hime5 monkey-test.kitchen-sink-body.name-length */
const NAME_LENGTH = 60;

/** @hime5 monkey-test.kitchen-sink-body.name-step */
const NAME_STEP = 25;

export const nameLengthOf = (seed: number): number =>
  NAME_LENGTH + (seed % LENGTH_CHOICES) * NAME_STEP;

const linesOf = (count: number, line: (index: number) => string): string =>
  pipe(Arr.makeBy(count, line), Arr.join("\n"));

const cellsOf = (columns: number, cell: (column: number) => string): string =>
  `| ${pipe(Arr.makeBy(columns, cell), Arr.join(" | "))} |`;

const tableOf = (input: Readonly<{ columns: number; rows: number }>): string =>
  Arr.join(
    [
      cellsOf(input.columns, (column) => `col${String(column)}-${repeated("h", CELL_PADDING)}`),
      cellsOf(input.columns, () => "---"),
      linesOf(input.rows, (row) =>
        cellsOf(input.columns, (column) => `r${String(row)}c${String(column)}`),
      ),
    ],
    "\n",
  );

const nested = (depth: number, item: (level: number) => string): string =>
  linesOf(depth, (level) => `${repeated("  ", level)}${item(level)}`);

const quoted = (depth: number): string =>
  linesOf(depth, (level) => `> ${repeated("> ", level)}quote ${String(level)}`);

/** @hime5 monkey-test.kitchen-sink-body.traps */
type Traps = Readonly<{ long: string; url: string; japanese: string }>;

const trapsOf = (seed: number): Traps => ({
  long: repeated("a", lengthOf(seed)),
  url: `https://example.com/${repeated("segment/", URL_SEGMENTS + (seed % URL_SEGMENT_CHOICES))}?q=${repeated("a", lengthOf(seed))}`,
  japanese: repeated("あいうえお漢字", JAPANESE_RUN),
});

const wordTraps = (traps: Traps): readonly string[] => [
  traps.long,
  traps.url,
  `[${traps.long}](${traps.url})`,
  `\`${traps.long}\``,
  traps.japanese,
  `${repeated(ZERO_WIDTH, ZERO_WIDTH_RUN)} ${RTL_OVERRIDE} override ${POP_DIRECTION}`,
  repeated("word ", PROSE_WORDS),
  `***bold italic ${traps.long}***`,
  repeated("\\", BACKSLASHES),
];

const headingTraps = (traps: Traps): readonly string[] => [
  `## ${traps.long}`,
  `### ${repeated("w ", HEADING_WORDS)}`,
  "#### h4",
  "##### h5",
  "###### h6",
  "## Duplicate\n\n## Duplicate\n\n## Duplicate",
  "##",
  "## 🎉 emoji 👨‍👩‍👧‍👦 العربية עברית",
];

const tableTraps = (input: Traps & Readonly<{ seed: number }>): readonly string[] => [
  tableOf({ columns: TABLE_COLUMNS + (input.seed % TABLE_COLUMN_CHOICES), rows: SMALL_TABLE_ROWS }),
  tableOf({ columns: NARROW_TABLE_COLUMNS, rows: TALL_TABLE_ROWS }),
  `| a | b |\n| --- | --- |\n| ${input.long} | ${input.url} |\n| \`${input.long}\` | ${input.japanese} |`,
];

const codeTraps = (traps: Traps): readonly string[] => [
  `\`\`\`ts\nconst x = ${repeated("1 + ", CODE_UNITS)}1;\n\`\`\``,
  `\`\`\`\n${linesOf(CODE_LINES, (line) => `line ${String(line)}`)}\n\`\`\``,
  "```nonexistent-language\nx\n```",
  `\`\`\`${traps.long}\nx\n\`\`\``,
];

const nestingTraps = (input: Traps & Readonly<{ seed: number }>): readonly string[] => {
  const depth = NESTING + (input.seed % NESTING_CHOICES);
  return [
    nested(
      depth,
      (level) =>
        `- level ${String(level)} ${Bool.match(level % LONG_EVERY === NO_REMAINDER, { onTrue: () => input.long, onFalse: () => "" })}`,
    ),
    quoted(depth),
    `- [ ] task ${input.long}\n- [x] done`,
    `~~strike~~ footnote[^1]\n\n[^1]: note ${input.long}`,
  ];
};

const linkTraps = (traps: Traps): readonly string[] => [
  `![alt](${traps.url})`,
  "![](missing.png)",
  "![](../outside.png)",
  '<script>alert(1)</script> <style>*{display:none}</style> <div style="width:5000px">x</div>',
  `[broken](./nope.md) [outside](../../../../etc/passwd) [anchor](#nope) [empty]() [script](${SCRIPT_SCHEME}alert(1)) [long](references/long.md)`,
];

export const kitchenSinkBody = (seed: number): string => {
  const traps = trapsOf(seed);
  const withSeed = { ...traps, seed };
  return Arr.join(
    [
      "# Kitchen sink",
      ...wordTraps(traps),
      ...headingTraps(traps),
      ...tableTraps(withSeed),
      ...codeTraps(traps),
      ...nestingTraps(withSeed),
      ...linkTraps(traps),
      "---",
    ],
    "\n\n",
  );
};
