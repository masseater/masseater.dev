# @masseater.dev/owner-stack

This workspace finds, in the Alchemy state, the stack that holds the Google IdP, the Zero Trust organization and the slide index (`DeckSearchIndex`). That stack lives in a private repository, and its name must not be written in this repository's code. `OwnerPolicy` lives in the zone stack, which `OWNER_POLICY_STACK` names, and takes the owner's email from the hub secret `OWNER_EMAIL`.
