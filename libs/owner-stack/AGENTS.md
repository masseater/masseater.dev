# @masseater.dev/owner-stack

This workspace finds, in the Alchemy state, the stack that holds the slide index (`DeckSearchIndex`) and the slide site. That stack lives in a private repository, and its name must not be written in this repository's code. The owner-only Access parts (`OwnerPolicy`, the Google IdP, the Zero Trust organization) live in the account stack, which `ACCOUNT_STACK` names.
