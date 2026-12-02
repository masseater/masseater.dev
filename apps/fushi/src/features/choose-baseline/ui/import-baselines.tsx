import { Array as Arr } from "effect";
import { useCallback } from "react";
import type { ChangeEvent, ReactNode } from "react";

import { useImportBaselines } from "#/entities/library/index.ts";
import { LABELS } from "#/shared/config/index.ts";

export const ImportBaselines = (): ReactNode => {
  const importBaselines = useImportBaselines();
  const pick = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      importBaselines(Arr.fromIterable(event.currentTarget.files ?? []));
    },
    [importBaselines],
  );
  return (
    <label className="text-muted-foreground cursor-pointer text-sm underline">
      {LABELS.importBaselines}
      <input type="file" className="sr-only" webkitdirectory="" multiple onChange={pick} />
    </label>
  );
};
