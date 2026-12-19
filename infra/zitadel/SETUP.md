# Zitadel setup runbook

Every setting made in the console, in order, so the VPS instance
(`zit.luporatech.com`, plan step 4) is set up the same way. Filled in as each
item of the step 2 learning checklist is done. Secrets never go here.

## 0. Instance

| Setting | Local | VPS |
|---|---|---|
| Version | v4.20.8 | v4.20.8 |
| Issuer | `http://localhost:8080` | `https://zit.luporatech.com` |
| First org | `ZITADEL` (created by setup) | same |

## 1. Admin account

1. Sign in as `zitadel-admin@zitadel.localhost`.
2. Create your own human user in the `ZITADEL` org with your real email.
3. Give it the instance role **IAM Owner** (Default settings → Managers).
4. Sign out, sign in as yourself, set up MFA.
5. Deactivate `zitadel-admin` (Users → zitadel-admin → Deactivate).

Done locally 2026-12-03: own user `Festo` is IAM Owner with TOTP;
`zitadel-admin` deactivated (kept, not deleted, as a way back).

## 2. Organisations

| Org | Purpose |
|---|---|
| `ZITADEL` | Instance administrators only. No apps, no customers. |
| `Lupora` | Owns the `festoug` project and holds festoug.com users (sign-ups get `customer`). Set as the **default org**, so a sign-up with no org context never lands in `ZITADEL`. |
| `Acme (test customer)` | Practice for the B2B pattern: one org per business customer, with the project granted to it. |

Festo's festoug.com admin login is a separate user in `Lupora` (not the
instance admin `Festo`), with its own MFA.

1. Org switcher (top left) → **+ New organization** → `Lupora`.
2. In `Lupora`: Organization → **Set as default**.
3. Org switcher → **+ New organization** → `Acme (test customer)`.
4. In `Lupora`: Users → New → the festoug admin user (own email, own password, TOTP at first sign-in).

Done locally 2026-12-03: all three orgs active, `Lupora` is the default,
`festo.admin` in `Lupora` with verified email and a password.

## 3. Project and app `festoug`

Decisions: the server-side code flow with a client secret **and** PKCE; one
app per instance (local: localhost + development mode; VPS: staging + www,
no development mode); no role means customer, so new sign-ups can sign in
without an assigned role; roles and user info travel in the ID token; no
refresh tokens (festoug keeps its own session).

In `Lupora`:

1. Projects → **Create** → name `festoug`.
2. Project → **General → Settings** (v4.20.8 labels):
   - **Return user roles during authentication**: on
   - **Only authorized users can authenticate**: off
   - **Authentication is restricted to users from organizations that have
     been granted access to this project**: off

   Save.
3. Project → **Roles** → add `admin` (display name "Admin") and `customer`
   ("Customer").
4. Project → **Applications** → New → name `festoug-web`, type **Web**,
   authentication method **CODE** (client secret, Basic).
   - Redirect URI: local `http://localhost:3000/api/auth/callback`;
     VPS `https://staging.festoug.com/api/auth/callback` and
     `https://www.festoug.com/api/auth/callback`.
   - Post-logout URI (no trailing slash; the code must send it exactly):
     local `http://localhost:3000`; VPS `https://staging.festoug.com` and
     `https://www.festoug.com`.
   - **Development mode**: local on, VPS off.
5. On create, Zitadel shows the client secret **once**. Put the client ID
   and secret straight into festoug's `.env.local` as `ZITADEL_CLIENT_ID`
   and `ZITADEL_CLIENT_SECRET` (plus `ZITADEL_ISSUER=http://localhost:8080`).
   Never in chat or git. Lost it? App → Regenerate secret.
6. App → **Token settings**: auth token type Bearer; **User roles inside ID
   token** on; **User info inside ID token** on. Save.
7. App → **Redirect settings**: confirm the URIs from step 4.

## 4. Roles and grants

1. Role Assignments (in `Lupora`) → New → user `festo.admin` → project
   `festoug` → role `admin`.
