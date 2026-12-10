import { Array as Arr } from "effect";

/** @hime5 holon-mcp.schedule-prompt.prompt-parts */
export type PromptParts = Readonly<{
  purpose: string;
  sources: string;
  work: string;
  report: string;
  done: string;
}>;

export const promptOf = ({ purpose, sources, work, report, done }: PromptParts): string =>
  Arr.join(
    [
      `目的：${purpose}`,
      `読むもの：${sources}`,
      `やること：${work}`,
      `報告：${report}`,
      `完了：${done}`,
    ],
    "\n",
  );
