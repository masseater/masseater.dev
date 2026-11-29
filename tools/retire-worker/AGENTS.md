# retire-worker

This workspace deletes a Cloudflare Worker together with its custom domains, for a Worker that no stack owns any more. The `retire-worker` workflow runs it with the deploy grant of the credential broker. Set `KEEP_SCRIPT=true` to delete only the custom domains and keep the Worker, for a Worker that now serves through a route.
