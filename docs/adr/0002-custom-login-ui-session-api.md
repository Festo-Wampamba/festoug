# Native Custom Login UI on Zitadel Session API v2

Status: accepted (2026-12-29)

To faithfully render the FestoUG Forest Cabin frosted-glass Sign In / Sign Up UI (with leading input icons, inline show/hide password eye toggle, underline tabs, and social login triggers) directly inside `festoug`'s repo and release pipeline (`staging` → `main`), `festoug.com/auth/signin` uses Zitadel's official Session API v2 (`/v2/sessions`) and User Service v2 instead of only redirecting to the stock `zitadel-login` container.

## Considered Options

- **Keep stock `zitadel-login` redirect:** Zero extra backend code, but the stock container does not support the full-bleed forest cabin glass layout or a password visibility toggle without maintaining a forked Docker image.
- **Fork and rebuild `zitadel-login`:** Shared across every Lupora app, but requires rebasing, rebuilding, and hosting a custom Next.js Zitadel image on every Zitadel v4 security release.
- **Native Custom Login UI via Zitadel Session API v2 (chosen):** Zitadel remains the sole source of truth for password verification, password policies, email verification, TOTP MFA, and external IdPs; `festoug` never stores passwords and deploys auth UI updates normally with the app.

## Consequences

- Requires a scoped Zitadel service-user Personal Access Token (`ZITADEL_LOGIN_PAT`) in the runtime environment (staging & production) authorized to manage sessions and users inside the configured org (`ZITADEL_ORG_ID`).
- Zitadel's own Management Console (`/ui/console`) continues using the official `zitadel-login` UI gated by Cloudflare Access (`Festo Only`), keeping instance administration completely isolated from the public app.
- Until `ZITADEL_LOGIN_PAT` is present in an environment, `/auth/signin` keeps a clean fallback button pointing to `/api/auth/login` so local dev or unconfigured environments remain usable.
