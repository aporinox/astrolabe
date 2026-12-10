# Setup and deploying

How the three repositories work together, the one-time setup, the deploy routine and how to renew keys and tokens.
Writing posts is in [writing.md](writing.md); every setting file is in [settings.md](settings.md).

The workflows name the repositories of this site (`aporinox/astrolabe`, `aporinox/astrolabe-content`,
`aporinox/aporinox.github.io`). To run your own copy, change those names in the files under
[`workflows/`](../workflows/) and in the steps below.

## The three repositories

| Repository | Visibility | Holds |
|---|---|---|
| `aporinox/astrolabe` | public | Code: layouts, scripts, the velog sync code, the sources of all workflows (`workflows/`) |
| `aporinox/astrolabe-content` | private | Posts, pages, screen text, settings; the Publish and Sync to velog workflows |
| `aporinox/aporinox.github.io` | public | The GitHub Pages deploy workflow and its README; giscus comments in its Discussions |

- Locally the code and content folders sit **side by side**; the code reads the sibling `astrolabe-content` as its
  content folder. `astrolabe.code-workspace` opens both in one VS Code window.
- Run all commands (`npm run dev`, `npm run new`, ...) in the code folder.
- Commit to the repository you changed: posts, text and settings to the content repository, code to `astrolabe`.
- Deploying and the velog sync start from the **private** content repository, so their logs (each post's velog
  address, which posts are private, failure logs) are never public. Only the sync code is public.
- Each file in `workflows/<repository>/` must stay identical to the copy in that repository's `.github/workflows/`.
  When you change one, copy it to the other.

## Keys and secrets

| Where | Name | What | Used for |
|---|---|---|---|
| content repo → Settings → **Deploy keys** | `github-pages-read` | public key (**Allow write access off**) | lets the GitHub Pages repository read the content |
| GitHub Pages repo → Settings → Secrets and variables → Actions | `CONTENT_READ_KEY` | the private half of that key | reading the content while building |
| content repo → Settings → Secrets and variables → Actions | `PAGES_ACTIONS_TOKEN` | fine-grained token, **Actions: Read and write** on the GitHub Pages repository only | Publish starts the build there and deletes its run records |
| same place | `VELOG_REFRESH_TOKEN` | the `refresh_token` cookie of velog.io | velog sync (not needed without it) |
| same place (optional) | `VELOG_ACCESS_TOKEN` | the `access_token` cookie of velog.io | velog sync |

`astrolabe` is public, so the build reads it without a key. GitHub never shows a secret again after saving it; if
you lose one, make a new one and overwrite it. The GitHub Pages repository also needs **Settings → Pages → Source: GitHub
Actions**.

## Publishing routine

1. **Write**: posts in `posts/`, with `draft: true` until they are ready.
2. **Push**: commit and push the repository you changed. Pushing alone does not change the site, so you can push as
   often as you like.
3. **Publish**: content repository → Actions → **Publish** → **Run workflow** (untick the checkbox to skip velog).
   It runs these steps; a green check means done:
   1. Starts **Build and deploy** in the GitHub Pages repository and waits. That workflow checks out the `main`
      branches of `astrolabe` and `astrolabe-content` side by side, builds, deploys, and deletes its build artifact
      right away.
   2. Deletes all run records of the GitHub Pages repository (right after the deploy, also when it failed).
   3. Syncs velog (if the checkbox is on).
   - If it fails, read the Publish run log in the content repository. Failure logs of the GitHub Pages run are copied there
     before its run records are deleted.
   - If the "Delete run records in the GitHub Pages repository" step warns about records left, delete them by hand: GitHub Pages repository → Actions →
     the run → **⋯** (top right) → **Delete workflow run**.
   - To sync velog only: content repository → Actions → **Sync to velog** → **Run workflow**.

### What stays in the GitHub Pages repository

| Item | Content | Handling |
|---|---|---|
| Actions run records and logs | deploy time, list of page addresses, source commit hashes | Publish deletes them right after deploying (otherwise kept 90 days) |
| Artifacts | the whole built site (public posts, images inside protected posts; protected bodies stay encrypted) | deleted right after deploying, and again with the run records (otherwise they expire after about a day) |
| Deployments | deploy time, the account that deployed, the GitHub Pages repository's commit | cannot be deleted; holds no content, so it stays |
| Settings → Environments | the `github-pages` environment | created by the first deploy; stays |

Post sources, drafts, edit history and the content repository's commit messages appear nowhere public. The code
repository is public, so its commit messages must never mention posts or personal details.

## Comments (giscus, one-time setup)