2. Project `festoug` → **Grants** → New → organisation `Acme (test
   customer)` → role `customer`. Acme's own admins can then give their
   users access without seeing Lupora's users.

Done locally 2026-12-03 (sections 3 and 4): project, roles, app
`festoug-web` and its settings as above; `festo.admin` holds `admin`; Acme
granted `customer`; `.env.local` holds the three `ZITADEL_*` keys (mode 600).

## 5. Login policy

Decisions (2026-12-03): a strict instance default, which `ZITADEL` and
`Acme` follow (Acme users are invited by Acme's own admins); one override
in `Lupora`, the only org open to public sign-up.

| Setting | Instance default | `Lupora` override |
|---|---|---|
| Username + password | on | on |
| Register (self sign-up) | off | **on** |
| Organization registration | off (no strangers creating orgs) | off |
| Force MFA | **on** | off |
| Ignore unknown usernames | on | on |
| Second factors | TOTP, U2F | TOTP, U2F |
| Multifactors | Passwordless (passkey) | Passwordless (passkey) |
| OTP email / SMS | off | off |
| Password complexity | min 12, no character-class rules | inherits |
| Lockout: password attempts | 5 | **0** (never) |
| Lockout: OTP attempts | 5 | 5 |
| Disable login with email | off (email login allowed) | inherits |
| Hide password reset | off | inherits |
| Allow domain discovery | off (on when B2B goes live) | inherits |
| Lifetimes | Zitadel defaults | inherits |
| Password expiry | off | inherits |

Why:
- Min length beats composition rules (NIST 800-63B); `Password1!` passes
  composition rules.
- Lockout in v4.20.8 has no unlock timer: a locked user stays locked until
  an admin unlocks them or the password is reset. On a public site anyone
  who knows a username could lock that customer out, so Lupora has no
  password lockout. Brute force is handled by proxy rate limiting (plan
  step 4) and MFA. Admins keep lockout at 5, since another admin can
  unlock them.
- Force MFA can only be set per org, not per role. Lupora customers are
  not forced. festoug (plan step 3) accepts the `admin` role only when the
  ID token's `amr` shows MFA; otherwise the user is treated as a customer.
  `festo.admin` sets up TOTP.
- Email OTP waits for SMTP (section 8); there is no SMS provider.
- festoug also refuses `email_verified=false` in the ID token.

Console:
1. **Default settings** → Login Behavior and Security / Password Complexity
   / Lockout: set the instance default column. Save each.
2. Org `Lupora` → **Settings** → Login Behavior and Security → override →
   Register on, Force MFA off, same factors. Save.
3. `Lupora` → Settings → Lockout → override → password attempts 0, OTP 5.
   Save.
4. Sign in as `festo.admin` → set up TOTP.

Watch out in step 2: "Force MFA for local authenticated users only" is not
"off". It forces MFA on every password user. Both Force MFA boxes stay
unticked in Lupora.

Done locally 2026-12-03, checked in the projections: instance default and
Lupora login and lockout rows as in the table; complexity min 12 with no
class rules; `festo.admin` TOTP ready (sign-in with TOTP tested).

## 6. Identity providers

Decisions (2026-12-03):
- Google and GitHub, added in the **Lupora org** only. ZITADEL admins and
  Acme keep password + MFA.
- New OAuth clients just for Zitadel (Better Auth's are deleted at
  cutover), one per environment, so a leaked local secret cannot open the
  live site.
- Owners: local clients under Festo's personal Google/GitHub; VPS clients
  under Lupora (Google Cloud project in the luporatech account, GitHub
  OAuth App under luporatech), so live users see Lupora on the consent
  screen.
- Zitadel's **Google** and **GitHub** templates (scopes `openid email
  profile` / `read:user user:email`).
- Per provider: account creation on, automatic creation on, account
  linking on, auto-linking **by email** on, automatic update **off**
  (festoug keeps the profile). In v4.20.8 auto-linking only matches a
  user with a *verified* email and prompts the user; it never links
  silently, and shows no prompt when several users match.
- `festo.admin` never links Google or GitHub: the admin role needs MFA in
  `amr`, and a social sign-in would drop it to customer.

Callback URL (Zitadel shows it on the provider form): local
`http://localhost:8080/idps/callback`; VPS
`https://zit.luporatech.com/idps/callback`.

Console, per provider (in `Lupora` → Settings → Identity Providers):
1. Pick the template, copy the callback URL from the form.
2. Create the OAuth client at Google/GitHub with that callback; copy the
   client ID and secret straight into the Zitadel form (never chat, git
   or a file).
3. Set the account options above. Save, then **activate** the provider.

Watch out: set the optional account options **before the first Save**.
Activating does not save them, and the first GitHub save dropped
automatic creation and auto-linking; they had to be set again on the edit
page.

Google specifics: Google Cloud project with **no organization** (local);
Google Auth Platform → Branding (app name without parentheses), Audience
**External / Testing** with your Gmail as a test user (only listed users
can sign in), no extra scopes (`openid email profile` need no review).
Client type **Web application**, no JavaScript origins, one redirect URI.
VPS: publish the app to **Production** before launch, or only test users
can sign in.

Done locally 2026-12-04, checked in the projections: GitHub and Google
active in `Lupora`, linked to its login policy; creation and linking
allowed, automatic creation on, automatic update off, auto-linking by
email; scopes as above.

## 7. Branding

Decisions (2026-12-05): festoug's Forest Luxe brand as the **instance
default**, so every org's login looks the same (no org override); theme
**Auto** (follows the visitor's system); no custom font; login name suffix
hidden; "Powered by Zitadel" watermark off. Colours from
`src/app/globals.css`; logos are PNG from `public/brand/` (SVG is not
supported in emails).

| Setting | Light | Dark |
|---|---|---|
| Background | `#F3EAD4` | `#071F18` |
| Primary | `#123B2C` | `#A7F3D0` |
| Warn | `#A32D32` | `#F5B1B1` |
| Font | `#08251D` | `#F6F3E8` |
| Logo | `logo-lockup-horizontal-light.png` (green) | `logo-lockup-horizontal-dark.png` (cream) |
| Icon | `logo-app-icon-192.png` | `logo-app-icon-192.png` |

The file suffix names the **theme**, not the logo colour: `-light.png` is
the dark-green logo for the light theme.

Console: **Default settings** (top right) → Branding (URL
`/ui/console/instance?id=branding`).
1. Pick Light Mode / Dark Mode under the theme buttons; Logos and Colors
   apply to the selected one.
2. Colours: click the hex, type it in the picker, Enter, then the ✓ button.
   Each change saves at once ("Policy set successfully").
3. Logos: **+** → choose the file (max 524 kB). Wrong file? Hover → trash.
4. Advanced Behavior: tick Hide Loginname suffix and Hide Watermark.
5. Theme buttons: Auto Mode.
6. **Apply settings**. Until then everything is only a preview.

Watch out:
- An expired console session keeps the page open, but every save fails
  silently. No "Policy set successfully" means nothing was saved:
  reload and sign in again.
- Auto Mode is stored as `theme_mode 0` in v4.20.8 (Light-only is 1), so
  0 in the projection is correct.
- Login V2 caches branding briefly; reload the login page to see changes.

Done locally 2026-12-05, checked in the projections: the active label
policy (state 1) matches the table, all four assets match the files by
hash, suffix hidden, watermark off, Auto; Login V2 shows the brand in
light and dark.

## 8. SMTP

Decisions (2026-12-05):
- Local: Generic SMTP pointing at the Mailpit container (`mailpit:1025`, TLS
  off, no password; Zitadel v4.20.8's UI requires a non-empty `User` field on
  Generic SMTP, which Mailpit ignores when `Password` is blank).
- VPS: Resend SMTP (or another free SMTP provider if Resend's free plan
  allows only one verified domain and `festoug.com` already uses it).

Console (**Default settings** → SMTP Provider → **+ New** → Generic SMTP):
1. Step 1 (Provider): TLS **off**, Description `Local Mailpit`, Host and Port
   `mailpit:1025`, XOAUTH2 off, User `FestoUG` (required by the form),
   Password blank. Continue.
2. Step 2 (Sender): Sender Email Address `noreply@festoug.local`, Sender Name
   `FestoUG`, Reply-to blank. Continue.
3. Step 3 (Save): click **Test** and confirm the message lands in Mailpit
   (`http://localhost:8025`), then **Create**.
4. Step 4 (Next Steps): confirm active (the screen shows **Deactivate**,
   meaning it is already active), then **Close**.

Done locally 2026-12-05, checked in the projections (`smtp_configs6` state 1,
`mailpit:1025`, `tls=false`) and Mailpit inbox (`Test email` received from
`noreply@festoug.local`).

Watch out (discovered during Step 3 end-to-end testing, 2026-12-12):
- **Mailpit SMTP AUTH:** Zitadel's Generic SMTP wizard requires a non-empty
  `User` field and sends `AUTH` over plain local SMTP; Mailpit rejects it
  with `502 Command not implemented` unless `MP_SMTP_AUTH_ACCEPT_ANY=true`
  and `MP_SMTP_AUTH_ALLOW_INSECURE=true` are set (configured in
  `infra/zitadel/docker-compose.mailpit.yml`).
- **Login V2 email verification:** `zitadel-login` v4.20.8 skips email
  verification on self-registration unless `EMAIL_VERIFICATION=true` is set
  on the `zitadel-login` container (configured in
  `docker-compose.mailpit.yml` locally; **must also be set on the VPS in Step 4**).
- **Org scoping:** Set `ZITADEL_ORG_ID` in the app's env (`402238591410896900`
  for local `Lupora`) so `/api/auth/login` requests `urn:zitadel:iam:org:id:<id>`
  and `ZITADEL` instance-admin accounts cannot accidentally sign into `festoug`.

End-to-end verified locally 2026-12-12 against `http://localhost:3000`:
- `festo.admin` (`Lupora`, TOTP MFA) → `ADMIN` in `festoug-db` → lands on `/admin`;
  SHA-256 `token_hash` stored in `session`; Sign out clears both DB session and Zitadel session.
- New customer self-registration (`festoudemy@gmail.com`) → verification email
  received in Mailpit (`http://localhost:8025`) → verified in Login V2 → `CUSTOMER`
  in `festoug-db` → lands on `/dashboard`.

## 9. Actions v2

_Deferred (optional learning item; not required for festoug.com login)._ Can
be revisited later with a sign-up webhook target/execution via Zitadel's
Actions v2 API.

## 10. Machine user and API

Decisions (2026-12-07):
- Scoped to the `Lupora` org (never instance-wide), so a leaked token can
  never touch instance admins in `ZITADEL` or other customer orgs.
- Use **Org User Manager** on the VPS (least privilege: list/deactivate
  `Lupora` users only, base for later ban sync). Locally tested with
  `ORG_OWNER` in `Lupora`; tighten to `ORG_USER_MANAGER` before VPS setup.
- Token type `Bearer` with a time-limited PAT stored only in `.env.local` as
  `ZITADEL_SERVICE_PAT` (never committed or pasted in chat).

Console (in `Lupora`):
1. **Users** → **Service Accounts** (v4.20.8 label) → **+ New**:
   Username `festoug-service`, Name `FestoUG Service`, Access Token Type
   `Bearer` → **Create**.
2. Open `festoug-service` → **Personal Access Tokens** → **+ New** → set
   expiration → **Add** → save straight into `.env.local` as
   `ZITADEL_SERVICE_PAT`.
3. **Organization** → **+** (Administrators) → `festoug-service` →
   **Org User Manager** → **Add**.

Done locally 2026-12-07, verified in `projections.org_members4` and with a
live `POST http://localhost:8080/v2/users` call: `HTTP 200`, returned only
`Lupora`'s 2 users (`festoug-service`, `festo.admin`), confirming org
isolation from `ZITADEL`.
