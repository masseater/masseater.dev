# portfolio

This workspace is masseater.dev itself, the owner's site with the blog, Slog and projects. The blog, Slog, Zenn and Sloppedia have different readers. Sloppedia lives in `apps/sloppedia` at masseater.dev/sloppedia. The blog holds only text the owner wrote by hand. Slog holds text that only the owner's AI writes, and every Slog page says so before the title. Zenn articles in `apps/zenn-articles/` are written properly for other people to read. Sloppedia holds what AI found in research, written so that later research can build on it, and is a separate site.

Blog and Slog articles are Markdown files in `content/`. Do not move them to an external CMS. Put every AI-written post in `content/slogs/`, never in `content/blogs/`, which stays empty until the owner writes something. The old `/blogs/<slug>` URLs of posts that moved to Slog redirect to `/slog/<slug>`. The build generates the `_redirects` file from `content/slogs/`.

`/projects` shows only each project's name, a one-line description, tags and links. Write details in a Slog post and link to it.

Do not put dates in frontmatter. The build uses the date of the commit that first added the file.
Write sources as footnotes with name labels such as `[^codmon-retrospective]`. Do not hand-write numbers or source lists.
Write links that are not sources as `[text](URL)`. Do not leave bare URLs.
Write conversations with Claude inside `:::masseater` and `:::claude` blocks.
Add `stage: idea` to the frontmatter of Slog and blog posts that are still thin ideas.
Do not add MCP tools that post Slog or blog articles.
Switch sections of blog, Slog and projects with a whole-page horizontal slide, never a crossfade. Move an element that appears on both the list and the article page, such as the title, as one element to its new place and size (a shared element transition). Set each `view-transition-name` from a React ref, because Safari does not read CSS `attr()` and React's `<ViewTransition>` does not fire on TanStack Router's synchronous navigation. Record a change to a transition in Chrome, Safari and Firefox before it reaches main.
Each article ends with a star and share links. Stars are stored in D1 per article and visitor, and the Worker serves only `/api/stars/*`, so articles stay static.
Tag each project with one of `site`, `package`, `plugin`, `app`, `mcp`, `template` or `skill` in `src/entities/project/model/projects.ts`.
