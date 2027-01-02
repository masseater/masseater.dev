import { Array as Arr, pipe } from "effect";

/** @hime5 sloppedia.headings.level */
export type Level = "section" | "subsection";

/** @hime5 sloppedia.headings.heading */
export type Heading = Readonly<{ id: string; value: string; level: Level }>;

/** @hime5 sloppedia.headings.numbered-heading */
export type NumberedHeading = Heading & Readonly<{ number: string }>;

/** @hime5 sloppedia.headings.footnote-label-id */
const FOOTNOTE_LABEL_ID = "footnote-label";

/** @hime5 sloppedia.headings.subsection */
type Subsection = Readonly<{ id: string; value: string }>;

/** @hime5 sloppedia.headings.section */
type Section = Subsection & Readonly<{ children?: readonly Subsection[] }>;

/** @hime5 sloppedia.headings.table-of-contents */
type TableOfContents = readonly Section[];

const flatten = ({ id, value, children = [] }: Section): readonly Heading[] => [
  { id, value, level: "section" },
  ...pipe(
    children,
    Arr.map((child) => ({ id: child.id, value: child.value, level: "subsection" as const })),
  ),
];

export const headingsOf = (tableOfContents: TableOfContents): readonly Heading[] =>
  pipe(
    tableOfContents,
    Arr.filter(({ id }) => id !== FOOTNOTE_LABEL_ID),
    Arr.flatMap(flatten),
  );

/** @hime5 sloppedia.headings.counter */
type Counter = Readonly<{ section: number; subsection: number }>;

/** @hime5 sloppedia.headings.step */
const STEP = 1;

/** @hime5 sloppedia.headings.start */
const START: Counter = { section: 0, subsection: 0 };

const advance = (counter: Counter, heading: Heading): Counter => {
  if (heading.level === "section") {
    return { section: counter.section + STEP, subsection: START.subsection };
  }
  return { ...counter, subsection: counter.subsection + STEP };
};

const label = (counter: Counter, heading: Heading): string => {
  if (heading.level === "section") {
    return `${counter.section}`;
  }
  return `${counter.section}.${counter.subsection}`;
};

const numberHeading = (counter: Counter, heading: Heading): readonly [Counter, NumberedHeading] => {
  const counted = advance(counter, heading);
  return [counted, { ...heading, number: label(counted, heading) }];
};

export const numbered = (headings: readonly Heading[]): readonly NumberedHeading[] =>
  pipe(headings, Arr.mapAccum(START, numberHeading), ([, result]) => result);
