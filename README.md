# brimjs-website

The Brim.js website, brimjs.com (landing page, docs, changelog), built with Brim.js itself: every text, image, link
and video of the landing page is a Brim component with a stable `nodeId`, so it is edited at `/admin/edit` like any
Brim site. Hosting is not sold here: the site points to brimsites.com.

The docs and the changelog are not content of this site. They are the `docs/` folder and `CHANGELOG.md` of the
Brim.js repository, read from GitHub `main` while the site runs (`src/lib/github.ts`): merge a change into main and
it shows here within five minutes, with no deploy. The server asks GitHub which commit main is at at most every five
minutes (a conditional request: an unchanged main costs nothing) and downloads files again only when it moved.

## Run it

Needs Node 22.23 or newer (`.nvmrc` says 24) and pnpm. Brim.js is the private package `@brimsites/brimjs` on
GitHub Packages, installed under its usual name (`"brimjs": "npm:@brimsites/brimjs@^0.1.64"`), so imports stay
`from "brimjs"`. Once per computer, give pnpm a GitHub token that can read packages (a classic token with
`read:packages`, or `gh auth token` after `gh auth refresh -s read:packages`) in your **own** `~/.npmrc`; pnpm
ignores tokens in a project's `.npmrc`:

```
@brimsites:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=YOUR_TOKEN
```

```bash
pnpm install
pnpm seed        # creates the local owner account (see package.json)
pnpm dev         # http://localhost:4321, editor at /admin/edit
pnpm build       # a Node server in dist/
pnpm start       # runs it: pages, /admin and forms on PORT (default 4321)
```

`pnpm build:static` writes plain files to `dist/` instead, for a static host: the content as it is then, without
the editor, the MCP or forms.

A new Brim.js version: `pnpm update brimjs` (within `^0.1`), or change the range in `package.json`. Brimsites
hosting installs the newest published version that fits the range, like pnpm, and only dependencies published more
than a day before (pnpm `minimumReleaseAge` 1440): keep the lockfile on versions that old.

To try unpublished Brim.js changes, point the dependency at a checkout for a while
(`"brimjs": "file:../brimjs/packages/brim"`) and put it back before pushing.

## Docs and changelog from GitHub

The repository is private, so the server needs `BRIMJS_GITHUB_TOKEN`: a fine-grained GitHub token with read access to
`Brimsites/brimjs`, permission Contents only. On Brimsites: `brimsites env set <site> BRIMJS_GITHUB_TOKEN <token>`.
Without it (or if GitHub fails before anything was loaded) /docs and /changelog say they could not load.

- A doc is `docs/<slug>.md` in the Brim.js repository, shown at `/docs/<slug>`, with front matter `title`,
  `section` (Start, Build, Content, Run, Guides), `order` and `lead`, then GitHub Markdown from `##` down. Links to
  `./other.md` stay on this site; links to other files of the repository go to GitHub. `docs/README.md` is the
  folder's index on GitHub and not a page here.
- `/changelog` is `CHANGELOG.md`: each `## ` heading is a version.
- To see docs before they are pushed, run the dev server with `BRIMJS_LOCAL_REPO=../brimjs pnpm dev`: files are
  read from that checkout instead of GitHub.

## Where things are

- `src/pages/index.astro` — the landing page, made of the sections in `src/components`.
- `src/pages/docs/`, `src/layouts/Docs.astro`, `src/pages/changelog/` — docs and changelog, rendered by
  `src/lib/markdown.ts` (marked and Shiki) and styled by `src/styles/prose.css`.
- `public/videos/*.mp4` — product loops recorded on three demo sites, framed on backdrops, each with a `.jpg` poster.
- `astro.config.mjs` — the site's identity, brand colors and redirects (`/deploy` goes to brimsites.com).

A `Text` holds inline text only (bold, italic, links, colors, line breaks): a title with a differently styled part is
two `Text` spans inside the heading, each with its own `nodeId`.
