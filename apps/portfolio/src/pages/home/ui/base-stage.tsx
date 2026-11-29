import { Option, pipe } from "effect";
import type { ReactNode, RefCallback } from "react";

import { startBase } from "#/pages/home/model/start-base.ts";

const attach: RefCallback<HTMLDivElement> = (host) =>
  pipe(Option.fromNullishOr(host), Option.map(startBase), Option.getOrUndefined);

export const BaseStage = (): ReactNode => <div className="peer absolute inset-0" ref={attach} />;
