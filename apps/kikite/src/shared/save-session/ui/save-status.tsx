import type { ReactNode } from "react";

import { useSaving } from "#/shared/interview/index.ts";
import type { Saving } from "#/shared/interview/index.ts";

/** @hime5 kikite.save-status.labels */
const LABELS: Readonly<Record<Saving["status"], string>> = {
  idle: "",
  saving: "保存中",
  saved: "保存済み",
  failed: "保存できていません",
};

/** @hime5 kikite.save-status.tones */
const TONES: Readonly<Record<Saving["status"], string>> = {
  idle: "text-muted-foreground",
  saving: "text-muted-foreground",
  saved: "text-muted-foreground",
  failed: "text-destructive",
};

const detailOf = (saving: Saving): string => {
  if (saving.status === "failed") {
    return saving.message;
  }
  return "";
};

export const SaveStatus = (): ReactNode => {
  const saving = useSaving();
  return (
    <output
      title={detailOf(saving)}
      className={`text-xs whitespace-nowrap ${TONES[saving.status]}`}
    >
      {LABELS[saving.status]}
    </output>
  );
};
