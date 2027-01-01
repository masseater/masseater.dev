import ids from "./hidden-repositories.json" with { type: "json" };

/** @hime5 repositories.hidden-repositories.hides */
export const HIDES: ReadonlySet<number> = new Set(ids);
