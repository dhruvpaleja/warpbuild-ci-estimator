# WarpBuild CI estimator — a job sample

Not WarpBuild's website. A job sample by Dhruv Paleja for the Senior/Staff Fullstack Engineer role.

**Live:** https://dhruvpaleja.github.io/warpbuild-ci-estimator/

Type any public repo. It reads the repo's recent GitHub Actions jobs through GitHub's public API, maps each `runs-on` label to the matching WarpBuild runner, and prices the minutes from WarpBuild's cloud-runners docs. It shows a monthly estimate, a per-label table and the `runs-on` change to paste.

- `estimate/runners.js` — runner tags and per-minute prices copied from warpbuild.com/docs/ci/cloud-runners, plus the label mapping.
- `estimate/estimate.js` — groups jobs by label, rounds each job up to a whole minute (so it errs high), scales the sample to 30 days, builds the diff. `fetchRepo` reads the GitHub API in the browser; nothing is stored.
- `data/` — real public snapshots (tauri, fastapi, excalidraw) taken 9 Dec 2026.
- `test/` — 10 tests, run before every build.

```
npm install
npm run build   # node --test test/ && vite build
```

Prices and tags are WarpBuild's published numbers as of 9 Dec 2026. Self-hosted and custom labels are listed but not priced.
