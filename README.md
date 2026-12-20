# New City Church prayer requests

A responsive Angular prayer request form. The Node server forwards submissions to a Google Apps Script, which saves them to a Google Sheet. Requests are only acknowledged when the script confirms the write.

## Connect Google Sheets

1. Create a Google Sheet in the church's Google account. Copy its ID from the URL between `/d/` and `/edit`.
2. Open **Extensions > Apps Script** from the sheet. Replace the sample code with the contents of `google-sheets/Code.gs` and save.
3. In **Project Settings > Script properties**, add `SPREADSHEET_ID` with the sheet ID.
4. Choose **Deploy > New deployment > Web app**. Set **Execute as** to the account that owns the sheet and **Who has access** to **Anyone**. Authorize the requested permissions and copy the deployment URL ending in `/exec`. If you change the script, deploy a new version.
5. Set the server environment variable `GOOGLE_SCRIPT_URL` to that URL. On PowerShell, for example:

   ```powershell
   $env:GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/your-deployment-id/exec'
   npm run build
   npm run serve:ssr:prayer-request
   ```

6. Open `http://localhost:4000` and submit a test request. A **Prayer Requests** tab and its headers will be created on the first successful submission. Delete the test row afterwards.

This app handles sensitive personal information. Restrict access to the Google Sheet and Apps Script project, use HTTPS in production, and establish an appropriate retention and access policy. Anyone with the Apps Script web app URL can submit directly to the sheet, bypassing protections on the Node server. Protect the public submission endpoints against spam and abuse before public deployment. A network timeout can occur after a row was saved; check the sheet before retrying if a submission cannot be confirmed.

## Deploy to Cloudflare Workers

The Worker serves the static site from `dist/prayer-request/browser` and handles `/api/prayer-requests` using the existing handler in `functions/api/prayer-requests.ts`; no Node server is needed. Configuration is in `wrangler.toml`.

1. Connect the Git repository in Cloudflare Workers & Pages and create a Worker named `prayer-requests`.
2. Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
3. Add `GOOGLE_SCRIPT_URL` as a secret in the Worker's settings, using the Apps Script `/exec` URL. Without it, submissions return 503.

For a manual deployment, run `npx wrangler login`, then `npm run deploy:cf`, and set the secret with `npx wrangler secret put GOOGLE_SCRIPT_URL`.

To test locally with the Worker, put `GOOGLE_SCRIPT_URL=...` in `.dev.vars` and run `npm run preview:cf`.

## Development

The `ECONNREFUSED` proxy error for `/api/prayer-requests` means the Node server isn't running on port 4000, so nothing reaches Google Sheets. Copy `.env.example` to `.env`, set `GOOGLE_SCRIPT_URL`, then run `npm run build` followed by `npm run serve:api` (reads `.env`) in one terminal. Then run `npm start` in a separate terminal for the Angular development server at `http://localhost:4200`. The development server proxies `/api` requests to port 4000. Rebuild and restart the Node server after changing server code.

Run `npm run build` for a production build and `npm test -- --watch=false` for the unit tests.
