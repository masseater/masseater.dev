import { getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ConsentPage } from "#/pages/mcp-consent/index.ts";

const consentRoute = getRouteApi("/mcp_/consent");

export const Consent = (): ReactNode => <ConsentPage search={consentRoute.useSearch()} />;
