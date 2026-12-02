# aredoko-search-eval

This workspace measures how well aredoko finds the right assets, using pairs of search words and the assets they should find.

When changing ranking or models, compare the results before and after. Use mainly Japanese search words.

`search-eval` prints the scores next to the baseline. `search-eval --update-baseline` also saves the scores as the new baseline, once a change is meant to move them.
