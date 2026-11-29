import { libraryOf } from "./library.ts";
import { tune } from "./tune.test.support.ts";

export const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

export const library = libraryOf({ songs: tunes, hot: {} });
