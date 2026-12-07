# nimado

This workspace is the site at `masseater.dev/nimado`. It shows the play counts of each song on Niconico and YouTube side by side.

The goal is to see the Niconico and YouTube rankings, with VocaDB as the data source and infrastructure cost lowered to the limit. The state lives in the GitHub Release `nimado-data` and the Actions cache, never in a paid store.

Cover only songs with 10,000 plays or more on either service. A thin mapping table of VocaDB is fine, but never copy VocaDB whole, and Bilibili is out because its terms forbid it. Never commit YouTube values to Git or keep them longer than 30 days. Include the difference (YouTube minus Niconico) from the start even though the terms are gray; when the key is stopped, show Niconico alone. Do not build per-creator YouTube totals or rankings.
