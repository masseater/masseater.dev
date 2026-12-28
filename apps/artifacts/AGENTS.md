# artifacts

This workspace deploys `@r_masseater/artifact-host` to `artifacts.masseater.dev`. Change the server and the viewer in [artifact-host of masseater/agent-plugins](github:masseater/agent-plugins/libs/artifact-host/README.md), then raise the version here.

- The host decides who may open a page, so Access covers only `/login` and lets anyone sign in there. `SIGN_IN_PATHS` of `@masseater.dev/exposure-protocol/sign-in-path` declares that path, so exposure-check does not report it.
- The URLs never change. Do not rename the domain or the resources.
