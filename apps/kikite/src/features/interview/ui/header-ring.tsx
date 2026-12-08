import type { ReactNode } from "react";

import { MicButton } from "#/shared/dictate-answer/index.ts";
import { useAsked } from "#/shared/interview/index.ts";

export const HeaderRing = (): ReactNode => useAsked() && <MicButton size="sm" />;
