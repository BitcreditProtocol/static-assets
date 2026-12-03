# Workers

Sites deployed as Cloudflare Workers by [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml). Each Worker serves one directory under [`sites/`](../sites/README.md) as static assets and has no script.

| Site | Worker | Configuration |
| --- | --- | --- |
| `app-staging.bit.cr` | `app-staging-bitcr` | [`app-staging.bit.cr/wrangler.jsonc`](app-staging.bit.cr/wrangler.jsonc) |
| `app.bit.cr` | `app-bitcr` | [`app.bit.cr/wrangler.jsonc`](app.bit.cr/wrangler.jsonc) |

The wallet sites and `static/` are still Cloudflare Pages projects connected to this repository, and deploy by themselves.

## What runs when

| Event | Result |
| --- | --- |
| Push to `master` that touches a deployed site, this directory or the workflow | Deploys every site. Wrangler uploads only the files that changed. |
| Commit on a pull request touching the same paths | Updates the Preview `pr-<number>` of each site and comments the links. |
| Pull request closed | Deletes its Previews. |
| **Run workflow** on `master` | Redeploys `master` as it is. |

The deployment does not validate anything; the `Validate` workflow checks every pull request.

## Previews

A Preview is Cloudflare's per-branch copy of a Worker ([Worker Previews](https://developers.cloudflare.com/workers/previews/), in open beta). Its URL is `pr-<number>-<worker>.<account subdomain>.workers.dev`, stays the same for the life of the pull request and is public. The apps claim only `app.bit.cr` and `app-staging.bit.cr`, so a link on a Preview host shows the browser fallback page and never opens the app.

A Preview may have no URL until its Worker has been deployed to production once. Pull requests from forks and from Dependabot get no Preview, because they get no secrets.

## Setup, once

Create an account-owned Cloudflare API token (**Manage Account → Account API Tokens**) with two policies, and add it and the account ID as the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`:

| Scope | Permission | Needed for |
| --- | --- | --- |
| Entire Account | **Workers → Admin** | Creating a Worker that does not exist yet. **Editor** is enough once every Worker here exists. |
| Specified Domains: `bit.cr` | **Workers Routes → Edit** | Attaching or changing a custom domain. |

See [Workers roles and permissions](https://developers.cloudflare.com/workers/authorization/workers/). The Workers roles reach no other product, such as Pages, KV or R2.

A deployment creates the DNS record and the certificate of the host named in `routes`. In CI, Wrangler does this without asking, and replaces an existing DNS record or another Worker's claim on that host, so a wrong `pattern` takes a live site over.

## Local checks

```sh
npx wrangler deploy --dry-run --config workers/app-staging.bit.cr/wrangler.jsonc   # uploads nothing
npx wrangler dev --config workers/app-staging.bit.cr/wrangler.jsonc                # serves the site as the Worker would
```

The workflow pins the Wrangler version in its `WRANGLER` variable. Previews need 4.135.0 or newer.

## Adding a site

Add `<host>/wrangler.jsonc` here, then add the host to the `paths` list and to the `matrix` in the workflow. Check the `pattern` in `routes` before merging, for the reason given under Setup.
