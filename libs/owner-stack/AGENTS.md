# @masseater.dev/owner-stack

This workspace finds, in the Alchemy state, the stack that holds the slide index (`DeckSearchIndex`), the slide site and the Google IdP, which keeps its OAuth client out of this repository. That stack lives in a private repository, and its name must not be written in this repository's code. `OwnerPolicy` and the Zero Trust organization live in the account stack, which `ACCOUNT_STACK` names.
