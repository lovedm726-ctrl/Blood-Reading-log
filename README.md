# Blood Reading Log — Stage 4 (Commercial starter)

Stage 4 adds a public marketing page, draft Free/Plus pricing, and a Paystack recurring-billing integration scaffold. It builds on Stage 3 (PWA + Supabase account/cloud backup).

## Files added
- `landing.html` — public product landing page.
- `billing-config.js` — suggested display prices and a payment enable switch.
- `billing-schema.sql` — subscription and payment-attempt tables with user-read-only RLS.
- `supabase/functions/paystack-checkout/` — authenticated checkout initialization.
- `supabase/functions/paystack-verify/` — server-side transaction verification.
- `supabase/functions/paystack-webhook/` — verifies Paystack's timestamped `Paystack-Signature` header and updates subscription status.
- `supabase/config.toml` — function JWT settings (webhook is public but signature-verified).

## Draft pricing
The UI currently suggests ₦1,500/month and ₦15,000/year. These are example prices only. Confirm pricing, taxes, refunds, cancellation terms, and support obligations before publishing. The app does not activate paid checkout until you deliberately set `enabled: true` in `billing-config.js`.

## Setup
1. Complete Stage 3 Supabase setup first (`supabase-config.js`, `supabase-schema.sql`).
2. In Supabase SQL Editor, run `billing-schema.sql`.
3. In Paystack Dashboard, create two recurring plans: monthly and annual, both denominated in NGN. Copy their plan codes. Paystack recurring subscriptions depend on the plan code and supported payment authorization methods; test the whole lifecycle in test mode.
4. Deploy the three Supabase Edge Functions from the project root using Supabase CLI: `supabase functions deploy paystack-checkout`, `supabase functions deploy paystack-verify`, and `supabase functions deploy paystack-webhook`.
5. Set Edge Function secrets in Supabase (never in browser files):
   - `PAYSTACK_SECRET_KEY` — Paystack test secret key initially.
   - `PAYSTACK_MONTHLY_PLAN_CODE` — monthly Paystack plan code.
   - `PAYSTACK_ANNUAL_PLAN_CODE` — annual Paystack plan code.
   - `PAYSTACK_WEBHOOK_SECRET` — Paystack webhook signing secret (`whsec_...`).
   - `SITE_URL` — deployed HTTPS origin, e.g. `https://your-domain.example`.
   Supabase injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into Edge Functions. Never put the service-role key or Paystack secret key in frontend code.
6. In Paystack Dashboard, set the webhook URL to `https://YOUR_PROJECT_REF.supabase.co/functions/v1/paystack-webhook`. Subscribe to at least `charge.success`, `subscription.create`, `subscription.disable`, `subscription.not_renew`, `invoice.update`, and `invoice.payment_failed`. Generate and configure the current webhook signing secret.
7. Edit `billing-config.js` to confirm the prices and set `enabled: true` only after test payments and webhook events have been validated. The prices in this file are display-only; Paystack plan codes configured on the server control actual recurring charges.
8. Deploy the complete folder to HTTPS. Set the app's Supabase Auth Site URL and allowed redirect URLs to your real domain.

## Important integration notes
- Paystack secret credentials are used only in Edge Functions. Checkout is initialized server-side, and payment is verified server-side before access is marked active.
- The webhook verifies the raw request body with the timestamped `Paystack-Signature` scheme and rejects stale signatures. Keep the signing secret private and rotate it if exposed.
- The webhook currently maps subscription events to a subscription row by customer email. Ensure customer email is stable and test duplicate/replayed events and lifecycle changes. For a production deployment, add an idempotent event ledger, stronger reconciliation, support/admin tooling, cancellation and refund workflows, and scheduled entitlement reconciliation.
- The app's UI labels Plus benefits, but this starter does not yet enforce a feature-by-feature paywall. Do not advertise gated functionality until access checks are implemented and tested.
- No privacy policy, terms of service, cancellation page, refund policy, customer support workflow, or tax handling is supplied. Add these before accepting real payments.
- Blood Reading Log handles sensitive health data. Obtain legal/privacy advice for applicable Nigerian data-protection requirements and any other markets you serve. Conduct an independent security review before production.
- This app is a personal record-keeping aid, not a diagnostic or treatment tool.

