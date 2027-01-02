import { twilogAccounts } from "@masseater.dev/repositories/oauth-targets";
import { Schema } from "effect";

import type { TwilogPosts } from "./twilog-posts.ts";

export type Post = TwilogPosts["logs"][number];

/** @hime5 twilog-mcp.search-output.account */
const Account = Schema.Literals(twilogAccounts());

/** @hime5 twilog-mcp.search-output.post-output */
const PostOutput = Schema.Struct({
  text: Schema.String,
  date: Schema.String.annotate({ description: "When the post was made, as an ISO 8601 time." }),
  link: Schema.String,
  author: Schema.String.annotate({ description: "The handle of the account that posted it." }),
  authorName: Schema.optionalKey(Schema.String),
  images: Schema.String.pipe(Schema.Array, Schema.optionalKey),
  isSelf: Schema.optionalKey(
    Schema.Boolean.annotate({ description: "True when the searched account itself posted it." }),
  ),
});

/** @hime5 twilog-mcp.search-output.ok-result */
const OkResult = Schema.Struct({
  account: Account,
  status: Schema.Literal("ok"),
  posts: Schema.Array(PostOutput),
});

/** @hime5 twilog-mcp.search-output.login-result */
const LoginResult = Schema.Struct({
  account: Account,
  status: Schema.Literal("login"),
  loginUrl: Schema.String.annotate({
    description: "Ask the owner to open this and sign in to Togetter as the account.",
  }),
});

/** @hime5 twilog-mcp.search-output.wrong-account-result */
const WrongAccountResult = Schema.Struct({
  account: Account,
  status: Schema.Literal("wrong_account"),
  linkedTo: Schema.String.annotate({
    description: "The account the stored login belongs to instead.",
  }),
});

/** @hime5 twilog-mcp.search-output.failed-result */
const FailedResult = Schema.Struct({
  account: Account,
  status: Schema.Literal("failed"),
  message: Schema.String,
});

/** @hime5 twilog-mcp.search-output.account-result */
const AccountResult = Schema.Union([OkResult, LoginResult, WrongAccountResult, FailedResult]);

/** @hime5 twilog-mcp.search-output.search-output */
export const SearchOutput = Schema.Struct({
  results: Schema.Array(AccountResult),
  nextCursor: Schema.optionalKey(
    Schema.String.annotate({
      description:
        "Pass it as cursor to read the posts after these. Absent when no account has more.",
    }),
  ),
});

export type AccountOutput = typeof AccountResult.Type;

export type SearchResult = typeof SearchOutput.Type;

export const conciseOf = (post: Post): typeof PostOutput.Type => ({
  text: post.content,
  date: post.createdAt,
  link: post.contentUrl,
  author: post.authorId,
});

export const fullOf = (post: Post): typeof PostOutput.Type => ({
  ...conciseOf(post),
  authorName: post.authorName,
  images: post.images,
  isSelf: post.isSelf,
});
