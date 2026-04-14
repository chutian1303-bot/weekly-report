# Weekly Report

AI2C weekly report site.

## Structure

- `reports/`: source markdown reports
- `build-site.mjs`: builds `index.html` from the markdown reports
- `index.html`: static site entry

## Update flow

1. Add a new markdown report into `reports/`
2. Update the metadata list in `build-site.mjs`
3. Run:

```bash
node build-site.mjs
```

4. Commit and push

## Deploy

The repo contains a static `index.html` at the root, so it can be published directly with GitHub Pages from the `main` branch root.
