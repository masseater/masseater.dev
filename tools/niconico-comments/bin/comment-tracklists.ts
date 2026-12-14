import { enableCompileCache } from "node:module";

enableCompileCache();

const { runCommentTracklists } = await import("#/comment-tracklists-command.ts");

runCommentTracklists();
