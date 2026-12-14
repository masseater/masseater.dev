import { KV } from "@alchemy.run/cloudflare";
import { DEMOTIONS_TITLE } from "@masseater.dev/governor-demotions";
import { RemovalPolicy } from "alchemy";
import { Effect } from "effect";

export const demotionsNamespace = Effect.fn("demotionsNamespace")(function* demotionsNamespace() {
  return yield* KV.Namespace("GovernorDemotions", { title: DEMOTIONS_TITLE }).pipe(
    RemovalPolicy.protect(),
  );
});
