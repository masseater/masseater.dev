import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Context } from "effect";
import type { Effect } from "effect";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.owner-profile.profile-author.profile-request */
export type ProfileRequest = Readonly<{
  step: string;
  instructions: string;
  format: object;
  input: string;
}>;

export class ProfileAuthor extends Context.Service<
  ProfileAuthor,
  { readonly write: (request: ProfileRequest) => Effect.Effect<string, UpstreamFailed> }
>()("watashi-mcp/owner-profile/profile-author/ProfileAuthor") {}