## Test before launch
- Use Paystack test mode and test plan codes.
- Test sign-up, sign-in, checkout, successful payment, failed/abandoned payment, page refresh after checkout, recurring renewal, failed renewal, cancellation, and webhook retries.
- Confirm one account cannot read another account's subscription or readings.
- Confirm a payment reference cannot be verified by a different signed-in account.
- Confirm no secret key appears in JavaScript, source maps, Git history, or browser network responses.

## Reference docs
- Paystack subscriptions: https://paystack.com/docs/payments/subscriptions/
- Paystack transaction initialization: https://paystack.com/docs/api/transaction/
- Paystack payment verification: https://paystack.com/docs/payments/verify-payments/
- Paystack webhooks and signature verification: https://paystack.com/docs/payments/webhooks/
- Supabase Edge Function secrets: https://supabase.com/docs/guides/functions/secrets


## Stage 5 — Admin dashboard
- `admin.html` — separate admin-only console for customer billing metadata.
- `admin-schema.sql` — creates an explicit admin allow-list and RLS policies for reading billing metadata.
- The dashboard shows account counts, subscription status, payment-attempt count, and customer billing records. It deliberately does not query or display blood test readings or any clinical data.
- Create your own user account through the app first. In Supabase SQL Editor, run `admin-schema.sql`, then uncomment and adapt the bootstrap INSERT using the exact email of your account. Run it as the project owner. Never expose a service-role key in the browser.
- Publish `admin.html` alongside the rest of the project, then visit `/admin.html`. Sign in with the allow-listed account.
- The dashboard is read-only. Change plans, issue refunds, and alter subscription status through verified server-side workflows and the Paystack dashboard, not by editing browser data.
- Admin access is intentionally separate from ordinary customer accounts. Do not make admin role assignment available to public sign-up.

### Stage 5 limitations
- The customer count means accounts with a row in `bloodlog_subscriptions`, not necessarily every registered Auth account.
- Payment attempts are counted as records, not as revenue. Revenue, refunds, tax and chargeback reporting must be reconciled against Paystack transaction data.
- This starter dashboard is not a complete support/ticketing system, audit log, or accounting ledger. Add an immutable admin audit trail and independent security review before production.
- Protect the admin route with the database role check (included); hiding a link in the UI is not access control.


## Stage 6 — Reports, trends and appointment preparation
- `index.html` now includes a selectable 30-day, 90-day, 12-month or all-records trend view.
- Trend summaries compare the earliest and latest recorded values for each test in the selected period. They report numerical direction only and do not label a rise or fall as good, bad, improvement or deterioration.
- Build a personal reading report and use Print / Save PDF in the browser to save or print it. The report includes selected-period readings, earliest/latest values, numerical changes, and appointment notes.
- Appointment notes are saved in the current browser's local storage only. They are not included in cloud backup or transmitted to a doctor.
- The report is user-entered record keeping, not a diagnostic interpretation. Users should bring original lab reports and discuss results with a qualified healthcare professional.

### Stage 6 limitations
- PDF export uses the browser's print dialog; choose "Save as PDF" where available.
- Trend calculations use the stored values and selected date window; no clinical trend assessment, risk prediction, AI diagnosis, or treatment recommendation is performed.
- In-app due banners remain reminders shown when the app is open. This stage does not implement background email, SMS, or push notifications.


## Stage 7 — Launch preparation, consent and account deletion

