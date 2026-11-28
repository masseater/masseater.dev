import { DocumentShell } from "@masseater.dev/start-shell/document-shell";
import type { ReactNode } from "react";

import { StartHeader } from "./start-header.tsx";

export const RootDocument = ({ children }: Readonly<{ children: ReactNode }>): ReactNode => (
  <DocumentShell>
    <StartHeader />
    <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
  </DocumentShell>
);
