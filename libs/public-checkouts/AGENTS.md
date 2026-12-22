# @masseater.dev/public-checkouts

This workspace clones main of every public repository the owner still works on, archived repositories and forks left out, so that a check covers a repository from the day it is made or split off.

- List the repositories from GitHub at run time. Do not keep a list of names here or in the checks that use it.
- It is a library because tools and infra may both import only libraries.
