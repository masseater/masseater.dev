import { Schema } from "effect";

/** @hime5 twilog-mcp.twilog-posts.post */
const Post = Schema.Struct({
  authorId: Schema.String,
  authorName: Schema.String,
  content: Schema.String,
  contentUrl: Schema.String,
  images: Schema.Array(Schema.String),
  createdAt: Schema.String,
  type: Schema.Finite,
  isSelf: Schema.Boolean,
});

/** @hime5 twilog-mcp.twilog-posts.posts */
const Posts = Schema.Struct({
  logs: Schema.Array(Post),
  meta: Schema.Struct({ page: Schema.Finite, maxPage: Schema.Finite }),
});

/** @hime5 twilog-mcp.twilog-posts.posts-json */
export const PostsJson = Schema.fromJsonString(Posts);

export type TwilogPosts = typeof Posts.Type;
