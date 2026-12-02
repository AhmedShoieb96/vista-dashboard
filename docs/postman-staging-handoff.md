# Vista Hub staging Postman handoff

The staging server is deployed from the current `main` commit. Feature-quota, admin, Tencent Chat, SMS, and Apple Maps endpoints are available on staging. Apple Maps remains disabled until its external credentials are provisioned and verified.

## Import and base URLs

Import these files into Postman:

1. `vista-hub.staging.postman_environment.json`
2. `vista-hub.postman_collection.json`

Select **Vista Hub - Staging** as the active environment. Its safe public values are:

- Base URL: `https://api-staging.vistahub.bond`
- Mobile API: `https://api-staging.vistahub.bond/api/v1`
- Admin API: `https://api-staging.vistahub.bond/api/admin/v1`

The collection contains 27 folders and 118 requests, and keeps the Postman Collection v2.1 schema. The first folder contains `GET /up` and `GET /` reachability checks. The environment contains 38 variables; all credential/token values remain empty.

## Safe run order

1. Run `00 - Health / Setup`.
2. Run `01 - Guest` to create one guest session. The response captures `guest_session_id` and the runtime guest token without printing it.
3. Run `02 - Mobile OTP Authentication / Request OTP` with one E.164 phone number. Staging uses `OTP_DRIVER=tencent`; Tencent Global SMS delivers the code to the phone. Enter the received four-digit code temporarily in `otp_code`, then run `Verify OTP`. Never commit, share, or echo the code.
4. Successful OTP verification captures `mobile_token` and `user_public_id`. Authenticated mobile requests use `Authorization: Bearer {{mobile_token}}`.
5. Run read-only mobile lists first. The database is fresh, has migrations and roles/permissions only, and has no demo users, trips, groups, or guides. Create data only when a provisioned test account and disposable test plan exist.
6. Run provider-dependent requests only to confirm their documented disabled/unavailable response.

Use Postman’s environment **Reset** action before a new flow. Runtime IDs and tokens are intentionally empty in the exported environment.

## Mobile authentication

`Request OTP` captures `challenge_id` from `data.challenge_id`; it does not expect an OTP in the response. `Verify OTP` uses `{{challenge_id}}` and `{{otp_code}}`, then captures `data.token` and `data.user.public_id`. The collection asserts that the user resource does not expose an internal numeric `id`.

Google and Apple requests contain empty runtime placeholders. They require real provider-issued tokens from a configured mobile client and are disabled in the current staging deployment; no provider token is included here.

## Admin authentication

Admin APIs use the separate Laravel session guard. Run `Get CSRF Cookie` first with Postman cookie persistence enabled. The test script captures the URL-decoded `XSRF-TOKEN` cookie into `admin_csrf_token`; the login and mutation requests send `X-XSRF-TOKEN` and rely on the cookie jar. Do not convert this flow to a bearer token.

Exactly one active staging super-admin is provisioned. Its generated credentials are handed off only through `/home/ubuntu/vista-hub-staging-admin.txt` on the staging host (mode `600`); do not copy the password into Postman, Git, documentation, logs, or chat. Admin Postman requests use the CSRF/session flow described above.

## Dynamic identifiers and mutations

The collection uses public ULIDs captured at runtime: `trip_id`, `group_id`, `invitation_id`, `guide_id`, `schedule_id`, and `user_public_id`. It has no fixed numeric resource paths. Dynamic captures come from `data.public_id` or the documented nested public-ID fields.

Trip, group, invitation, schedule, ownership, credential rotation, member removal, and deletion requests are available for an authorized disposable test flow. They are not part of the safe empty-database smoke sequence. The before/after webhook requests are provider-only correlation fixtures and must not be configured as live callbacks.

## Feature limits

After deployment, `GET {{api_base}}/me/features` reports the mobile user's effective limits and UTC-day usage. Admin feature requests require the existing cookie/CSRF flow plus `feature-limits.view` or `feature-limits.manage` permission. `feature_key` defaults safely to `translation`, `feature_daily_limit` to `5`, and `feature_limit_mode` to `custom`.

For `mode=unlimited` or `mode=inherit`, remove `daily_limit` from the Postman body before sending. Every seeded catalog default is unlimited, so merely deploying the quota system does not restrict existing users.

## Provider status

- Tencent SMS: **DONE**; `OTP_DRIVER=tencent`; staging uses SDKAppID `2400005100`, template `2936016`, and the public/default sender because custom `SignName` and `SenderId` are blank. Physical handset delivery has been human-confirmed.
- Apple Maps Server API: selected but disabled until a Team ID, Maps Key ID, and server-side `.p8` key are installed; China live validation is blocked by credentials.
- Tencent Maps: temporarily retained as an explicit disabled rollback driver pending a successful Apple China smoke test; there is no automatic fallback.
- Tencent Chat: **DONE for staging**; provider authentication, credentials, one real C2C message, one real group message, all four callbacks, persistence, idempotency, and membership synchronization were verified. Production still requires HTTPS and webhook authentication.
- Hunyuan translation: **LATER / REPLACEMENT DECISION PENDING**; no staging request was sent and no obsolete TMT `TextTranslate` replacement was added.
- ASR: **LATER / OUT OF SCOPE**; no confirmed Vista Hub requirement or endpoint exists.
- Google and Apple sign-in: disabled until provider configuration and real client-issued tokens exist.
- HTTPS/domain: **DONE**; staging is served at `https://api-staging.vistahub.bond`. Remove any HTTP IP fallback from clients.

## Safe checks and handoff

The deployed `/up` endpoint returns HTTP 200 locally and publicly. Expected unauthenticated behavior is HTTP 401 for mobile protected routes such as `/api/v1/auth/me`; provider-disabled endpoints should return their documented non-success response without exposing credentials. Do not print response bodies from OTP or credential endpoints.

The backend has PostgreSQL and Redis bound to loopback, Nginx serves `/var/www/vista-hub-backend/public`, and PHP-FPM uses `/run/php/php8.5-fpm.sock`. The persistent queue worker is `vista-hub-queue.service`; no scheduler tasks are currently registered.

Team handoff: mobile developers import the collection and staging environment, run health → guest → OTP, and use the captured `mobile_token` for authenticated API work. After the sprint commit is deployed, mobile should read `/me/features` and handle `FEATURE_LIMIT_REACHED` separately from auth throttles. React admin developers must obtain a provisioned staging admin account and expose feature defaults and user overrides through the cookie/session flow. Platform owners must install the Apple Maps `.p8` outside the repository, configure its path, run `apple-maps:check`, and retain Tencent Maps until all six China checks pass. No secrets are present in either Postman artifact or this handoff.

Before enabling a finite `chat.messages` limit, platform owners must deploy HTTPS, configure the Tencent callback URL and authentication token, enable C2C/group before- and after-send callbacks, choose a fail-closed before-send timeout policy, and prevent clients from disabling callbacks. Normal Vista API limits use `FEATURE_LIMIT_REACHED`; Tencent SDK message denials surface the callback's safe provider error instead.
