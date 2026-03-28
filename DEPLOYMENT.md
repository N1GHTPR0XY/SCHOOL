# GitHub and Vercel deployment

## 1. First push to GitHub

1. Create an empty repository on GitHub (no README/license if you already have code locally).

2. From this project folder:

   ```powershell
   git init
   git branch -M main
   git add -A
   git commit -m "chore: initial commit"
   ```

3. Add the remote and push:

   **Windows:** If you see *“running scripts is disabled on this system”*, either allow scripts for your user (one-time setup):

   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

   or run the helper without changing policy:

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-github-remote.ps1 -RemoteUrl "https://github.com/YOUR_USER/YOUR_REPO.git"
   git push -u origin main
   ```

   If scripts are allowed (after `RemoteSigned` or default policy), you can run the helper directly:

   ```powershell
   .\scripts\setup-github-remote.ps1 -RemoteUrl "https://github.com/YOUR_USER/YOUR_REPO.git"
   git push -u origin main
   ```

   Or manually:

   ```powershell
   git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
   git push -u origin main
   ```

4. Later updates:

   ```powershell
   .\scripts\push.ps1 -Message "feat: your change"
   ```

   If `.ps1` is blocked, use: `powershell -ExecutionPolicy Bypass -File .\scripts\push.ps1 -Message "feat: your change"`.

## 2. Deploy on Vercel (recommended: Git integration)

This is the simplest automation: Vercel builds and deploys on every push.

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. **Import** your repository.
3. **Framework Preset**: Next.js (auto-detected).
4. **Environment variables** — add the same keys as in `.env.example`, using your **production** values:

   | Variable | Notes |
   |----------|--------|
   | `DATABASE_URL` | Hosted Postgres (Neon, Supabase, Railway, etc.) |
   | `NEXTAUTH_URL` | `https://your-project.vercel.app` (or your custom domain) |
   | `NEXTAUTH_SECRET` | Strong secret, e.g. `openssl rand -base64 32` |
   | `OPENAI_API_KEY` | Optional — homework assistant |
   | `OPENAI_BASE_URL`, `HOMEWORK_AI_MODEL` | Optional |

5. Click **Deploy**. Future pushes to the connected branch trigger new deployments automatically.

6. **Database**: Run migrations against production once:

   ```bash
   set DATABASE_URL=postgresql://...your-prod-url...
   npx prisma migrate deploy
   ```

   (Use your shell’s syntax on macOS/Linux.)

## 3. Optional: deploy from GitHub Actions

Only if you want Vercel deployments triggered by a workflow instead of (or as well as) the Vercel Git integration.

1. Install Vercel CLI locally: `npm i -g vercel`
2. In the project: `vercel link` — note **Org ID** and **Project ID** from `.vercel/project.json`.
3. Create a token: Vercel → Account Settings → **Tokens**.
4. In GitHub: **Settings → Secrets and variables → Actions** — add:

   - `VERCEL_TOKEN`
   - `VERCEL_ORG_ID`
   - `VERCEL_PROJECT_ID`

5. **Settings → Variables → Actions** — add:

   - `ENABLE_VERCEL_DEPLOY` = `true`

6. Push to `main` — workflow **Deploy Vercel** runs (see `.github/workflows/deploy-vercel.yml`).

If you use **only** the Vercel dashboard Git integration, leave `ENABLE_VERCEL_DEPLOY` unset or not `true` to avoid duplicate deploys.

## 4. CI on every push

`.github/workflows/ci.yml` runs lint, tests, and build on pushes and pull requests (uses placeholder `DATABASE_URL` for the build).
