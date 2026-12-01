# @r_masseater/watashi

This workspace is the command and plugin that send Claude Code conversations to `watashi-mcp`.

Send conversations only in an environment that sets `WATASHI_SEND_CONVERSATIONS=1`, and never put it in an environment used for work for other organizations. The send must work from a cloud session, so a cloud session gets `WATASHI_TOKEN` (scope `conversation:write`) from `conversation_token_issue` through the portal, never by writing the database directly. Keep the AI's words and tool output too, and read the owner's own words with `view: "owner"` of `conversation_read`. Read transcripts with the `claude-code-jsonl-parser` library.
