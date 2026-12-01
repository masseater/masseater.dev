import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { NextPageTrigger } from "@masseater.dev/ui/next-page-trigger";
import { useRouterState } from "@tanstack/react-router";
import { pipe } from "effect";
import { Atom } from "effect/reactivity";
import { useCallback } from "react";
import type { ReactNode } from "react";

import { REVEAL_STEP, revealed, revealMore } from "#/shared/lib/revealed.ts";

const countAtom = Atom.family((_list: string) => pipe(Atom.make(REVEAL_STEP), Atom.keepAlive));

export const useRevealed = <Row,>(
  section: string,
  rows: readonly Row[],
): Readonly<{ shown: readonly Row[]; more: ReactNode }> => {
  const href = useRouterState({ select: ({ location }) => location.href });
  const atom = countAtom(`${href}#${section}`);
  const count = useAtomValue(atom);
  const setCount = useAtomSet(atom);
  const onVisible = useCallback(() => {
    setCount(revealMore(count));
  }, [setCount, count]);
  const { shown, hasMore } = revealed(rows, count);
  return { shown, more: hasMore && <NextPageTrigger onVisible={onVisible} /> };
};
