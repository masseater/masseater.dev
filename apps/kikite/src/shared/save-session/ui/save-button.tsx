import { Button } from "@r_masseater/react-ui/button";
import { Download } from "lucide-react";
import type { ReactNode } from "react";

import { useSave } from "#/shared/save-session/model/save.ts";

/** @hime5 kikite.save-button.label */
const LABEL = "JSON を書き出す";

export const SaveButton = (): ReactNode => {
  const onClick = useSave();
  return (
    <Button variant="ghost" size="icon-sm" aria-label={LABEL} title={LABEL} onClick={onClick}>
      <Download />
    </Button>
  );
};
