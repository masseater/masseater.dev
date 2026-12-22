import { KV } from "@alchemy.run/cloudflare";
import { demotionsTitle } from "@masseater.dev/governor-demotions";
import { RemovalPolicy } from "alchemy";
import { Effect } from "effect";

export const demotionsNamespace = Effect.fn(function* demotionsNamespace() {
  return yield* KV.Namespace("GovernorDemotions", { title: demotionsTitle() }).pipe(
    RemovalPolicy.protect(),
  );
});
