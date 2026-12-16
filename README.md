# umaLauncher website

A lightweight, responsive landing page for umaLauncher. The frontend is plain HTML/CSS/JS and can be hosted on GitHub Pages. A tiny Node.js API fetches the Discord `#updates` channel securely and can be hosted on Railway.

## 1. Configure the website

Edit `public/config.js`:

- `discordInvite`: your Discord invite URL.
- `kofiUrl`: your Ko-fi URL.
- `apiBaseUrl`: your deployed Railway service URL, without a trailing slash.
- `downloadUrl`: optional direct installer URL. Leave empty to use `apiBaseUrl` + `/download`, or the bundled file in `public/downloads/`.
- `developers`: add developer objects, for example:

```js
{
  name: "Display name",
  role: "Rust developer",
  bio: "A short introduction.",
  avatar: "./public/assets/developer-name.png",
  github: "https://github.com/username"
}
```

The repository button intentionally opens an in-page notice until the repository is public.

## 2. Run the static website locally

You can open `index.html` directly, but a local server is better:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## 3. Deploy the Discord API to Railway

1. Create a Discord application and bot in the Discord Developer Portal.
2. Invite the bot to your server with permission to **View Channel** and **Read Message History** for the updates channel. No message-sending permission is needed.
3. Deploy the `server/` directory as a Railway service (or set its root directory to `/server`).
4. Set these Railway variables:
   - `DISCORD_BOT_TOKEN`: bot token (secret; Railway variable only).
   - `DISCORD_UPDATES_CHANNEL_ID`: ID of your `#updates` channel.
   - `ALLOWED_ORIGIN`: your GitHub Pages origin, e.g. `https://YOUR-USERNAME.github.io`. For a project site, the origin is still `https://YOUR-USERNAME.github.io`, not the repository subpath.
   - `CACHE_TTL_SECONDS`: optional, defaults to 90.
5. Deploy and copy the Railway public domain.
6. Put that domain in `apiBaseUrl` in `public/config.js`.

The bot token is never sent to the browser. The API only exposes a limited, sanitized representation of the latest 25 messages and caches the result.

The API also serves the Windows installer at `/download`. It streams `public/downloads/umaLauncher-Setup-0.2.0.exe` with an attachment header so the browser shows a download prompt. If only `server/` is deployed, keep a copy at `server/downloads/` - the server checks that location too. Set `INSTALLER_FILE` to serve a differently named file, or `INSTALLER_PATH` to point at an exact location.

## 4. Deploy the frontend to GitHub Pages

1. Push this project to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. Wait for the Pages deployment and open the generated URL.

Because the frontend is static, GitHub Pages cannot run the Discord bot integration itself. Keep the API on Railway (or another backend host).

## Notes

- The website does not contain real developer details or live external links until you configure them.
- Discord messages are displayed as plain text to avoid rendering unsafe HTML. Image attachments are displayed separately.
- The bot must be able to read the configured channel. The Discord Message Content intent may need to be enabled in the Developer Portal for message text to be available to the bot.
- For production, replace `ALLOWED_ORIGIN=*` with your exact GitHub Pages origin.
