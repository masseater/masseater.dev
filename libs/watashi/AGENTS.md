# @r_masseater/watashi

This workspace is the command and plugin that send Claude Code conversations to `watashi-mcp`.

Send conversations only in an environment that sets `WATASHI_SEND_CONVERSATIONS=1`, and never put it in an environment used for work for other organizations. The send must work from a cloud session without a step by the owner, so there the CLI reads the agent service token from the `masseater-dev-agent-credentials` R2 bucket with the cloud environment's Cloudflare token, never by writing the database directly. Keep the AI's words and tool output too, and read the owner's own words with `view: "owner"` of `conversation_read`. Read transcripts with the `claude-code-jsonl-parser` library.
