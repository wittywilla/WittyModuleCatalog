# WittyModuleCatalog

The list of modules a [WittyMediaServer](https://github.com/wittywilla/WittyMediaServer) can install: one signed file, `catalog.json`, saying which modules exist, every version of each, what each is for, what it asks for, which servers it fits and where its files are. You read it through the store in the app. You only need this repository to list a module. WittyMediaServer's site is https://wittymediaserver.com.

<!-- pictures -->

![The module store in WittyMediaServer](docs/images/module-store.webp)

<sub>What a server makes of this list: its store, here from a local test catalogue.</sub>

![The Modules page in Settings](docs/images/settings-modules.webp)

<sub>Settings, Modules, in WittyMediaServer.</sub>

<!-- /pictures -->

## What it does

A server's store reads this list. Modules stay in their own repositories, and this one holds none of their code.

The catalogue only **offers**. What runs is decided by the signed checksum list and manifest in each module's own release, and an install is refused if they disagree with the catalogue. So this repository can't make anything run on anyone's server, and its signature doesn't vouch for more than the list.

## How it fits

Each server takes one module API, with no backwards compatibility: WittyMediaServer 0.9 takes module API 6 only, made for 0.9.0-alpha through 0.9.x, and a 0.8 server takes API 5, made for 0.8.0-alpha through 0.8.x. This list can hold both lines side by side, and each server picks its own. A 0.9 server never offers a version made for 0.8: a module with no 0.9 version yet shows as **Not available yet** in its store, and one already installed is turned off, with nothing it saved lost, until it's updated. WittyModule is listed with no versions, because it's a library that reaches a server inside the modules built with it.

## How to get it

You don't fetch it by hand. A server's store reads it: **Settings → Module store**, on the **Browse** tab, with **Install**.

It's published at `https://github.com/wittywilla/WittyModuleCatalog/releases/download/catalog/catalog.json`, with `catalog.json.sig` and the module icons beside it. They're replaced whenever `catalog.json` or an icon changes on `main`.

## What it needs

Nothing to read. To change it:

- Go, for the `wittymodule` tool in [WittyModule](https://github.com/wittywilla/WittyModule), whose `Catalog` is the code that reads and checks this file.
- Node.js, for the icon and API scripts.

## Platforms

There's no program here: the file is the same for a server on any system. The scripts are run on Linux by the GitHub workflows.

## Building and testing

CI checks the file and the icons:

```bash
go run github.com/wittywilla/wittymodule/cmd/wittymodule@v0.5.4 catalog-check catalog.json
```

```bash
node scripts/make-icons.mjs --check
```

```bash
node --test scripts/check-api.test.mjs
```

```bash
node scripts/check-api.mjs catalog.json
```

`check-api.mjs` checks what `catalog-check` leaves to the server: that every version's module API is one a server takes (5 for 0.8 servers and 6 for 0.9 servers, listed side by side during the changeover), that a version a server installs names a `minServer` that reads its `sdui.json`, that an API 6 version is made for 0.9 (`minServer` 0.9.0-alpha or later, `maxServer` one series such as `0.9.x`, never `0.x`, and a `status`), that every version a server installs has its `integration` summary, within the limits a server holds it to, and that a version's `status` is one a server knows, with the `statusNote` an unfinished one needs. It also notes which modules have no version for the newest server yet, which modules' newest version is for an older module API, and which versions have no `ui` summary. With `--require-newest` (publish passes it when the repository variable `REQUIRE_NEWEST` is `true`, set once the server's release branch is cut), a first-party module with no version for the newest server fails the check instead of being noted. The command before it runs its own tests.

**How it changes.** `scripts/refresh.sh` looks at every listed module's GitHub releases and adds any version not yet listed, once that release's signature checks out. The **refresh** workflow runs it four times a day, and when asked from the Actions tab. **publish** then signs the new file and puts it on the `catalog` release.

**To list a new module,** add it to `catalog.json` by hand with `"versions": []` and raise `serial`, or run:

```bash
go run github.com/wittywilla/wittymodule/cmd/wittymodule@v0.5.4 catalog-add -catalog catalog.json -pub <module public key> <folder of its release files>
```

Versions are never edited after they're listed. To take one back, set `withdrawn` on it, as well as using the withdraw workflow in the module's own repository, and raise `serial`.

**Icons.** Each module's icon is `icons/<id>.png`, drawn by WittyMediaServer's `scripts/genicon`, the one generator for every logo and icon of the family (its `docs/BRAND.md`): the family's dark rounded tile (the apps' and the website's), with a glow and one simple mark in the module's category colour, and the server's amber dot in the corner. Never a console's, disc format's, service's or anyone else's logo.

`scripts/sync-brand.sh` draws them all (with a WittyMediaServer checkout beside this one, or `WITTY_SERVER` set to one) and then runs `node scripts/make-icons.mjs`, which writes each one's size and SHA-256 into `catalog.json`; `--check` on either fails if anything disagrees. A new module needs a mark added to `internal/brandart/modules.go` in WittyMediaServer first, and an icon that changes needs `serial` raised.

In `catalog.json` an icon's `url` is only its file name. The catalogue's addresses are relative to the catalogue itself, and a GitHub release can't hold folders, so **publish** uploads the icons flat beside `catalog.json`. An icon isn't signed on its own: the signed catalogue gives its SHA-256.

The format is in WittyModule's [specification](https://github.com/wittywilla/WittyModule/blob/main/docs/SPEC.md), section 18, and explained in Making a module, in **Help** inside WittyMediaServer.

## What an entry for a version needs

A version is listed the usual way, by `scripts/refresh.sh` or `catalog-add`, from a signed release. Its fields come from that release's `module.json`, `sdui.json` and `integration.json`, which an install checks them against; nobody types them in by hand.

| Field | What it is |
|---|---|
| `api` | `6` for the 0.9 line; `5` for the 0.8 line, until it is pruned at 0.9.1. |
| `minServer` | `0.9.0-alpha` or later for API 6 (`0.8.0-alpha` or later for API 5): the first server that takes it. `check-api.mjs` refuses an earlier one. |
| `maxServer` | The series it was made for: `0.9.x` for API 6 (`0.8.x` for API 5). A 0.9 server reads it as written, and `check-api.mjs` refuses `0.x` or `*` on API 6. |
| `delivery` | `helper`, `program` or `web`. A `library` (such as WittyModule) is never installed on its own and has no versions here. |
| `license` | `AGPL-3.0-or-later` for the project's own modules. |
| `platforms` | Every archive holds `module.json`, `sdui.json` and `integration.json` at its root, covered by the release's signed checksum list like every other file. The catalogue doesn't name them: the server reads them from the installed version's folder. |
| `status`, `statusNote` | How finished it is, copied from the manifest when it says. See below. |
| `ui` | A summary of its `sdui.json`. See below. |
| `integration` | A summary of its `integration.json`. See below. |

Before listing one, check the release with `wittymodule check` on the module's folder, which requires and checks `sdui.json` and `integration.json`. The workflows here run WittyModule v0.5.4, pinned in `ci.yml`, `publish.yml` and `scripts/refresh.sh`. The numbers in `check-api.mjs` are raised in the same change as the first version of a newer API.

### What it adds to the apps, and how finished it is: `ui` and `status`

Every module a server installs carries its own server-driven UI, `sdui.json`: its pages, rows on the built-in pages, components, data sources, menu entries, settings and its theme scope. The server checks it against its own catalogue of components when the module is installed and before every use. WittyMediaServer's `docs/SDUI-MODULES.md` describes the file, and WittyModule's SDUI kit (`sdui/` for Go, `kit/sdui/` for web bundles) writes and checks it.

A version can also say how finished it is, and its entry here says the same, so the store can warn before anything is downloaded. `catalog-add` writes these from the signed release. The full rules are in WittyModule's [specification](https://github.com/wittywilla/WittyModule/blob/main/docs/SPEC.md), sections 4 and 18.

| Field | What it is |
|---|---|
| `status` | `stable`, `beta`, `experimental` or `incomplete`, from the release's `module.json`. An API 6 version must say one. An API 5 version may leave it out, which means `stable`. |
| `statusNote` | One line of plain text, at most 500 characters: what isn't done or may break. **Required** when `status` is `experimental` or `incomplete`, and shown to an administrator before they agree to install it. |
| `ui` | What the version's `sdui.json` adds to the apps: `pages` (`[{id, title}]`, at most 32, titles of at most 120 characters), `navigation` (the menu entries' labels, at most 16 of at most 40 characters), `settings` (whether it describes settings), `sources` and `inserts` (how many). `catalog-add` reads it from the `sdui.json` inside the signed archive, checked against the signed list. |

