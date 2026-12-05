# d1-query

This workspace runs SQL against a D1 database of the Cloudflare account and prints the result as JSON. Run the `task` workflow on main by hand with the `d1-query` task, the `repository` credentials and `DATABASE_ID=<uuid> SQL=<statement>` in the settings, for a database that no workflow of its own repository can reach, such as one of a private repository without CI.
