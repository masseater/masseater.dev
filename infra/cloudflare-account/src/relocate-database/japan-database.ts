import { D1 } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { Effect, Option } from "effect";

import { JAPAN_DATABASE_HINT } from "#/config/index.ts";

/** @hime5 cloudflare-account.japan-database.props */
export interface JapanDatabaseProps {
  readonly migrations: string;
  readonly name: Option.Option<string>;
}

const named = (name: Option.Option<string>, suffix: string): { readonly name?: string } =>
  Option.match(name, { onNone: () => ({}), onSome: (base) => ({ name: `${base}${suffix}` }) });

export const japanDatabase = Effect.fn("japanDatabase")(function* japanDatabase(
  id: string,
  { migrations, name }: JapanDatabaseProps,
) {
  return yield* D1.Database(`${id}Japan`, {
    ...named(name, "-japan"),
    primaryLocationHint: JAPAN_DATABASE_HINT,
    migrations,
  }).pipe(RemovalPolicy.protect());
});
