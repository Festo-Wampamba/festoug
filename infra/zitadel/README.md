# Local Zitadel

The identity server festoug.com signs in against during development (VPS
plan step 2, `docs/vps-migration/PLAN.md`). Production runs the same pinned
version at `zit.luporatech.com`.

| What | Where |
|---|---|
| Console | http://localhost:8080/ui/console |
| Login V2 | http://localhost:8080/ui/v2/login |
| OIDC discovery | http://localhost:8080/.well-known/openid-configuration |
| Mailpit (caught emails) | http://localhost:8025 |

Everything binds to 127.0.0.1 only.

## Files

- `docker-compose.yml`: upstream file from the Zitadel repo, unchanged
  (source tag in its header). Zitadel API, Login V2, Postgres, Traefik.
- `docker-compose.mailpit.yml`: local mail catcher, kept separate so the
  upstream file stays untouched.
- `.env.example`: settings template. The real `.env` is never committed.
- `SETUP.md`: every setting made in the console, to repeat on the VPS.

## First run

```bash
cp infra/zitadel/.env.example infra/zitadel/.env
chmod 600 infra/zitadel/.env
```

Fill the `<...>` values in `.env` (the commands are next to each one), then:

```bash
pnpm zitadel:up
```

`ZITADEL_MASTERKEY` encrypts secrets stored in Zitadel's database. Changing
it later makes the existing data unreadable: keep it for the life of the
instance.

First sign-in: `zitadel-admin@zitadel.localhost` with Zitadel's published
default password `Password1!`. Create your own admin, then deactivate this
one (see `SETUP.md`).

## Day to day

```bash
pnpm zitadel:up     # start (waits until healthy)
pnpm zitadel:down   # stop, data kept
```

Start over from nothing (deletes all Zitadel data):

```bash
docker compose --project-directory infra/zitadel -f infra/zitadel/docker-compose.yml -f infra/zitadel/docker-compose.mailpit.yml down -v
```

## Upgrading

Download `deploy/compose/docker-compose.yml` at the new tag, diff it against
this one, replace it (keep the header), and bump `ZITADEL_VERSION` in `.env`
and `.env.example`. The VPS moves to the same tag.
