# pointkelvin.com

Static site for Point Kelvin. Plain HTML, CSS and JS in `public/`, served by Cloudflare Workers static assets. No build step.

## Adding projects

Edit `public/projects.json`. Each project:

| field | meaning |
| --- | --- |
| title | name shown on the card |
| status | free text, e.g. `in progress`, `active`, `paused`, `archived` |
| desc | one or two sentences |
| tags | list of tags, used for the filter chips |
| repo | repo name inside the GitHub org, e.g. `pi-homelab` |
| link | live demo or write-up URL |
| date | `YYYY-MM` |

Set `github.org` to the org name once it exists. Every public, non-fork repo in the org then shows up automatically; a repo listed under a project's `repo` field gets merged into that card instead of duplicated. Put repo names in `github.hide` to keep them off the site. Repo topics and language become tags when a project has no tags of its own.

Contact links go in `site.links`, e.g. `{ "label": "email", "url": "mailto:you@pointkelvin.com" }`. The contact section stays hidden while the list is empty.

## Run locally

```
npx wrangler dev
```

or without Node: `python3 -m http.server -d public`

## Deploy

1. Push this repo to the GitHub org.
2. Cloudflare dashboard → Workers & Pages → Create → Import a repository, pick the repo. Build command blank, deploy command `npx wrangler deploy`.
3. Once pointkelvin.com is on the account: the Worker → Settings → Domains & Routes → Add → Custom domain → `pointkelvin.com`, and again for `www.pointkelvin.com` if wanted.

Every push to the main branch redeploys.
