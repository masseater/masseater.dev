import { Button } from "@r_masseater/react-ui/button";
import type { ReactNode } from "react";

import { useWrapUp } from "#/features/interview/model/session-hooks.ts";

/** @hime5 kikite.end-button.label */
const LABEL = "切り上げる";

export const EndButton = (): ReactNode => {
  const onClick = useWrapUp();
  return (
    <Button variant="outline" size="sm" onClick={onClick}>
      {LABEL}
    </Button>
  );
};
