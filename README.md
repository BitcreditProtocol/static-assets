# static-assets

Static assets and standalone sites for Bitcredit projects.

Published content is isolated by deployment:

- [`static/`](static/) is the deployment root for the existing static-assets domain. Configure that Cloudflare Pages project with root directory `static` and build output directory `.`.
- [`sites/`](sites/README.md) contains independent website deployment roots.
- [`workers/`](workers/README.md) holds the Cloudflare Worker configuration of the sites that GitHub Actions deploys, currently the eBills link sites.

The repository root must never be used as a deployment root or build output directory. See the [sites deployment guide](sites/README.md) for the wallet and eBills Universal/App Link configuration and validation steps.

## Wallet minimum supported version

| Wallet environment | Path under `static/` |
| --- | --- |
| Development | [`wallet/min-version/dev/min-supported-version.json`](static/wallet/min-version/dev/min-supported-version.json) |
| Staging | [`wallet/min-version/staging/min-supported-version.json`](static/wallet/min-version/staging/min-supported-version.json) |
| Production | [`wallet/min-version/prod/min-supported-version.json`](static/wallet/min-version/prod/min-supported-version.json) |

## eBills minimum supported version

The eBills app reads `https://static.bit.cr/ebills/min-version/<environment>/min-supported-version.json` at start-up and asks for an update below that version. The value is a plain `MAJOR.MINOR.PATCH`, checked by `scripts/validate-min-versions.mjs`.

| eBills environment | Path under `static/` |
| --- | --- |
| Development | [`ebills/min-version/dev/min-supported-version.json`](static/ebills/min-version/dev/min-supported-version.json) |
| Staging | [`ebills/min-version/staging/min-supported-version.json`](static/ebills/min-version/staging/min-supported-version.json) |
| Production | [`ebills/min-version/prod/min-supported-version.json`](static/ebills/min-version/prod/min-supported-version.json) |

## Dashboard minimum supported version

The Wildcat dashboard's minimum supported version is served at `https://static.bit.cr/dashboard/min-version/<environment>/min-supported-version.json`. The value is a plain `MAJOR.MINOR.PATCH`, checked by `scripts/validate-min-versions.mjs`. The dashboard is a web app on another origin, so these files are served with `Access-Control-Allow-Origin: *` (`static/_headers`).

| Dashboard environment | Path under `static/` |
| --- | --- |
| Development | [`dashboard/min-version/dev/min-supported-version.json`](static/dashboard/min-version/dev/min-supported-version.json) |
| Staging | [`dashboard/min-version/staging/min-supported-version.json`](static/dashboard/min-version/staging/min-supported-version.json) |
| Production | [`dashboard/min-version/prod/min-supported-version.json`](static/dashboard/min-version/prod/min-supported-version.json) |
