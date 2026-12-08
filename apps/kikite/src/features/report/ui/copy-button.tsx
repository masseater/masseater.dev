import { Button } from "@r_masseater/react-ui/button";
import { Copy } from "lucide-react";
import type { ReactNode } from "react";

import { useCopyHandoff } from "#/features/report/model/review-hooks.ts";

/** @hime5 kikite.copy-button.label */
const LABEL = "Markdown をコピー";

export const CopyButton = (): ReactNode => {
  const onClick = useCopyHandoff();
  return (
    <Button variant="ghost" size="icon-sm" aria-label={LABEL} title={LABEL} onClick={onClick}>
      <Copy />
    </Button>
  );
};
