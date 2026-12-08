import { String as Str } from "effect";

/** @hime5 kikite.filler.filler */
const FILLER =
  /えーっと|えっと|えーと|えー|あのー|あの|うーん|うん|んー|なんだろう|なんだろ|そうですね|まあ|[、。,.!?！？…・〜ー\s]/gu;

export const isFiller = (text: string): boolean => Str.isEmpty(Str.replaceAll(FILLER, "")(text));
