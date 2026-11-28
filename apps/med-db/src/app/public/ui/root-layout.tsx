import { Outlet } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AppShell } from "#/app/shell/app-shell.tsx";

export const RootLayout = (): ReactNode => (
  <AppShell>
    <Outlet />
  </AppShell>
);
