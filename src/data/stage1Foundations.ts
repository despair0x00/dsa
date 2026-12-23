import type { Module } from '../types';

export const STAGE_1_MODULES: Module[] = [
  {
    id: 'python-fundamentals',
    stageId: 'foundations',
    number: 1,
    title: 'Python Fundamentals',
    shortDescription: 'Control flow, loops, range(), functions, scope, lists, tuples, and slicing.',
    lessons: [
      {
        id: 'conditionals-loops-range',
        title: 'Conditionals, loops & range()',
        readTimeMinutes: 3,
        summary:
          'Conditionals decide which code path runs; loops repeat work cleanly. In backend code, you use them constantly to validate inputs, filter records, and paginate results.',
        blocks: [
          { type: 'heading', text: 'Branching with if / elif / else' },
          {
            type: 'text',
            text: 'Python evaluates conditions from top to bottom and stops at the **first** branch that is truthy. Indentation (4 spaces) defines the code block — there are no curly braces.',
          },
          {
            type: 'code',
            language: 'python',
            code: `status_code = 404

if 200 <= status_code < 300:
    label = "Success"
elif status_code == 404:
    label = "Not Found"
else:
    label = "Error"

# Guard clause pattern (preferred in APIs)
def get_discount(user):
    if not user:
        return 0
    if user["is_vip"]:
        return 20
    return 5`,
            caption: 'Chained comparisons like 200 <= status_code < 300 are valid and readable in Python.',
          },
          { type: 'heading', text: 'Loops: for vs while' },
          {
            type: 'bullets',
            items: [
              '**`for` loop**: iterates over any sequence or iterable (list, tuple, string, dict, `range()`). Prefer this 90% of the time.',
              '**`while` loop**: repeats while a condition remains truthy — useful for retries, polling, or unknown iteration counts.',
              '**`break`** exits the loop immediately; **`continue`** skips the rest of the current iteration and moves to the next.',
            ],
          },
          { type: 'heading', text: 'Understanding range(start, stop, step)' },
          {
            type: 'text',
            text: '`range()` generates numbers lazily (without allocating a huge list in memory). The **`stop` value is always excluded**.',
          },
          {
            type: 'code',
            language: 'python',
            code: `list(range(5))        # [0, 1, 2, 3, 4]
list(range(2, 6))     # [2, 3, 4, 5]
list(range(0, 10, 2)) # [0, 2, 4, 6, 8]
list(range(5, 0, -1)) # [5, 4, 3, 2, 1]

# Pair index and value cleanly with enumerate()
routes = ["/users", "/orders", "/health"]
for i, route in enumerate(routes, start=1):
    print(f"{i}. {route}")`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Truthy vs falsy in backend checks',
            text: 'Empty values (`""`, `[]`, `{}`, `0`, `None`, `False`) are falsy. Be careful: `if not count:` treats `0` the same as `None`. When `0` is a valid value (like balance or limit), always check `if count is None:`.',
          },
        ],
        takeaways: [
          '`range(start, stop, step)` includes `start` and excludes `stop`.',
          'Use `enumerate()` instead of manual index counters with `range(len(items))`.',
          'Check `is None` explicitly when `0`, `""`, or `False` are valid inputs.',
        ],
        mcqs: [
          {
            id: 'pf-1-q1',
            question: 'What does `list(range(2, 10, 3))` produce?',
            options: ['[2, 5, 8]', '[2, 5, 8, 10]', '[3, 6, 9]', '[2, 3, 10]'],
            correctIndex: 0,
            explanation: 'Starting at 2 and stepping by 3 gives 2, 5, 8. The next value (11) exceeds the exclusive stop (10).',
          },
          {
            id: 'pf-1-q2',
            question: 'Which check safely distinguishes a missing `limit` (`None`) from a `limit` of `0`?',
            options: [
              'if not limit:',
              'if limit == False:',
              'if limit is None:',
              'if len(limit) == 0:',
            ],
            correctIndex: 2,
            explanation: '`0` is falsy, so `if not limit:` catches both `0` and `None`. `is None` checks identity against `None` specifically.',
          },
          {
            id: 'pf-1-q3',
            question: 'What does this loop print?',
            codeSnippet: {
              language: 'python',
              code: `for n in range(1, 5):
    if n == 3:
        continue
    print(n, end=" ")`,
            },
            options: ['1 2 3 4', '1 2', '1 2 4', '1 2 3 5'],
            correctIndex: 2,
            explanation: '`continue` skips only the iteration where `n == 3`, then continues with `4`. `range(1, 5)` stops before `5`.',
          },
        ],
      },
      {
        id: 'functions-defaults-scope',
        title: 'Functions, default arguments & scope',
        readTimeMinutes: 3,
        summary:
          'Functions package reusable logic with clear inputs and return values. Understanding default arguments and variable scope prevents some of the sneakiest Python bugs.',
        blocks: [
          { type: 'heading', text: 'Defining clear functions' },
          {
            type: 'text',
            text: 'Use `def` with snake_case names, optional type hints (essential in FastAPI), and an explicit `return`. A function without a `return` statement implicitly returns `None`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `def paginate(page: int = 1, limit: int = 20) -> tuple[int, int]:
    offset = (page - 1) * limit
    return offset, limit

paginate()          # (0, 20)
paginate(3)         # (40, 20)
paginate(limit=10)  # (0, 10)  — keyword argument`,
          },
          { type: 'heading', text: 'The mutable default argument trap' },
          {
            type: 'text',
            text: 'Default values are evaluated **once** when the function is defined, not on every call. Never use `[]` or `{}` as a default argument.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# BAD: shared list across all calls!
def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags

# GOOD: use None as a sentinel
def add_tag(tag: str, tags: list[str] | None = None) -> list[str]:
    if tags is None:
        tags = []
    tags.append(tag)
    return tags`,
          },
          { type: 'heading', text: 'Variable scope (LEGB rule)' },
          {
            type: 'text',
            text: 'Python resolves names in **L**ocal → **E**nclosing → **G**lobal → **B**uilt-in order. Variables created inside a function stay local to it.',
          },
          {
            type: 'bullets',
            items: [
              '**Local**: inside the current function (`def`).',
              '**Enclosing**: outer function when using nested functions / decorators.',
              '**Global**: module top level (avoid mutating globals in web servers — concurrent requests share them!).',
              '**Built-in**: names like `len`, `sum`, `print`. Avoid naming variables `list` or `id` if you need the built-in.',
            ],
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'UnboundLocalError pitfall',
            text: 'If a function assigns to a variable anywhere inside its body, Python treats it as local for the entire function — reading it before assigning raises `UnboundLocalError`, even if a global with the same name exists.',
          },
        ],
        takeaways: [
          'Always use `None` instead of mutable defaults like `[]` or `{}`.',
          'Keyword arguments make backend calls self-documenting (`timeout=5, verify=True`).',
          'Prefer returning values over mutating global state.',
        ],
        mcqs: [
          {
            id: 'pf-2-q1',
            question: 'What does the second call `add_item("b")` return?',
            codeSnippet: {
              language: 'python',
              code: `def add_item(x, bucket=[]):
    bucket.append(x)
    return bucket

add_item("a")
result = add_item("b")`,
            },
            options: ['["b"]', '["a", "b"]', 'None', 'TypeError'],
            correctIndex: 1,
            explanation: 'Default argument objects are created once at function definition time, so `bucket` is reused across calls.',
          },
          {
            id: 'pf-2-q2',
            question: 'In what order does Python look up variable names?',
            options: [
              'Global → Local → Built-in → Enclosing',
              'Local → Global → Enclosing → Built-in',
              'Local → Enclosing → Global → Built-in',
              'Built-in → Global → Enclosing → Local',
            ],
            correctIndex: 2,
            explanation: 'Python uses the **LEGB** rule: Local, Enclosing, Global, then Built-in.',
          },
          {
            id: 'pf-2-q3',
            question: 'What does a Python function return if it finishes without hitting a `return` statement?',
            options: ['False', '0', 'An empty string ""', 'None'],
            correctIndex: 3,
            explanation: 'Every Python function returns `None` implicitly when execution reaches the end without an explicit `return`.',
          },
        ],
      },
      {
        id: 'lists-tuples-slicing',
        title: 'Lists, tuples & slicing',
        readTimeMinutes: 3,
        summary:
          'Lists hold ordered, changeable collections; tuples hold ordered, fixed records. Slicing extracts sub-sequences cleanly without writing loops.',
        blocks: [
          { type: 'heading', text: 'Lists vs Tuples' },
          {
            type: 'table',
            headers: ['Feature', 'List `[1, 2, 3]`', 'Tuple `(1, 2, 3)`'],
            rows: [
              ['Mutable?', 'Yes (`append`, `pop`, reassign)', 'No (immutable after creation)'],
              ['Typical use', 'Dynamic collections (users, logs)', 'Fixed records, coordinates, dict keys, SQL rows'],
              ['Hashable?', 'No', 'Yes (if all items inside are hashable)'],
              ['Memory / speed', 'Slightly larger', 'Lighter and slightly faster'],
            ],
          },
          {
            type: 'code',
            language: 'python',
            code: `items = ["api", "db", "auth", "cache"]
items.append("queue")          # mutates list in place

single = ("only_one",)         # trailing comma required for 1-item tuple!
host, port = ("localhost", 8000)  # unpacking`,
          },
          { type: 'heading', text: 'Slicing: seq[start:stop:step]' },
          {
            type: 'text',
            text: 'Slicing returns a **new shallow copy** containing elements from `start` (inclusive) to `stop` (exclusive). Negative indexes count from the end.',
          },
          {
            type: 'code',
            language: 'python',
            code: `nums = [10, 20, 30, 40, 50]

nums[1:4]   # [20, 30, 40]
nums[:2]    # [10, 20]
nums[-2:]   # [40, 50]
nums[::2]   # [10, 30, 50]
nums[::-1]  # [50, 40, 30, 20, 10] (reversed copy)

# Common backend use: slice a token header
auth_header = "Bearer eyJhbGci..."
token = auth_header[7:]   # "eyJhbGci..."`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Shallow copy vs alias',
            text: '`b = a` does **not** copy a list — both names point to the same object. Use `b = a.copy()` or `b = a[:]` when you want an independent list.',
          },
        ],
        takeaways: [
          'Choose tuples for fixed structures (and remember the trailing comma for a 1-element tuple: `(x,)`).',
          'Slices are always safe from `IndexError` and return a new list/string.',
          'Remember `b = a` aliases the same list; mutating `b` also mutates `a`.',
        ],
        mcqs: [
          {
            id: 'pf-3-q1',
            question: 'What is `type(("hello"))` in Python?',
            options: ["<class 'tuple'>", "<class 'str'>", "<class 'list'>", 'SyntaxError'],
            correctIndex: 1,
            explanation: 'Parentheses alone just group expressions. A single-element tuple requires a trailing comma: `("hello",)`.',
          },
          {
            id: 'pf-3-q2',
            question: 'What does `"backend"[1:5]` evaluate to?',
            options: ['"back"', '"acke"', '"acken"', '"cke"'],
            correctIndex: 1,
            explanation: 'Indexes: `b`=0, `a`=1, `c`=2, `k`=3, `e`=4, `n`=5, `d`=6. Stop index `5` is excluded, yielding `"acke"`.',
          },
          {
            id: 'pf-3-q3',
            question: 'After this code runs, what is `original`?',
            codeSnippet: {
              language: 'python',
              code: `original = [1, 2, 3]
copy_ref = original
copy_ref.append(4)`,
            },
            options: ['[1, 2, 3]', '[1, 2, 3, 4]', '[4]', 'TypeError'],
            correctIndex: 1,
            explanation: '`copy_ref = original` creates another reference to the exact same list object in memory.',
          },
        ],
      },
    ],
  },
  {
    id: 'git-and-github',
    stageId: 'foundations',
    number: 2,
    title: 'Git and GitHub',
    shortDescription: 'Version control fundamentals, daily commit workflow, and .gitignore hygiene.',
    lessons: [
      {
        id: 'git-core-workflow',
        title: 'init, status, add, commit & push',
        readTimeMinutes: 3,
        summary:
          'Git tracks snapshots of your code over time; GitHub hosts those repositories remotely so you can back up work, collaborate, and deploy from Git.',
        blocks: [
          { type: 'heading', text: 'The three Git areas' },
          {
            type: 'bullets',
            items: [
              '**Working Directory**: files on disk you are editing right now.',
              '**Staging Area (Index)**: changes marked with `git add` to include in the next snapshot.',
              '**Repository (Commits)**: permanent history recorded by `git commit`.',
            ],
          },
          { type: 'heading', text: 'Your daily workflow' },
          {
            type: 'code',
            language: 'bash',
            code: `# 1. Start tracking a new folder
git init

# 2. Check which files are modified, untracked, or staged
git status

# 3. Stage specific files (safer than blind git add .)
git add app/main.py requirements.txt

# 4. Save a meaningful snapshot
git commit -m "Add health check endpoint"

# 5. Connect GitHub remote (once) and push
git remote add origin https://github.com/you/my-api.git
git branch -M main
git push -u origin main`,
            caption: 'After `-u origin main` sets upstream tracking, future pushes are simply `git push`.',
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Check `git status` and `git diff` first',
            text: 'Before every commit, run `git status` so you never accidentally commit a `.env` file, database dump, or debug `print()`.',
          },
        ],
        takeaways: [
          'Flow: Working Directory → `git add` → Staging Area → `git commit` → `git push`.',
          'Write short, imperative commit messages ("Add JWT login route", not "stuff").',
          'Use `git push -u origin main` once to link your local branch to the remote.',
        ],
        mcqs: [
          {
            id: 'git-1-q1',
            question: 'Which command moves edited files into the staging area without creating a commit?',
            options: ['git commit', 'git push', 'git add', 'git init'],
            correctIndex: 2,
            explanation: '`git add` stages selected changes into the index. `git commit` records the staged snapshot permanently.',
          },
          {
            id: 'git-1-q2',
            question: 'What does `git status` tell you?',
            options: [
              'Whether your remote GitHub server is online',
              'Which files are untracked, modified, or staged for commit',
              'How many HTTP requests your app served',
              'The full commit graph on GitHub',
            ],
            correctIndex: 1,
            explanation: '`git status` inspects your working tree and staging area relative to the latest commit.',
          },
          {
            id: 'git-1-q3',
            question: 'Why pass `-u` the first time you run `git push -u origin main`?',
            options: [
              'It uploads untracked files automatically',
              'It sets the upstream branch so later `git push`/`git pull` need no arguments',
              'It unstages secrets before pushing',
              'It deletes old commits on GitHub',
            ],
            correctIndex: 1,
            explanation: '`-u` (`--set-upstream`) links local `main` to `origin/main` as its default remote tracking branch.',
          },
        ],
      },
      {
        id: 'gitignore-hygiene',
        title: '.gitignore & clean repo hygiene',
        readTimeMinutes: 2,
        summary:
          '`.gitignore` tells Git which generated, local, or secret files should never enter version control — especially virtualenvs, bytecode, and `.env` secrets.',
        blocks: [
          { type: 'heading', text: 'Essential Python backend .gitignore' },
          {
            type: 'code',
            language: 'gitignore',
            filename: '.gitignore',
            code: `# Virtual environments
.venv/
venv/

# Secrets & local config (NEVER commit!)
.env
*.pem

# Python bytecode & caches
__pycache__/
*.py[cod]
.pytest_cache/
.coverage

# Local databases & editor files
*.db
*.sqlite3
.vscode/`,
          },
          { type: 'heading', text: 'Common gotcha: already-tracked files' },
          {
            type: 'text',
            text: 'Adding a file to `.gitignore` **does not untrack it** if it was already committed earlier. You must remove it from the Git index (while keeping it on disk):',
          },
          {
            type: 'code',
            language: 'bash',
            code: `git rm --cached .env
git commit -m "Stop tracking .env"`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Secrets pushed to GitHub are compromised',
            text: 'Even if you delete a committed API key or database password in the next commit, it still lives in Git history. **Rotate the secret immediately** and provide a safe `.env.example` with blank placeholders instead.',
          },
        ],
        takeaways: [
          'Always ignore `.venv/`, `__pycache__/`, `.env`, and local SQLite `.db` files.',
          'Commit `.env.example` (no real secrets) so collaborators know what variables are required.',
          'Use `git rm --cached <file>` to untrack an already-committed file without deleting it locally.',
        ],
        mcqs: [
          {
            id: 'git-2-q1',
            question: 'Which file should you COMMIT to GitHub so teammates can run your backend?',
            options: ['.env', '.env.example', '.venv/', '__pycache__/'],
            correctIndex: 1,
            explanation: '`.env.example` documents required variable names with fake placeholders — never real keys or passwords.',
          },
          {
            id: 'git-2-q2',
            question: 'You accidentally committed `app.db`, then added `*.db` to `.gitignore`, but Git still tracks changes to `app.db`. Why?',
            options: [
              '`.gitignore` only works on folders, not files',
              'Git ignores rules do not apply to files already tracked in the index',
              'SQLite locks the file from Git',
              'You must rename `.gitignore` to `gitignore.txt`',
            ],
            correctIndex: 1,
            explanation: '`.gitignore` only prevents **untracked** files from being added. Run `git rm --cached app.db` to untrack it.',
          },
          {
            id: 'git-2-q3',
            question: 'You pushed a live database password in a public repo and deleted it in the next commit. What should you do?',
            options: [
              'Nothing — deleting it in a new commit hides it completely',
              'Rotate/change the database password immediately because Git history keeps it',
              'Add the password to `.gitignore`',
              'Run `git status` to confirm it is gone',
            ],
            correctIndex: 1,
            explanation: 'Old commits remain readable in history (and bots scrape GitHub seconds after a push). Always rotate leaked credentials.',
          },
        ],
      },
    ],
  },
  {
    id: 'data-structures-files-errors',
    stageId: 'foundations',
    number: 3,
    title: 'Data structures, files & errors',
    shortDescription: 'Dicts, sets, comprehensions, pathlib, JSON/CSV, and exception handling.',
    lessons: [
      {
        id: 'dicts-sets-comprehensions',
        title: 'Dictionaries, sets & comprehensions',
        readTimeMinutes: 3,
        summary:
          'Dictionaries model JSON payloads and key-value lookups in O(1) time. Sets handle uniqueness and membership checks. Comprehensions transform collections cleanly in one line.',
        blocks: [
          { type: 'heading', text: 'Dictionaries (dict)' },
          {
            type: 'code',
            language: 'python',
            code: `user = {"id": 1, "name": "Ada", "role": "admin"}

# Prefer .get() when a key might be missing
email = user.get("email", "not-provided")

# Loop through key-value pairs
for key, value in user.items():
    print(f"{key}: {value}")`,
            caption: 'Direct lookup `user["email"]` raises KeyError if missing; `.get()` safely returns a default.',
          },
          { type: 'heading', text: 'Sets (set)' },
          {
            type: 'text',
            text: 'Sets store **unique, unordered** hashable values. Membership testing (`x in my_set`) is near-instant even for huge collections.',
          },
          {
            type: 'code',
            language: 'python',
            code: `allowed_roles = {"admin", "editor", "viewer"}
"admin" in allowed_roles   # True (O(1) lookup)

tags = ["python", "api", "python"]
unique_tags = set(tags)    # {"python", "api"}
# Empty set MUST be set(), because {} creates an empty dict!`,
          },
          { type: 'heading', text: 'Comprehensions' },
          {
            type: 'code',
            language: 'python',
            code: `users = [
    {"name": "Ada", "active": True},
    {"name": "Linus", "active": False},
    {"name": "Grace", "active": True},
]

# List comprehension with filter
active_names = [u["name"] for u in users if u["active"]]
# ["Ada", "Grace"]

# Dict comprehension
by_name = {u["name"]: u["active"] for u in users}

# Set comprehension
first_letters = {u["name"][0] for u in users}`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Keep comprehensions readable',
            text: 'If a comprehension needs nested loops or complex conditions, switch back to a normal `for` loop — clarity beats clever one-liners.',
          },
        ],
        takeaways: [
          'Use `dict.get(key, default)` to avoid unexpected `KeyError` crashes.',
          'Create an empty set with `set()`, never `{}` (which is an empty dict).',
          'Prefer sets for repeated membership checks (`in`) and deduplication.',
        ],
        mcqs: [
          {
            id: 'ds-1-q1',
            question: 'What does `type({})` return in Python?',
            options: ["<class 'set'>", "<class 'dict'>", "<class 'tuple'>", 'SyntaxError'],
            correctIndex: 1,
            explanation: 'Curly braces `{}` create an empty dictionary. Use `set()` for an empty set.',
          },
          {
            id: 'ds-1-q2',
            question: 'What is the output of `[x * 2 for x in [1, 2, 3, 4] if x > 2]`?',
            options: ['[2, 4, 6, 8]', '[6, 8]', '[3, 4]', '[4, 6, 8]'],
            correctIndex: 1,
            explanation: 'The `if x > 2` filter keeps `3` and `4`, then `x * 2` maps them to `[6, 8]`.',
          },
          {
            id: 'ds-1-q3',
            question: 'Which expression safely reads `"role"` from dict `payload` and defaults to `"guest"` if absent?',
            options: [
              'payload["role"] or "guest"',
              'payload.get("role", "guest")',
              'payload.find("role", "guest")',
              'payload.role ?? "guest"',
            ],
            correctIndex: 1,
            explanation: '`payload["role"]` raises `KeyError` before `or` is evaluated. `.get()` returns the default cleanly.',
          },
        ],
      },
      {
        id: 'files-and-pathlib',
        title: 'File handling & pathlib',
        readTimeMinutes: 2,
        summary:
          'Use `with open(...)` so file handles always close cleanly, and `pathlib.Path` instead of fragile string concatenation for cross-platform paths.',
        blocks: [
          { type: 'heading', text: 'Context managers (`with open`) ' },
          {
            type: 'text',
            text: 'The `with` statement automatically closes the file even if an exception occurs inside the block — preventing leaked file descriptors on busy servers.',
          },
          {
            type: 'code',
            language: 'python',
            code: `# Reading (mode "r" is the default)
with open("notes.txt", "r", encoding="utf-8") as f:
    text = f.read()

# Writing ("w" overwrites; "a" appends)
with open("app.log", "a", encoding="utf-8") as f:
    f.write("Server started\\n")`,
          },
          { type: 'heading', text: 'Modern paths with pathlib' },
          {
            type: 'text',
            text: '`pathlib.Path` handles Windows (`\\`) and Linux (`/`) separators automatically and lets you join paths using `/`.',
          },
          {
            type: 'code',
            language: 'python',
            code: `from pathlib import Path

base = Path(__file__).resolve().parent
data_file = base / "data" / "seed.json"

if data_file.exists():
    content = data_file.read_text(encoding="utf-8")

# Create parent folders safely
out = base / "exports" / "report.txt"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text("OK", encoding="utf-8")`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Always specify encoding="utf-8"',
            text: 'Windows defaults to legacy encodings like `cp1252`, which crash on emojis or accents. Passing `encoding="utf-8"` makes file I/O identical in dev and Linux production.',
          },
        ],
        takeaways: [
          'Always use `with open(...)` so files close automatically even on errors.',
          'Use `pathlib.Path` and the `/` operator instead of `path + "/" + file`.',
          'Pass `encoding="utf-8"` explicitly when reading or writing text files.',
        ],
        mcqs: [
          {
            id: 'ds-2-q1',
            question: 'Why is `with open(...) as f:` preferred over manually calling `f.close()`?',
            options: [
              'It makes the file readable faster',
              'It guarantees the file is closed even if an exception is raised inside the block',
              'It automatically converts the file to JSON',
              'It prevents other users from reading the folder',
            ],
            correctIndex: 1,
            explanation: 'A context manager runs cleanup (`__exit__`) automatically when leaving the block, error or not.',
          },
          {
            id: 'ds-2-q2',
            question: 'Which open mode adds new lines to the end of an existing log file without erasing old data?',
            options: ['"r"', '"w"', '"a"', '"x"'],
            correctIndex: 2,
            explanation: '`"w"` truncates (erases) the file first; `"a"` appends to the end while keeping existing content.',
          },
          {
            id: 'ds-2-q3',
            question: 'Using `pathlib.Path`, how do you join a folder `base` and filename `"users.json"` safely across OSes?',
            options: [
              'base + "\\\\" + "users.json"',
              'base / "users.json"',
              'base.append("users.json")',
              'Path.concat(base, "users.json")',
            ],
            correctIndex: 1,
            explanation: '`Path` overloads the `/` operator to join path segments using the correct OS separator.',
          },
        ],
      },
      {
        id: 'json-and-csv',
        title: 'JSON & CSV in Python',
        readTimeMinutes: 3,
        summary:
          'JSON is the universal format for REST APIs and config files; CSV is the go-to format for spreadsheets, exports, and bulk data imports.',
        blocks: [
          { type: 'heading', text: 'JSON: `load/dump` vs `loads/dumps`' },
          {
            type: 'text',
            text: 'The trailing **`s`** stands for **string**: `loads`/`dumps` work on Python strings (like HTTP bodies), while `load`/`dump` work directly on file objects.',
          },
          {
            type: 'code',
            language: 'python',
            code: `import json

# Python dict -> JSON string
payload = {"id": 1, "active": True, "score": None}
raw = json.dumps(payload, indent=2)
# '{"id": 1, "active": true, "score": null}'

# JSON string -> Python dict
parsed = json.loads(raw)

# File helpers
with open("config.json", "r", encoding="utf-8") as f:
    cfg = json.load(f)`,
          },
          { type: 'heading', text: 'JSON ↔ Python type mapping' },
          {
            type: 'table',
            headers: ['JSON', 'Python'],
            rows: [
              ['object `{}`', '`dict`'],
              ['array `[]`', '`list`'],
              ['string `"hi"`', '`str`'],
              ['true / false', '`True` / `False`'],
              ['null', '`None`'],
            ],
          },
          { type: 'heading', text: 'CSV with DictReader & DictWriter' },
          {
            type: 'code',
            language: 'python',
            code: `import csv

# Reading rows as dicts using the header row as keys
with open("users.csv", "r", encoding="utf-8", newline="") as f:
    for row in csv.DictReader(f):
        print(row["email"], row["role"])

# Writing rows from dicts
rows = [{"name": "Ada", "role": "admin"}]
with open("out.csv", "w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["name", "role"])
    writer.writeheader()
    writer.writerows(rows)`,
            caption: 'Always pass `newline=""` with Python’s `csv` module so line endings are not doubled on Windows.',
          },
        ],
        takeaways: [
          'Remember: `s` = string (`json.loads` / `json.dumps`); no `s` = file (`json.load` / `json.dump`).',
          'JSON `null`, `true`, `false` map to Python `None`, `True`, `False`.',
          'Use `csv.DictReader` / `csv.DictWriter` with `newline=""` for readable column-based CSV code.',
        ],
        mcqs: [
          {
            id: 'ds-3-q1',
            question: 'Which function converts a JSON **string** received from an API into a Python dictionary?',
            options: ['json.load()', 'json.loads()', 'json.dump()', 'json.dumps()'],
            correctIndex: 1,
            explanation: '`loads` means "load string". `load` expects an open file object.',
          },
          {
            id: 'ds-3-q2',
            question: 'What does `json.dumps({"ok": True, "err": None})` return?',
            options: [
              '\'{"ok": True, "err": None}\'',
              '\'{"ok": true, "err": null}\'',
              '\'{"ok": 1, "err": ""}\'',
              'TypeError',
            ],
            correctIndex: 1,
            explanation: 'JSON uses lowercase `true`/`false` and `null`, not Python’s `True`/`False` and `None`.',
          },
          {
            id: 'ds-3-q3',
            question: 'Why should you pass `newline=""` when opening files for Python’s `csv` module?',
            options: [
              'It strips empty rows automatically',
              'It lets the csv module handle line endings cleanly without blank extra lines on Windows',
              'It converts tabs into commas',
              'It enables UTF-8 decoding',
            ],
            correctIndex: 1,
            explanation: 'Python’s `csv` docs explicitly recommend `newline=""` to avoid double carriage returns (`\\r\\r\\n`).',
          },
        ],
      },
      {
        id: 'exceptions',
        title: 'Exceptions & error handling',
        readTimeMinutes: 3,
        summary:
          'Exceptions let your program react gracefully to missing files, bad input, or flaky networks instead of crashing blindly or hiding bugs.',
        blocks: [
          { type: 'heading', text: 'try / except / else / finally' },
          {
            type: 'code',
            language: 'python',
            code: `def parse_age(raw: str) -> int:
    try:
        age = int(raw)
    except ValueError:
        # Handle only the specific error you expect
        return -1
    else:
        # Runs ONLY when no exception occurred
        return age
    finally:
        # Always runs (cleanup, closing connections)
        pass`,
          },
          { type: 'heading', text: 'Raising your own exceptions' },
          {
            type: 'text',
            text: 'In backend services, domain logic should raise clear errors (like `ValueError` or custom subclasses) so the API layer can translate them into the right HTTP status code.',
          },
          {
            type: 'code',
            language: 'python',
            code: `class InsufficientFundsError(Exception):
    """Raised when a withdrawal exceeds the account balance."""

def withdraw(balance: float, amount: float) -> float:
    if amount <= 0:
        raise ValueError("Amount must be positive")
    if amount > balance:
        raise InsufficientFundsError("Not enough balance")
    return balance - amount`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Never swallow errors with bare `except:`',
            text: 'A bare `except:` catches everything — even `KeyboardInterrupt`, typos, and bugs — and silently hides why your endpoint failed. Catch the **narrowest** exception class you can actually recover from.',
          },
        ],
        takeaways: [
          'Catch specific exceptions (`ValueError`, `KeyError`, `FileNotFoundError`), never bare `except:`.',
          '`else` runs only if `try` succeeded; `finally` always runs.',
          'Raise custom domain exceptions to separate business errors from HTTP responses.',
        ],
        mcqs: [
          {
            id: 'ds-4-q1',
            question: 'When does the `else:` block of a `try / except / else / finally` statement execute?',
            options: [
              'Only when an exception was raised',
              'Only when NO exception was raised in the `try` block',
              'Always, right before `finally`',
              'Only if `except` did not match',
            ],
            correctIndex: 1,
            explanation: '`else` keeps success-path code out of `try`, so you only wrap the lines expected to fail.',
          },
          {
            id: 'ds-4-q2',
            question: 'Why is a bare `except:` block considered bad practice in backend Python?',
            options: [
              'It makes Python run 10× slower',
              'It hides real bugs and even catches system exits like `KeyboardInterrupt`',
              'It is a SyntaxError in Python 3',
              'It automatically restarts the server',
            ],
            correctIndex: 1,
            explanation: 'Swallowing every exception makes debugging impossible and can leave the server in a broken state.',
          },
          {
            id: 'ds-4-q3',
            question: 'Which exception is raised by `int("abc")`?',
            options: ['KeyError', 'TypeError', 'ValueError', 'IndexError'],
            correctIndex: 2,
            explanation: '`"abc"` has the right type (`str`), so it is a `ValueError` — its value cannot be converted to base-10 integer.',
          },
        ],
      },
    ],
  },
];