Comments are stored in the Discussions of the GitHub Pages repository; visitors comment with their GitHub account.
Each post gets one discussion, named after its address (`/posts/1/`), created on the first comment.

1. GitHub Pages repository → Settings → General → Features → tick **Discussions**.
2. https://github.com/apps/giscus → Install → **Only select repositories** → the GitHub Pages repository only.
3. On https://giscus.app:
   - Repository: enter the GitHub Pages repository (it must pass the check).
   - Discussion category: **Announcements** is recommended (only the owner and giscus can start discussions there).
4. Copy `data-repo`, `data-repo-id`, `data-category` and `data-category-id` from the generated snippet into
   `settings/comments.yml`.

The mapping (by path, strict title matching), reactions, lazy loading and theme following are fixed in
[`src/components/Comments.astro`](../src/components/Comments.astro). The language (`locale`) and the comment box
position (`inputPosition`: `top`/`bottom`) are set in `settings/comments.yml`.

## Analytics

Fill in only one service in `settings/analytics.yml`. Tracking runs only on the deployed site, never in
`npm run dev`.

- **GoatCounter** (free, no cookies, simple): sign up at https://www.goatcounter.com, put your code in `goatcounter`;
  the dashboard is at `https://<code>.goatcounter.com`.
- **Google Analytics**: create a property and put the web stream's measurement ID (`G-...`) in `google`.

## Renewing keys and tokens

### Content read key

When the deploy fails at "Checkout content (private)" with a permission error, make a new key pair.

1. Create a key pair (press Enter twice when asked for a passphrase):
   ```powershell
   ssh-keygen -t ed25519 -C "github-pages-read" -f "$env:TEMP\content_read_key"
   ```
2. Copy the public key, then in the content repository → Deploy keys delete the old `github-pages-read` and add the new
   one (write access off):
   ```powershell
   Get-Content "$env:TEMP\content_read_key.pub" | Set-Clipboard
   ```
3. Copy the private key into `CONTENT_READ_KEY` in the GitHub Pages repository's secrets (Update if it exists):
   ```powershell
   Get-Content "$env:TEMP\content_read_key" -Raw | Set-Clipboard
   ```
4. Delete the key files:
   ```powershell
   Remove-Item "$env:TEMP\content_read_key", "$env:TEMP\content_read_key.pub"
   ```

### GitHub Pages Actions token (yearly)

GitHub emails you 7 days before the token expires. An expired token makes Publish fail at "Check the token" or
"Start the deploy in the GitHub Pages repository"; the site itself stays as it is.

1. GitHub → profile (top right) → **Settings** → **Developer settings** → **Personal access tokens** →
   **Fine-grained tokens** → **Generate new token**
   - Token name: `github-pages-actions`; Expiration: **1 year** (Custom → a date a year ahead)
   - Repository access: **Only select repositories** → the GitHub Pages repository only
   - Permissions → Repository permissions → **Actions: Read and write** (Metadata: Read-only is added
     automatically). **Grant nothing else.** With Contents, a leaked token could change the GitHub Pages workflow and
     steal the content read key (`CONTENT_READ_KEY`).
2. Copy the token into `PAGES_ACTIONS_TOKEN` in the content repository's secrets (Update if it exists).
3. Delete the old token from the Fine-grained tokens list if it is still there.
4. Run Publish once to check.

### velog token

When the velog sync fails saying the login cookie may have expired:

1. Sign in to velog.io in a browser.
2. Developer tools (F12) → Application (or Storage) → Cookies → `https://velog.io` → copy the `refresh_token` value.
3. Update `VELOG_REFRESH_TOKEN` in the content repository's secrets.

## Recreating the GitHub Pages repository

Deleting and recreating the GitHub Pages repository also clears its Deployments list. **It stores the comments, though: once
the site has comments, keep it.**

1. Create a new **public**, empty repository with the GitHub Pages repository's name.
2. Add `.github/workflows/build-deploy.yml` (a copy of [`workflows/aporinox.github.io/build-deploy.yml`](../workflows/aporinox.github.io/build-deploy.yml))
   and its README.
3. **Settings → Pages → Source**: **GitHub Actions**.
4. **Content read key**: make a new one as in [Content read key](#content-read-key).
5. **GitHub Pages Actions token**: a token cannot use a recreated repository. Make a new one as in
   [GitHub Pages Actions token](#github-pages-actions-token-yearly), or edit the existing token and pick the new repository again under
   Repository access.
6. **Comments**: repeat steps 1–4 of [Comments](#comments-giscus-one-time-setup); the new repository gets a new
   `repoId` and `categoryId`.
7. Content repository → Actions → **Publish** → **Run workflow**, then check the site.
