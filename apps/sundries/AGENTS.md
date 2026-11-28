# sundries

This workspace is the MCP server `sundries.masseater.dev/mcp`. It gathers the owner's small tools, such as Sloppedia, analytics, slide search and translation.

Do not put personal data here. Keep the portal upstream ID `sundries` the same as the end of the dashboard callback that Access DCR allows.

`write_sloppedia_article` and `write_sashi_reference` both open a pull request on masseater.dev through the `SLOPPEDIA_GITHUB` broker and turn on auto-merge. `registerPublishTool` builds them, so a new tool that writes a file there uses it too.

`/mcp` serves the tools every session uses. `/routine/mcp` serves only `take_claude_requests` and `reply_to_request`, for the claude.ai routine; the portal does not list it. Both sit behind the same Access app and each serves its own skill.
