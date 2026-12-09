# Blood Reading Log — Release checklist

## Owner configuration
- [ ] Replace Supabase URL and anon/publishable key in `supabase-config.js`.
- [ ] Confirm Supabase Auth redirect URLs and email templates.
- [ ] Apply every SQL migration in order and inspect all RLS policies.
- [ ] Deploy every Edge Function and configure secrets only in Supabase.
- [ ] Confirm the delete-account function exists at `supabase/functions/delete-account/index.ts`.
- [ ] Configure Paystack test plans, webhook URL and signing secret.
- [ ] Keep browser billing flag disabled until test sign-off.
- [ ] Replace all legal placeholders; confirm data controller, support/privacy contacts, hosting/processing locations, retention and data-subject request procedure.
- [ ] Obtain legal/privacy review and independent security review.

## Quality assurance
- [ ] `python3 tests/preflight.py` passes.
- [ ] Complete `TESTING.md` manual test matrix on Android and desktop.
- [ ] Verify cross-account RLS isolation with two separate test accounts.
- [ ] Verify backup/restore and account deletion behavior.
- [ ] Verify payment lifecycle and replayed webhook behavior in test mode.
- [ ] Review admin role assignment and ensure admin UI never exposes clinical readings.
- [ ] Confirm error reporting does not log health values, tokens or secrets.

## Release
- [ ] Publish only over HTTPS.
- [ ] Test install and update behavior on Android Chrome and desktop.
- [ ] Publish final privacy, terms, cancellation, refund and support information.
- [ ] Take a verified backup and document restore procedure.
- [ ] Enable paid checkout only after legal, security and payment sign-off.
- [ ] Monitor errors, failed syncs, payment events and support requests after release.

**Release status: NOT CLEARED.** This project is a launch candidate only. Static checks do not establish production readiness.
