# Stage 8 — QA test plan

## Automated static preflight

From the project root run:

```bash
python3 tests/preflight.py
```

This checks required files, local HTML references, service-worker precache entries, inline JavaScript syntax (when Node.js is installed), and obvious privileged keys in browser configuration. It does **not** connect to Supabase or Paystack and is not a security audit.

## Manual test matrix

Use disposable test accounts and Paystack test mode. Never use real patient records for QA.

| Area | Test | Expected result |
|---|---|---|
| Local records | Add, edit and delete a reading | Correct row and charts update; reload preserves saved data |
| Validation | Submit blank, non-numeric and extreme values | Invalid input is rejected or clearly flagged; no silent corruption |
| History | Sort/filter and inspect multiple test types | Dates, units and values remain associated correctly |
| Backup | Export, clear test data, restore export | Restored records match exported records |
| Reports | Generate report and print/save PDF | Correct dates, units and values; no unrelated account data |
| Auth | Sign up, confirm email, sign in/out, recover password | Expected auth flow; no session leakage between accounts |
| Consent | Decline policy consent; then accept current versions | Cloud sync remains blocked until consent; accepted versions are recorded |
| Isolation | Sign in as user A and user B in separate browser profiles | Each user can access only their own cloud records and billing metadata |
| Sync | Add records offline, reconnect and sync | No duplicate/lost records; conflicts are handled and visible |
| Deletion | Delete a disposable account after resolving billing | Auth user and intended FK-cascade records are removed; local device data is separately cleared |
| Billing | Successful, failed, abandoned and replayed webhook events | Only verified, correctly associated payments affect entitlements; retries are idempotent |
| Subscription | Renewal, failed renewal, cancellation and non-renewal | Entitlement state matches Paystack; deletion stays blocked until billing is closed |
| Admin | Sign in as normal user and as allow-listed admin | Normal user is denied; admin sees billing metadata only, never clinical readings |
| PWA | Install on Android Chrome; launch offline after first visit | App opens from home screen; cached shell works; uncached network features explain offline state |
| Responsive | Test narrow Android screen, tablet and desktop | No clipped controls, unreadable text or horizontal overflow |
| Accessibility | Keyboard navigation, labels, contrast and zoom | Controls are operable and understandable without relying on color alone |

Record each test as **Pass / Fail / Blocked**, with browser/device, date, tester and a sanitized note. Fix all critical/high severity issues before release.

## Release blockers

- No production data until RLS and cross-account isolation have been independently verified.
- No live payments until Paystack test-mode lifecycle, signature verification, webhook retries/idempotency, refunds and cancellation are verified.
- No public launch until all privacy/terms placeholders are replaced and reviewed by qualified counsel/privacy professional for applicable markets, including Nigeria where relevant.
- No claim of medical validation, diagnosis, treatment guidance, regulatory approval or security certification.
- Keep `billing-config.js` with `enabled: false` until all payment and legal gates are met.
