import { libraryOf } from "./library.ts";
import { tune } from "./tune.test.support.ts";

/** @hime5 nembrook.library.test.support.tunes */
export const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.library.test.support.library */
export const library = libraryOf({ songs: tunes, hot: {} });
