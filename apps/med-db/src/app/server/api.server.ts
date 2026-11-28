import { createRouter } from "#/shared/api/index.server.ts";

import { handleAuth } from "./auth.server.ts";

export const handleApi = createRouter("").mount(handleAuth).handle;