A server goes by the release itself, never by these copies: it reads the status from the signed manifest it downloads, and installs an `experimental` or `incomplete` version only after an administrator reads the note and agrees. So an entry's `status` can't make a version look more finished than it is, and leaving `status` out of an entry hides nothing.

`check-api.mjs` refuses a status a server doesn't know, an API 6 version with no status, and an `experimental` or `incomplete` version without a note. A reader that doesn't know these fields ignores them, so the catalogue's format stays 1.

### What it adds to a server: `integration`

A module owns its whole feature: its routes on the server, its screens in the web app, its settings, its setup steps, its own database and its lifecycle, all declared in `integration.json` beside `module.json` (WittyMediaServer's `docs/MODULES-API5.md`, which keeps its old name and covers module API 6). A helper, program or web bundle must carry it: `wittymodule check` and `catalog-add` refuse one without it, or with one that doesn't pass the checks a server makes.

`catalog-add` writes a summary of it into the version's entry, read from the `integration.json` inside the signed archive. A server's store shows it on the module's page as **What this adds**, before anything is downloaded; once a version is installed, the server reads the file itself, which says more (who may call each route, the setup steps, the kinds of library whose pages it draws).

| Field | What it is |
|---|---|
| `routes` | How many HTTP routes it answers, under `/api/v1/modules/<id>/`; at most 1000. |
| `screens` | The web app's addresses it draws (`/couch/:id`), at most 64. |
| `settings` | The sections it adds to Settings, by label, at most 32. |
| `data` | `true` when it keeps a database of its own. |
| `feature` | The profile feature it belongs to, such as `games`: a profile without it doesn't see or reach any of it. |
| `scans` | The kinds of library it scans. |

```json
{
  "version": "0.4.0",
  "delivery": "helper",
  "api": 6,
  "minServer": "0.9.0-alpha",
  "maxServer": "0.9.x",
  "status": "stable",
  "ui": { "pages": [{ "id": "couch", "title": "Game PCs" }], "navigation": ["Game PCs"] },
  "integration": { "routes": 12, "screens": ["/couch", "/couch/:id", "/couch/:id/play/:app"], "settings": ["Game PCs"], "data": true, "feature": "games" }
}
```

`check-api.mjs` refuses a version a server installs that has no `integration`, and a summary with a field or a size a server doesn't take.

**Working on a Mac?** Start with WittyMediaServer's [MAC-START-HERE.md](https://github.com/wittywilla/WittyMediaServer/blob/v0.9.0-alpha/MAC-START-HERE.md): what to install, what to clone, and every Mac task in order.

## Licence

GNU Affero General Public License v3.0 (or later): see [LICENSE](LICENSE) and [NOTICE](NOTICE). If you redistribute it or build on it, please keep the NOTICE attribution. The icons are drawn by the script here.

## Legal

WittyModuleCatalog is an independent open-source project. It isn't associated with, sponsored by or endorsed by any
publisher, rights holder, service or other media software project. No media comes with it. Any third-party names here
only describe what the modules work with, and belong to their owners. It's provided “as is”, with no warranty; see
[LICENSE](LICENSE). Local law applies to how you use it. This isn't legal advice.
