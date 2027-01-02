import { Array as Arr, Effect, Record as Rec, Schema, String as Str, pipe } from "effect";

/** @hime5 repository-ci.parse-settings.setting */
const Setting = Schema.String.pipe(Schema.check(Schema.isPattern(/^[A-Za-z_]\w*=/u)));

/** @hime5 repository-ci.parse-settings.settings */
const Settings = Schema.Array(Setting);

/** @hime5 repository-ci.parse-settings.space */
const SPACE = /\s+/u;

/** @hime5 repository-ci.parse-settings.assign */
const ASSIGN = "=";

/** @hime5 repository-ci.parse-settings.list-separator */
const LIST_SEPARATOR = ",";

export const maskedPartsOf = (value: string): readonly string[] =>
  pipe([value, ...Str.split(value, LIST_SEPARATOR)], Arr.filter(Str.isNonEmpty), Arr.dedupe);

export const parseSettings = (
  text: string,
): Effect.Effect<Readonly<Record<string, string>>, Schema.SchemaError> =>
  pipe(
    Str.split(text, SPACE),
    Arr.filter(Str.isNonEmpty),
    Schema.decodeEffect(Settings),
    Effect.map(
      Arr.map((setting): readonly [string, string] => {
        const [name, ...value] = Str.split(setting, ASSIGN);
        return [name, Arr.join(value, ASSIGN)];
      }),
    ),
    Effect.map(Rec.fromEntries),
  );
