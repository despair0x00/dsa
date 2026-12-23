# PyPath — Python to Backend Dev

A focused, distraction-free learning site that teaches Python from the ground up toward backend engineering using **short-form concept cards** and **mini MCQ exercises** — with **no code sandbox or runner**, just crisp concepts and active recall.

## Highlights

- **14 modules · 4 stages · 53 short-form lessons · 159 MCQs**
- Read-only syntax-highlighted snippets (Python, SQL, HTTP, Bash, JSON, YAML, `.gitignore`, Markdown) with copy buttons
- Instant MCQ feedback with explanations and deterministic balanced A/B/C/D options
- **Quick MCQ Drill** mode (All Topics, by Stage, by Module, or Missed Questions) with keyboard shortcuts (`1`–`4` to answer, `Enter` / `→` for next)
- **Key Takeaways** revision sheet filterable by stage
- **Single progress store file** (`public/progress.json`) for syncing your progress across devices via Git
- Ready for **GitHub Pages** out of the box (`.github/workflows/deploy.yml`, `base: './'`, `public/.nojekyll`)
- Light and dark theme support

## Curriculum

| Stage | Module | Topics |
| --- | --- | --- |
| **1. Foundations** | 01. Python Fundamentals | Conditionals, loops, `range()`, functions, defaults, scope, lists, tuples, slicing |
| | 02. Git and GitHub | `init`, `status`, `add`, `commit`, `push`, `.gitignore` |
| | 03. Data structures, files & errors | Dictionaries, sets, comprehensions, `pathlib`, JSON/CSV, exceptions |
| **2. Building Blocks** | 04. OOP and project structure | Classes, `__init__`/`__str__`/`__repr__`, inheritance & composition, `.venv`/`pip`/`requirements.txt`, modules & `__main__`, `argparse`, README basics |
| | 05. HTTP and REST | Client/server, URLs, DNS, ports, methods, status codes, headers, JSON bodies, REST design, `requests`, Postman & `curl` |
| | 06. SQL and SQLite | Tables, PK/FK, CRUD, filtering/sorting/limit, joins, `GROUP BY`, aggregates, `HAVING`, `sqlite3`, parameterised queries & SQL injection, transactions |
| **3. Backend Core** | 07. FastAPI | Uvicorn, routes, path/query params, request/response models, `/docs`, async basics, `Depends()`, `APIRouter`, `HTTPException`, filtering, pagination |
| | 08. Code quality & debugging | Naming, small functions, `ruff` / `black`, tracebacks, VS Code debugger |
| | 09. PostgreSQL & SQLAlchemy | Setup & `psql`, SQLAlchemy 2.0 models/relationships/`select()`, session lifecycle, env vars & `.env` |
| | 10. Pydantic & Alembic | Create/update/read schemas, validation, custom validators, `from_attributes`, migrations |
| **4. Production Ready** | 11. Authentication | `bcrypt` password hashing, register/login, JWT tokens, protected routes, data ownership |
| | 12. Testing | `pytest`, fixtures, `parametrize`, coverage, FastAPI `TestClient`, test DB & dependency overrides |
| | 13. Deployment | Render/Railway & managed Postgres, production server, logs, CORS, Git redeploys |
| | 14. Presenting your work | Technical writing, README structure, commit history & GitHub profile |

## Local Development

```bash
pnpm install
pnpm dev
```

Build and preview the production bundle:

```bash
pnpm run build
pnpm run preview
```

Linting:

```bash
pnpm run lint
```

## Single Progress Store (`public/progress.json`) & Token-Only Sync

All learning progress (completed lessons, MCQ attempts, missed questions, streak, drill history, and theme) lives in **one** clean JSON file in your repo:

```
public/progress.json
```

There is **no local file import/export UI**, **no backend**, and **no need to type a username or repo name** — just paste a **specific repository token** on any device (desktop or mobile):

1. Create a **Fine-grained Personal Access Token** on GitHub:
   - Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
   - Under **Repository access**, select **Only select repositories** and pick this repo only
   - Under **Repository permissions**, set **Contents** to **Read and write**
   - Copy the generated token (`github_pat_...`)
2. Open PyPath on your desktop or phone, tap **Sync** in the top bar.
3. Paste your token and tap **Connect & Pull**:
   - PyPath calls GitHub's API to **auto-detect the repository and default branch** (no username/repo typing needed).
   - It immediately pulls and merges `public/progress.json`.
   - Use **Pull** / **Push** anytime — or enable **Auto-pull on open**, **Auto-push** (3s debounce), and **`[skip ci]`** (avoids unnecessary GitHub Pages rebuilds).

> **Security:** Your token is stored **only** in that browser's `localStorage` (`pypath-github-sync-v1`), never written into `public/progress.json`, and sent only to `https://api.github.com`. Tap **Disconnect** on any shared device to clear it.
>
> **Note:** `public/progress.json` only stores lesson IDs, MCQ indices, dates, and theme — no passwords, emails, or tokens. GitHub Pages on public repos is free; private repos require a paid GitHub plan.

## Deploying to GitHub Pages

This repo already includes everything needed:
- `vite.config.ts` sets `base: './'` so assets and `./progress.json` resolve correctly on any subpath (`https://<user>.github.io/<repo>/`).
- `public/.nojekyll` prevents Jekyll from altering static output.
- `.github/workflows/deploy.yml` builds with `pnpm` and deploys `./dist` to GitHub Pages on every push to `main`.

### One-time setup

1. Initialize Git (if not already done) and push to a GitHub repository on branch `main`:
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial commit: PyPath learning app"
   git remote add origin https://<account-username>@github.com/<account-username>/<your-repo>.git
   git push -u origin main
   ```
   *(Including `<account-username>@` in the remote URL lets Git Credential Manager store multiple GitHub logins side-by-side safely.)*
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy PyPath to GitHub Pages** to finish. Your live URL will appear under **Settings → Pages**.

### Using an Isolated Second GitHub Account (Windows / Multi-Account)

If you keep this repo on a separate GitHub account alongside your main account:

1. **Pin the username in the HTTPS remote** so Git Credential Manager keeps both logins separate:
   ```bash
   git remote set-url origin https://<second-user>@github.com/<second-user>/<your-repo>.git
   ```
2. **Auto-switch commit author per folder** with `includeIf` in `~/.gitconfig`:
   ```gitconfig
   [includeIf "gitdir:C:/path/to/this-repo/"]
     path = ~/.gitconfig-second
   ```
   And create `~/.gitconfig-second`:
   ```gitconfig
   [user]
     name = <Second Name>
     email = <second-email@users.noreply.github.com>
   ```
   Verify inside the repo folder with `git config user.name` and `git config user.email`.

## Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages auto-deploy workflow
├── public/
│   ├── .nojekyll                  # Disable Jekyll processing
│   └── progress.json              # Single progress store file (tracked in Git)
├── src/
│   ├── components/                # Sidebar, Home, Lesson, Drill, CheatSheet, CodeBlock, MCQCard, SyncModal
│   ├── data/                      # 4 stage data files + curriculum helpers
│   ├── utils/
│   │   ├── githubSync.ts          # Direct GitHub Contents API pull/push (user PAT in localStorage)
│   │   └── highlight.tsx          # Safe React syntax highlighter & inline formatter
│   ├── App.tsx                    # App shell, routing (hash URLs), modals
│   ├── types.ts                   # Shared TypeScript interfaces
│   ├── useProgress.ts             # localStorage + merge/serialization logic
│   └── index.css                  # Light/dark theme & responsive layout
├── index.html
├── package.json
└── vite.config.ts                 # Relative base for GitHub Pages
```
