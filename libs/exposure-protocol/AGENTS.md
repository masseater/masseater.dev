# @masseater.dev/exposure-protocol

This workspace holds the types that the Workers use to exchange records of found exposures and requests to Claude.

It also holds the Worker tag through which a stack declares one of its R2 buckets public. Put the tag on a Worker in the same stack as the bucket.

It also lists in `SIGN_IN_PATHS` the paths that Access only uses to learn who someone is. The app behind such a path is open to anyone by design and decides itself what each person may see, so exposure-check skips it. The entry is the exact path: Access in front of anything else on that host is still checked.

It also names the one Access policy that may let a machine in without an identity: `MCP_SERVICE_TOKEN_POLICY`, which names a single service token and sits only on the `mcp` and `mcp_portal` apps and on the self-hosted apps of the hosts in `SERVICE_TOKEN_HOSTS`. The owner chose to let the Claude Code hooks of cloud sessions send conversations to watashi.masseater.dev with it.
