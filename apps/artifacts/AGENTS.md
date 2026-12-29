# artifacts

This workspace deploys `@r_masseater/artifact-host` to `artifacts.masseater.dev`. Change the server and the viewer in [artifact-host of masseater/agent-plugins](github:masseater/agent-plugins/libs/artifact-host/README.md), then raise the version here.

- The host decides who may open a page, so Access covers only two paths: `/login`, where anyone may sign in, and `/mcp`, where only the owner's agents may. `SIGN_IN_PATHS` and `OWNER_PATHS` of `@masseater.dev/exposure-protocol/sign-in-path` declare them, so exposure-check does not expect Access in front of the whole host.
- `mcp.masseater.dev` offers this server under the id `artifacts`, which `portalServerId` repeats.
- The URLs never change. Do not rename the domain or the resources.
