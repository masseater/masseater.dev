import { useAtomMount, useAtomSet, useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { AsyncResult } from "effect/reactivity";
import { useCallback, useMemo } from "react";

import type { Answering } from "#/shared/answer-question/index.ts";
import { phaseAtom } from "#/shared/interview/index.ts";

import { sessionAtom } from "./session.ts";
import type { Session } from "./session.ts";

export const useRunSession = (): void => {
  useAtomMount(sessionAtom);
};

const useSession = (): Option.Option<Session> => useAtomValue(sessionAtom).pipe(AsyncResult.value);

export const useWrapUp = (): (() => void) => {
  const session = useSession();
  const setPhase = useAtomSet(phaseAtom);
  return useCallback(() => {
    Option.match(session, {
      onNone: () => {
        setPhase({ status: "report" });
      },
      onSome: (current) => {
        current.wrapUp();
      },
    });
  }, [session, setPhase]);
};

export const useAnswering = (): Answering => {
  const session = useSession();
  return useMemo(
    () => ({
      typed: (text: string): void => {
        if (Option.isSome(session)) {
          session.value.typed(text);
        }
      },
      typing: (text: string): void => {
        if (Option.isSome(session)) {
          session.value.typing(text);
        }
      },
    }),
    [session],
  );
};
