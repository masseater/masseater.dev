import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { Atom } from "effect/reactivity";
import { useCallback } from "react";

const FIRST_ROUND = 0;

const NEXT_ROUND = 1;

const roundAtom = Atom.make(FIRST_ROUND);

export const usePickupRound = (): number => useAtomValue(roundAtom);

export const useRedraw = (): (() => void) => {
  const setRound = useAtomSet(roundAtom);
  return useCallback(() => {
    setRound((round) => round + NEXT_ROUND);
  }, [setRound]);
};
