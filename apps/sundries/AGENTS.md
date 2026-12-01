# sundries

This workspace is the MCP server `sundries.masseater.dev/mcp`. It gathers the owner's small tools, such as Sloppedia, analytics, slide search and translation.

Do not put personal data here. Keep the portal upstream ID `sundries` the same as the end of the dashboard callback that Access DCR allows.

`write_sloppedia_article` and `write_sashi_reference` both open a pull request on masseater.dev through the `SLOPPEDIA_GITHUB` broker and turn on auto-merge. `registerPublishTool` builds them, so a new tool that writes a file there uses it too.

`list_sashi_references` reads `masseater.dev/sashi/references.json` with a plain fetch. Without the `global_fetch_strictly_public` compatibility flag, a fetch to the Worker's own zone goes to the zone's origin and skips the Worker routed there, so it returns 404. Keep the flag.

watashi-mcp holds only the owner's personal data: life records, memory and conversation history. Tools that the owner makes, publishes and runs, such as Sloppedia, analytics and slides, and small general tools, such as translation and `get_access_token`, belong here. A very private or gray tool does not belong here. Medley data stays in its own MCP.
