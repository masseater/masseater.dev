import { createFileRoute } from "@tanstack/react-router";

import { Consent } from "#/app/start/shell/consent.tsx";
import { validateConsentSearch } from "#/pages/mcp-consent/index.ts";

export const Route = createFileRoute("/mcp_/consent")({
  validateSearch: validateConsentSearch,
  component: Consent,
});
