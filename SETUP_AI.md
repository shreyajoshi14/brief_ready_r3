# Turning on AI suggestions (once, by the site owner)
1. Create a free API key in Google AI Studio. Do not enable billing on it.
2. In Cloudflare, create a Worker, replace its code with `server/worker.js`, and deploy.
3. In the Worker's Settings, under Variables and Secrets, add the secret `GEMINI_API_KEY` (your key) and the variable `ALLOWED_ORIGIN` (for example `https://yourname.github.io`, with no path and no final slash).
4. Put the Worker's address in `config.js`, then push to GitHub.

Never commit the key. The origin check stops other websites using your Worker from a browser, but a script can fake it, so keep the key on the free tier.
