# Stage 9 — Production deployment guide

This package is prepared for static HTTPS hosting. It has **not** been deployed to a public URL because deployment requires access to an account/repository and your Supabase project settings.

## Before publishing

1. Finish every item in `RELEASE_CHECKLIST.md` and `TESTING.md`.
2. Replace every bracketed placeholder in `privacy.html` and `terms.html`; obtain qualified Nigerian data-protection/legal review.
3. Create/configure Supabase. Run all SQL files in order appropriate to your project, deploy every Edge Function, set server-side secrets, and configure Auth Site URL plus allowed redirect URLs to the final HTTPS origin.
4. In `supabase-config.js`, enter only the Supabase project URL and browser-safe anon/publishable key. Never place a service-role key, Paystack secret, webhook secret, or other private credential in this folder.
5. Keep Paystack checkout disabled until server-side verification, webhook signature validation, event replay/idempotency, cancellation and renewal tests have passed. The current starter README describes remaining billing limitations.
6. Use a private test project and disposable accounts first. Do not upload real health records during testing.

## Option A — GitHub Pages

1. Create a GitHub repository and upload the **contents** of this folder to the repository root (not the enclosing folder).
2. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the build/deployment source.
3. Push the files to the `main` branch. The included `.github/workflows/deploy-pages.yml` publishes the static site on each push to `main`.
4. Open **Actions** and wait for the Pages workflow to finish. GitHub will show the published URL under **Settings → Pages**.
5. Add the final URL to Supabase Auth's Site URL and redirect URL allow-list. Re-test email confirmation and password recovery links.
6. For a custom domain, configure it under **Settings → Pages → Custom domain**, then add the DNS records GitHub specifies. Enable HTTPS after DNS validation.

GitHub Pages is static hosting. It does not run the Supabase Edge Functions; those must be deployed to Supabase separately using the Supabase CLI.

## Option B — Netlify or Cloudflare Pages

- Create a new static site and deploy this folder as the site root. No build command is needed; publish directory is `.`.
- Connect the Git repository for automatic deployments, or upload the folder using the provider's supported deployment flow.
- Add a custom domain in the provider dashboard and follow its DNS/HTTPS instructions.
- Confirm `_headers` is applied by the selected provider. GitHub Pages ignores this file; use the host's own security-header configuration there.

## After publishing

- Visit `https://YOUR-DOMAIN/` and verify the landing page, app, privacy page, terms page, and admin route.
- Confirm browser DevTools → Application shows the manifest and active service worker. Install on Android Chrome using the browser's install option.
- Test offline launch only after the first successful online load. Do not assume cloud sync works offline; confirm queued writes and conflict behavior before promising it.
- Test account isolation with two separate test users, account deletion, policy consent, email links, and the full Paystack test lifecycle.
- Monitor hosting, Supabase logs, Edge Function errors, backups, and payment webhooks. Have an incident-response and restore procedure.

## Rollback

Keep the previous known-good deployment artifact and database migration notes. If a release causes errors, redeploy the previous static build and roll back database changes only with a reviewed migration plan. Do not delete or overwrite customer data as a rollback shortcut.

## Launch boundary

This is a deployment-ready **starter package**, not a certification. Public launch is blocked until the legal placeholders are completed, independent security/privacy reviews are complete, live integrations are tested, backups/restores are proven, and support/contact processes are operational.
