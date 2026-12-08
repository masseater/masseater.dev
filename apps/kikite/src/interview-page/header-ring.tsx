import type { ReactNode } from "react";

import { MicButton } from "#/dictate-answer/index.ts";
import { useAsked } from "#/interview/index.ts";

export const HeaderRing = (): ReactNode => useAsked() && <MicButton size="sm" />;
