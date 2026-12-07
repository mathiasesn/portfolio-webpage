# Portfolio Webpage

[grandaiwizard.com/](https://grandaiwizard.com/)

## Development

Requires the Node.js version pinned in [`.nvmrc`](.nvmrc).

```sh
nvm use
npm ci
npm run dev      # http://localhost:4321/portfolio-webpage/
npm run build
npm run preview  # http://localhost:4321/portfolio-webpage/
npm run check
```

`npm run check` builds the site and then validates the built output in `dist/`: all four routes exist, every page has `lang="en"`, a non-empty `<title>`, exactly one `<h1>`, no `<script>`, and internal links stay under the `/portfolio-webpage/` base and resolve.

The existing MkDocs site remains the deployed site until cutover; this Astro build is not deployed yet.
