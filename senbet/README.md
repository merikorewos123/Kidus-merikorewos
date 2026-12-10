<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/451e2684-9c31-438e-9c1f-8996e3a3b0db

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Workers Free upload and Telegram relay

- Upload requests choose the configured primary Google Drive from environment configuration. They do not scan every Drive account, refresh quota endpoints, or write per-drive reservations during the upload request; scheduled maintenance remains responsible for quota telemetry.
- Google Drive upload/registration completes first. The browser then calls `POST /api/files/relay` as a separate request, so Telegram relay receives a fresh Workers subrequest budget.
- The relay endpoint verifies the authenticated upload owner and upload stage, then makes one Worker-to-Apps-Script call for the Drive-to-Telegram relay. Telegram status is stored on the upload stage; a relay failure does not undo the Drive upload.
- Files larger than 20 MiB are not relayed. Both the Worker and `Code.gs` enforce the 20 MiB limit using the actual recorded/Drive file size. Segmented uploads continue to use the separate Telegram-part endpoint.


### Apps Script Telegram relay configuration

- Keep `TELEGRAM_BOT_TOKEN` and `TELEGRAM_STORAGE_CHAT_ID` as Cloudflare Worker secrets. The browser never receives either value; the Worker passes them only in its server-to-server, optionally HMAC-signed request to Apps Script.
- Configure `GAS_HMAC_SECRET` as the same secret in Cloudflare Worker secrets and Apps Script Script Properties to authenticate Apps Script requests and enable replay protection.
- Apps Script relay accepts only files inside the configured SENBET Drive upload folder and no larger than 20 MiB. It refuses empty files and leaves the Drive original untouched if Telegram fails.
- GitHub does not automatically publish changes to the Apps Script deployment. After merging, copy `senbet/Code.gs` into the existing Apps Script project, save, then deploy a new web-app version. Keep the existing Drive folder ID and deployment URL.
