import type { drawChildren } from "@r_masseater/entry-markdown/effect-ui";

/** @stability experimental */
export type Child = Parameters<ReturnType<typeof drawChildren>>[0];

type Drawn = Extract<Child, (...args: never) => unknown>;

/** @stability experimental */
export type Component<Input> = (props: Input) => Drawn;

/** @hime5 sloppedia.entry.markdown.contents-entry */
type ContentsEntry = Readonly<{ id: string; value: string }>;

/**
 * @hime5 sloppedia.entry.markdown.markdown-module
 * @stability experimental
 */
export type MarkdownModule = Readonly<{
  default: (props: Readonly<{ components: Readonly<Record<string, Component<never>>> }>) => Drawn;
  tableOfContents?: readonly (ContentsEntry & Readonly<{ children?: readonly ContentsEntry[] }>)[];
}>;
