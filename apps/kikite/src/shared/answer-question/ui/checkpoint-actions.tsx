import { Button } from "@r_masseater/react-ui/button";
import { useCallback } from "react";
import type { ReactNode } from "react";

import type { Answering } from "#/shared/answer-question/model/answering.ts";
import { useCheckpoint } from "#/shared/interview/index.ts";

import { focusAnswer } from "./type-anywhere.ts";

/** @hime5 kikite.checkpoint-actions.agree */
const AGREE = "合っている";

/** @hime5 kikite.checkpoint-actions.agreed */
const AGREED = "合っています";

/** @hime5 kikite.checkpoint-actions.fix */
const FIX = "直す";

export const CheckpointActions = ({ answering }: Readonly<{ answering: Answering }>): ReactNode => {
  const shown = useCheckpoint();
  const agree = useCallback(() => {
    answering.typed(AGREED);
  }, [answering]);
  return (
    shown && (
      <div className="flex gap-2">
        <Button onClick={agree}>{AGREE}</Button>
        <Button variant="outline" onClick={focusAnswer}>
          {FIX}
        </Button>
      </div>
    )
  );
};
