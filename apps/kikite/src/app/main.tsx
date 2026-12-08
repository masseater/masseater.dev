import { RegistryProvider } from "@effect/atom-react";
import { followColorScheme } from "@r_masseater/react-ui/color-scheme";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Screen } from "./screen.tsx";

followColorScheme();

/** @hime5 kikite.kikite.root */
const root = document.querySelector("#root");

if (root !== null) {
  createRoot(root).render(
    <StrictMode>
      <RegistryProvider>
        <Screen />
      </RegistryProvider>
    </StrictMode>,
  );
}
