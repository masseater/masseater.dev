import type { ReactNode } from "react";

import { DEFINITION_PATH, DEFINITION_URL } from "#/entities/schedule/index.ts";

import { Fact } from "./fact.tsx";

const LABEL = "定義";

export const DefinitionFact = (): ReactNode => (
  <Fact label={LABEL}>
    <a className="text-link underline underline-offset-3" href={DEFINITION_URL}>
      {DEFINITION_PATH}
    </a>
  </Fact>
);
