# @masseater.dev/pod-rattle

This workspace turns the Pod Rattle from labs into VST3 and CLAP audio plugins.

Release flow: after a feature PR merges and the `pod-rattle` workflow passes on main, release-please opens a `chore(main): release pod-rattle x.y.z` PR. Merging it makes the `release` job tag the release and attach the zips for three OSes. Do not let release-please create the release itself, because its token gets 403 once the workflow has changed since the release PR's merge commit. Update the release PR's branch with `PUT pulls/<n>/update-branch` before merging when it is behind main. `clap-validator` runs only in the CI of main, and `apps/pod-rattle-plugin/src/entities/rattle_params/tests.rs` reproduces the parameter round trips locally; a displayed `-0.0` fails them. Keep the products in this repository, one repository per product is not wanted.