### New files
- `privacy.html` — privacy policy draft. Replace every bracketed placeholder and obtain local legal/privacy review.
- `terms.html` — terms of service draft. Complete pricing, cancellation, refunds, governing law and provider details with legal advice.
- `policy-consent-schema.sql` — records the privacy/terms version accepted by an authenticated user.
- `supabase/functions/delete-account/index.ts` — authenticated account deletion endpoint. It blocks deletion while a subscription/payment is active, non-renewing, past due or pending; close billing first.
- `index.html` — policy acceptance checkbox for cloud sign-up and an explicit post-sign-in consent gate before cloud sync, a delete-cloud-account action, and a separate clear-local-data action.

### Setup
1. Run `policy-consent-schema.sql` in Supabase SQL Editor.
2. Deploy the new function: `supabase functions deploy delete-account`.
3. Confirm the function has JWT verification enabled in `supabase/config.toml`.
4. Set the `SITE_ORIGIN` Edge Function secret to the exact HTTPS origin of your website. Review the CORS allow-list before deployment.
5. Replace `[LEGAL BUSINESS NAME]`, `[BUSINESS ADDRESS]`, `[PRIVACY CONTACT EMAIL]`, `[SUPPORT EMAIL]`, `[HOSTING PROVIDER]`, `[JURISDICTION]`, retention and transfer details in both policy pages. Replace the support mail link in `index.html`.
6. Publish the whole folder, then test sign-up consent, email-confirmation flow, policy version recording, local data clearing, and cloud account deletion using a disposable test account.
7. Test deletion while a subscription is active and confirm the endpoint refuses to delete it. Cancel recurring billing through Paystack/support and wait until the billing state is fully closed before retrying.

### Account deletion behavior
- Deleting a cloud account removes its Supabase Auth user. Rows referencing `auth.users(id)` with `ON DELETE CASCADE` are deleted by the database, including cloud backup, billing metadata and consent records.
- This does not erase local browser copies, user-exported backup codes, screenshots, downloaded reports, provider-side accounting records or backups already retained under legal/operational retention. The user gets a separate local-data clearing control.
- Active, non-renewing, past-due and pending subscription states block deletion. The business must cancel/resolve recurring billing first. Do not promise instant erasure from Paystack or infrastructure backups.
- Verify that every new user-owned table uses an appropriate foreign key and deletion policy before launch.

### Important legal and security boundary
This package contains policy and terms **drafts**, not approved legal documents. The operator must identify the actual data controller, legal basis, purposes, processors, cross-border transfers, retention periods, data-subject request process, breach response and relevant supervisory authority. Obtain professional review for Nigeria's applicable data-protection framework and every other market served.
The Stage 7 work is not an independent security audit. Before launch, review all RLS policies and Edge Functions, rate limits, auth settings, secrets, CORS origins, payment webhook idempotency, backup lifecycle, dependency security, incident response and account recovery. Use a qualified security reviewer.


## Stage 8 — Final QA and launch preparation

Stage 8 adds `TESTING.md`, `RELEASE_CHECKLIST.md` and `tests/preflight.py`. The missing delete-account Edge Function source has also been placed at the documented path `supabase/functions/delete-account/index.ts` so the deployment command in Stage 7 can locate it.

Run the static preflight from this folder with `python3 tests/preflight.py`. It checks file presence, local HTML asset references, service-worker precache paths, inline JavaScript syntax (if Node.js is installed), and obvious privileged keys in browser config. It does not connect to external services or certify security.

Complete the manual test matrix in `TESTING.md` using disposable accounts and Paystack test mode. The project is **not cleared for production** until all release blockers in `RELEASE_CHECKLIST.md` are closed, legal/privacy review and independent security review are complete, and live payment configuration is deliberately enabled by the owner.

## Stage 9 — Production deployment preparation
See `DEPLOYMENT.md` for GitHub Pages, Netlify and Cloudflare Pages instructions. The included GitHub Actions workflow deploys the static files when pushed to `main`. No public deployment, domain, Supabase account, or Paystack account is configured by this package. See `STAGE9_STATUS.md` for exact boundaries.
