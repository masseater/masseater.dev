import { actTool } from "#/act-in-game/index.ts";
import { registerToolList } from "#/api/index.ts";
import { guestTools } from "#/manage-guest/index.ts";
import { observeTools } from "#/observe-game/index.ts";

/** @internal */
export const registerTools = registerToolList([...guestTools, ...observeTools, actTool]);
