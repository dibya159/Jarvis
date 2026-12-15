# JARVIS AI (GitHub Pages + Cloudflare Worker)

A mobile-first browser voice assistant. The frontend is static and can be hosted on GitHub Pages. The Gemini API key stays in a Cloudflare Worker secret, never in GitHub.

## What works
- Typed AI chat through the Worker.
- Speech-to-text where the browser supports Web Speech API (Chrome Android is the recommended test browser).
- Spoken replies through browser text-to-speech.
- Basic browser/app links for YouTube, WhatsApp, Instagram, Telegram and Maps.
- Time/date and dialer handoff shortcuts.
- Installable PWA shell and static asset cache.

## Important Android/browser limits
A web page cannot silently control arbitrary apps, inspect other apps' screens, tap their private UI, or send messages in the background. Android may open an app or browser page through a supported link; behavior depends on installed apps and browser settings. Calls/SMS open the native handler and require the user's confirmation. Full cross-app automation would require a native Android app with user-granted Accessibility permission; root and Developer Options are not needed for that route, but this web-only build does not have that capability.

## 1. Publish frontend on GitHub Pages
1. Create a GitHub repository, for example `jarvis-ai`.
2. Upload `index.html`, `styles.css`, `app.js`, `manifest.webmanifest`, and `sw.js` to the repository root.
3. In repository Settings -> Pages, select Deploy from a branch, branch `main`, folder `/root`.
4. Save and wait for the published Pages URL.

## 2. Deploy secure AI backend
1. Create a Cloudflare account and install Wrangler on a computer, or use Cloudflare's browser editor.
2. From the project folder, run `npx wrangler login`.
3. Run `npx wrangler secret put GEMINI_API_KEY --config worker/wrangler.toml` and paste your Gemini API key into the secure prompt. Do not put it in source files.
4. Deploy from the project root with `npx wrangler deploy --config worker/wrangler.toml`.
5. Copy the deployed Worker URL.

## 3. Connect frontend to backend
Open `app.js` and replace:
`https://YOUR-WORKER-URL.workers.dev/api/chat`
with:
`https://YOUR-ACTUAL-WORKER-URL.workers.dev/api/chat`
Commit and push the change to GitHub.

## 4. Use on Android
Open the GitHub Pages URL in Chrome. Allow microphone permission when asked. Use the microphone or type. For PWA installation, Chrome menu -> Add to Home screen / Install app (wording varies).

## Security before public launch
The sample Worker uses permissive CORS for easy first setup. Before sharing publicly, restrict `Access-Control-Allow-Origin` to your exact GitHub Pages origin, add per-IP/user rate limiting, and monitor API usage. Never expose the Gemini key in `app.js`, HTML, GitHub Actions logs, or screenshots.

## Browser support
Speech recognition is not consistently supported in every browser. If the microphone is unavailable, type commands. Speech synthesis support also varies by device.
