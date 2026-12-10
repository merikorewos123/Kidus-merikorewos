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


## SENBET file storage and preview policy (Cloudflare Workers Free)

- The original uploaded file is stored in Google Drive before Telegram mirroring is attempted.
- Telegram mirroring is attempted only for original files up to 20,000,000 bytes (20 MB).
- Files larger than 20 MB, or files whose size cannot be verified, are not fetched into Worker memory for Telegram mirroring. The upload remains in Google Drive and is marked with `telegramStorageStatus: "skipped"`.
- When Telegram mirroring is skipped, the Drive record uses `storageMode: "gdrive_perm"` so SENBET's expiry cleanup does not delete the only original copy.
- The Worker no longer splits large files into arbitrary byte ranges. Arbitrary byte ranges are not valid PDF page groups, Office document pages, or playable media segments.
- A Telegram transfer error is recorded as a Telegram-side failure; it must not roll back or delete the original Drive upload.
- PDF preview remains browser-based. Word, Excel and PowerPoint preview uses the browser Office viewer when the file type is supported. Audio/video preview uses native HTML5 controls.
- Automatic conversion of DOC/DOCX/XLS/XLSX/PPT/PPTX to PDF, PDF page extraction, and time-based MP4/MP3 transcoding are not performed by the Workers Free runtime. These require browser-side processing or a separate processing service. This Free-only build does not add paid Cloudflare products or external compute.

### Cloudflare Workers Free constraints

The Free plan currently documents 100,000 Worker requests/day, 10 ms CPU time per invocation, 128 MB memory, and 50 external subrequests per invocation. The upload request-body limit for a Free zone is 100 MB. See the [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/) documentation.

### Telegram limits

Telegram Bot API currently permits multipart uploads of general files up to 50 MB, while bot downloads through `getFile` are limited to 20 MB. SENBET deliberately applies the stricter 20 MB mirror policy above. See the [Telegram Bot API](https://core.telegram.org/bots/api) documentation.
