# @masseater.dev/pod-rattle

This workspace turns the Pod Rattle from labs into VST3 and CLAP audio plugins.

`clap-validator` runs only in the `release:linux` and `release:macos` tasks, and `apps/pod-rattle-plugin/src/entities/rattle_params/tests.rs` reproduces the parameter round trips locally; a displayed `-0.0` fails them.
