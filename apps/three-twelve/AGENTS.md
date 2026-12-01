# three-twelve

This workspace is a Discord bot. Every morning at 3:12 JST it joins a voice channel that has people in it, plays one song and leaves.

The song is a copyrighted work, so do not put it in the repository. Upload the bot token with `PUT /three-twelve/token` and the song (Ogg Opus) with `PUT /three-twelve/audio`.

It does not live in mirucord, which only reads and keeps no Gateway connection. The token endpoint accepts only the app that belongs to the owner's Discord ID, so the token never goes into GitHub Secrets. The song plays inside Cloudflare Containers, and whether Discord's voice UDP leaves the container is unconfirmed; if it does not, move only the playback to Fly.io.
