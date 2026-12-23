import type { Module } from '../types';

export const STAGE_3_MODULES: Module[] = [
  {
    id: 'fastapi',
    stageId: 'backend-core',
    number: 7,
    title: 'FastAPI',
    shortDescription: 'Uvicorn, routes, models, Swagger docs, async basics, Depends(), APIRouter, errors & pagination.',
    lessons: [
      {
        id: 'uvicorn-routes-params',
        title: 'Uvicorn, routes, path & query params',
        readTimeMinutes: 3,
        summary:
          'FastAPI maps HTTP routes straight to type-hinted Python functions; Uvicorn is the ASGI server that listens on a port and feeds requests into your app.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            filename: 'app/main.py',
            code: `from fastapi import FastAPI

app = FastAPI(title="TaskFlow API")

@app.get("/health")
def health():
    return {"status": "ok"}

# Path parameter: /tasks/42
# Query parameters: /tasks/42?include_done=true
@app.get("/tasks/{task_id}")
def get_task(task_id: int, include_done: bool = False):
    return {"task_id": task_id, "include_done": include_done}`,
          },
          {
            type: 'code',
            language: 'bash',
            code: `# Start dev server with auto-reload on file changes
uvicorn app.main:app --reload`,
            caption: '`app.main:app` means module `app/main.py`, variable `app`.',
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Free validation from type hints',
            text: 'Requesting `/tasks/not-a-number` when `task_id: int` makes FastAPI automatically return `422 Unprocessable Entity` with a clear JSON error — zero manual parsing needed.',
          },
        ],
        takeaways: [
          'Run locally with `uvicorn app.main:app --reload` (never use `--reload` in production).',
          'Function parameters matching `{name}` in the path are **path params**; extra parameters become **query params**.',
          'Type hints automatically drive parsing, validation, and API docs.',
        ],
        mcqs: [
          {
            id: 'fa-1-q1',
            question: 'In `uvicorn app.main:app --reload`, what does the part after the colon (`:app`) refer to?',
            options: [
              'The port number',
              'The `FastAPI()` instance variable named `app` inside `app/main.py`',
              'The database table name',
              'The HTTP method',
            ],
            correctIndex: 1,
            explanation: '`module.path:variable` tells Uvicorn which ASGI app object to import and serve.',
          },
          {
            id: 'fa-1-q2',
            question: 'In `@app.get("/items/{item_id}") def read(item_id: int, q: str | None = None):`, what is `q`?',
            options: ['A path parameter', 'An optional query parameter', 'A required request header', 'A JSON body field'],
            correctIndex: 1,
            explanation: 'Because `q` is not in the route path and has a default `= None`, FastAPI treats it as an optional query parameter (`?q=...`).',
          },
          {
            id: 'fa-1-q3',
            question: 'What status code does FastAPI return if a client calls `/tasks/abc` when `task_id` is typed as `int`?',
            options: ['200 OK', '404 Not Found', '422 Unprocessable Entity', '500 Internal Server Error'],
            correctIndex: 2,
            explanation: 'FastAPI validates types via Pydantic and returns `422` when conversion fails.',
          },
        ],
      },
      {
        id: 'request-response-models',
        title: 'Request & response models, status codes',
        readTimeMinutes: 3,
        summary:
          'Pydantic models define the exact JSON your endpoint accepts and returns — keeping invalid input out and sensitive fields (like `hashed_password`) from ever leaking out.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `from fastapi import FastAPI, status
from pydantic import BaseModel, EmailStr

app = FastAPI()

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: EmailStr   # NO password field here!

@app.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate):
    # Save hashed password in DB, return user object
    return {"id": 1, "email": payload.email, "password": "secret"}
    # FastAPI strips "password" automatically via response_model!`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Never return raw ORM models or dicts with secrets',
            text: '`response_model=UserOut` acts as an explicit allow-list on your outgoing JSON and documents the exact response shape in Swagger `/docs`.',
          },
        ],
        takeaways: [
          'Use separate input (`UserCreate`) and output (`UserOut`) Pydantic models.',
          '`response_model` strips extra fields like `hashed_password` before sending JSON.',
          'Set `status_code=status.HTTP_201_CREATED` on `POST` creation routes and `204` on `DELETE`.',
        ],
        mcqs: [
          {
            id: 'fa-2-q1',
            question: 'What is the biggest security benefit of setting `response_model=UserOut` on a route?',
            options: [
              'It encrypts the HTTP connection like HTTPS',
              'It filters the response to only the safe fields defined in `UserOut`, preventing leaks like `hashed_password`',
              'It automatically hashes passwords with bcrypt',
              'It disables CORS checks',
            ],
            correctIndex: 1,
            explanation: 'FastAPI serializes only fields declared on `response_model`, stripping sensitive attributes automatically.',
          },
          {
            id: 'fa-2-q2',
            question: 'What does `status.HTTP_201_CREATED` evaluate to?',
            options: ['200', '201', '204', '422'],
            correctIndex: 1,
            explanation: '`fastapi.status` provides readable integer constants so you avoid magic numbers in decorators.',
          },
          {
            id: 'fa-2-q3',
            question: 'What happens if a client sends JSON missing a required field from `UserCreate`?',
            options: [
              'FastAPI fills it with `""`',
              'FastAPI rejects the request with `422` and lists the missing field before your route function runs',
              'Your database crashes with IntegrityError',
              'FastAPI ignores the request body',
            ],
            correctIndex: 1,
            explanation: 'Request body validation runs automatically before entering your endpoint handler.',
          },
        ],
      },
      {
        id: 'swagger-docs-async-basics',
        title: 'Swagger docs (/docs) & async basics',
        readTimeMinutes: 3,
        summary:
          'FastAPI auto-generates interactive OpenAPI docs at `/docs` and `/redoc`. Knowing when to use `async def` vs plain `def` keeps your API fast under load.',
        blocks: [
          { type: 'heading', text: 'Interactive docs for free' },
          {
            type: 'bullets',
            items: [
              '**`/docs`**: Swagger UI — inspect every endpoint, schema, status code, and try requests live (including Bearer token auth).',
              '**`/redoc`**: clean read-only documentation view.',
              '**`/openapi.json`**: machine-readable spec used by frontend SDK generators and API gateways.',
            ],
          },
          { type: 'heading', text: '`async def` vs `def` rule of thumb' },
          {
            type: 'code',
            language: 'python',
            code: `# Blocking SQLAlchemy / sqlite3 / requests? Use plain def!
# FastAPI runs it safely in a worker threadpool.
@app.get("/users")
def list_users(db: Session = Depends(get_db)):
    return db.scalars(select(User)).all()

# True async I/O (httpx.AsyncClient, asyncpg)? Use async def!
@app.get("/external")
async def call_external():
    async with httpx.AsyncClient() as client:
        r = await client.get("https://api.example.com/status", timeout=5)
        return r.json()`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Do NOT block inside `async def`',
            text: 'Calling blocking code like `time.sleep(5)` or synchronous `requests.get()` inside an `async def` route **freezes the entire event loop** for every concurrent user. Use plain `def` for sync libraries!',
          },
        ],
        takeaways: [
          'Check `/docs` continuously as you build — clear docstrings and response models show up right there.',
          'Use plain `def` with synchronous libraries (standard SQLAlchemy, `requests`).',
          'Use `async def` only when actually `await`ing non-blocking async libraries.',
        ],
        mcqs: [
          {
            id: 'fa-3-q1',
            question: 'Which URL hosts FastAPI’s auto-generated interactive Swagger UI by default?',
            options: ['/swagger-home', '/docs', '/api/help', '/playground'],
            correctIndex: 1,
            explanation: 'FastAPI serves Swagger UI at `/docs`, ReDoc at `/redoc`, and the schema at `/openapi.json`.',
          },
          {
            id: 'fa-3-q2',
            question: 'If your route uses standard synchronous SQLAlchemy (`Session`) or `requests`, how should you declare it?',
            options: [
              'With `async def` anyway for speed',
              'With plain `def` so FastAPI runs it in a threadpool without blocking the event loop',
              'With `static def`',
              'Inside a `while True:` loop',
            ],
            correctIndex: 1,
            explanation: 'Blocking inside `async def` stalls every other request on the event loop; plain `def` runs safely in a threadpool.',
          },
          {
            id: 'fa-3-q3',
            question: 'What happens if you call `time.sleep(10)` inside an `async def` FastAPI endpoint?',
            options: [
              'Only that one user waits; everyone else is unaffected',
              'It blocks the entire event loop so other requests wait behind it',
              'FastAPI automatically converts it to `await asyncio.sleep(10)`',
              'It raises SyntaxError',
            ],
            correctIndex: 1,
            explanation: '`time.sleep()` is synchronous and pauses the single event-loop thread.',
          },
        ],
      },
      {
        id: 'db-sessions-depends',
        title: 'Database sessions & Depends()',
        readTimeMinutes: 3,
        summary:
          '`Depends()` is FastAPI’s dependency injection system. It cleanly opens a DB session per request, hands it to your route, and **always** closes it afterward.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            filename: 'app/deps.py',
            code: `from collections.abc import Generator
from fastapi import Depends
from sqlalchemy.orm import Session
from app.database import SessionLocal

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db        # runs route handler with this session
    finally:
        db.close()      # ALWAYS runs, even if route raises!`,
          },
          {
            type: 'code',
            language: 'python',
            filename: 'app/routes/tasks.py',
            code: `@app.get("/tasks")
def list_tasks(db: Session = Depends(get_db)):
    return db.query(Task).all()`,
            caption: 'Common reusable dependencies: `get_db`, `get_current_user`, pagination params, and API key checks.',
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Why `yield` dependencies matter',
            text: 'Everything **before** `yield` runs before your endpoint (setup); everything in `finally:` runs **after** the response is sent (cleanup). That guarantees zero leaked DB connections even on unhandled 500 errors.',
          },
        ],
        takeaways: [
          'Use one DB session per request via `yield` inside `try ... finally: db.close()`.',
          '`Depends()` keeps routes thin and makes swapping dependencies in tests (`dependency_overrides`) trivial.',
        ],
        mcqs: [
          {
            id: 'fa-4-q1',
            question: 'In a `get_db()` dependency using `try: yield db finally: db.close()`, when does `db.close()` run?',
            options: [
              'Only if the route succeeds without errors',
              'Right after the route returns OR raises an exception (always during teardown)',
              'Only once when the server shuts down',
              'Before the route function starts',
            ],
            correctIndex: 1,
            explanation: 'Putting cleanup in `finally:` after `yield` ensures every request closes its DB session reliably.',
          },
          {
            id: 'fa-4-q2',
            question: 'Which other backend concern is commonly implemented with FastAPI `Depends()`?',
            options: [
              'Writing CSS stylesheets',
              'Extracting & verifying the authenticated current user (`get_current_user`)',
              'Formatting files with `ruff`',
              'Pushing commits to GitHub',
            ],
            correctIndex: 1,
            explanation: 'Auth guards, DB sessions, pagination options, and permission checks are all classic `Depends()` use cases.',
          },
          {
            id: 'fa-4-q3',
            question: 'What happens if a busy API forgets to close SQLAlchemy sessions after requests?',
            options: [
              'Nothing — PostgreSQL keeps infinite connections open',
              'The connection pool gets exhausted and new requests hang or fail',
              'Swagger `/docs` disappears',
              'Python deletes the database file',
            ],
            correctIndex: 1,
            explanation: 'Connection pools have a small fixed limit; leaked sessions quickly cause timeouts and 500 errors.',
          },
        ],
      },
      {
        id: 'apirouter-project-structure',
        title: 'APIRouter & project structure',
        readTimeMinutes: 2,
        summary:
          'Putting every route in one giant `main.py` breaks down fast. `APIRouter` splits features into clean files mounted back onto your main `FastAPI` app.',
        blocks: [
          { type: 'heading', text: 'Clean FastAPI folder layout' },
          {
            type: 'code',
            language: 'text',
            code: `app/
├── main.py          # creates FastAPI() & mounts routers
├── config.py        # loads .env settings
├── database.py      # SQLAlchemy engine & SessionLocal
├── models/          # SQLAlchemy ORM tables
├── schemas/         # Pydantic request/response schemas
├── routers/         # APIRouter modules (auth.py, tasks.py)
├── services/        # business logic helpers
└── tests/           # pytest suite`,
          },
          {
            type: 'code',
            language: 'python',
            code: `# app/routers/tasks.py
from fastapi import APIRouter
router = APIRouter(prefix="/tasks", tags=["tasks"])

@router.get("/")
def list_tasks():
    return []

# app/main.py
from fastapi import FastAPI
from app.routers import tasks

app = FastAPI()
app.include_router(tasks.router, prefix="/api/v1")
# Full route: GET /api/v1/tasks/`,
          },
        ],
        takeaways: [
          'Separate HTTP routing (`routers/`), validation (`schemas/`), DB tables (`models/`), and logic (`services/`).',
          'Use `APIRouter(prefix=..., tags=[...])` so `/docs` groups endpoints cleanly by resource.',
        ],
        mcqs: [
          {
            id: 'fa-5-q1',
            question: 'If `router = APIRouter(prefix="/tasks")` has `@router.get("/{id}")` and `main.py` calls `app.include_router(router, prefix="/api/v1")`, what is the final URL?',
            options: ['/tasks/{id}', '/api/v1/{id}', '/api/v1/tasks/{id}', '/tasks/api/v1/{id}'],
            correctIndex: 2,
            explanation: 'Prefixes combine outer-to-inner: `/api/v1` + `/tasks` + `/{id}`.',
          },
          {
            id: 'fa-5-q2',
            question: 'What is the purpose of `tags=["tasks"]` on an `APIRouter`?',
            options: [
              'It creates a PostgreSQL index',
              'It groups those endpoints under a clean section heading inside `/docs`',
              'It restricts access to admin users',
              'It forces JSON caching',
            ],
            correctIndex: 1,
            explanation: 'OpenAPI tags organize Swagger UI documentation by feature/resource.',
          },
          {
            id: 'fa-5-q3',
            question: 'In a structured FastAPI project, which folder usually holds Pydantic request/response models?',
            options: ['routers/', 'schemas/', 'tests/', 'migrations/'],
            correctIndex: 1,
            explanation: '`schemas/` holds Pydantic API contracts while `models/` holds SQLAlchemy database tables.',
          },
        ],
      },
      {
        id: 'httpexception-filtering-pagination',
        title: 'HTTPException, filtering & pagination',
        readTimeMinutes: 3,
        summary:
          'Real list endpoints never dump 100,000 rows in one response, and missing rows should never throw ugly 500 tracebacks. Use `HTTPException`, bounded pagination, and explicit filters.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `from fastapi import HTTPException, Query, status

@app.get("/tasks/{task_id}")
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )
    return task

@app.get("/tasks")
def list_tasks(
    done: bool | None = None,
    search: str | None = None,
    limit: int = Query(default=20, ge=1, le=100),   # cap max page size!
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = select(Task)
    if done is not None:
        stmt = stmt.where(Task.done == done)
    if search:
        stmt = stmt.where(Task.title.ilike(f"%{search}%"))
    return db.scalars(stmt.order_by(Task.id).limit(limit).offset(offset)).all()`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Always cap `limit` with `le=100`',
            text: 'Without an upper bound, a client requesting `?limit=1000000` can overload your database and spike server memory.',
          },
        ],
        takeaways: [
          'Raise `HTTPException` with a clear `status_code` and safe `detail` message (never leak stack traces).',
          'Use `Query(ge=1, le=100)` to enforce sane pagination bounds automatically.',
          'Check `if done is not None:` for boolean filters so `done=false` works properly!',
        ],
        mcqs: [
          {
            id: 'fa-6-q1',
            question: 'What happens if you write `if done:` instead of `if done is not None:` on an optional boolean filter `done: bool | None = None`?',
            options: [
              'Nothing changes — both behave identically',
              'Filtering by `?done=false` gets skipped completely because `False` is falsy!',
              'FastAPI returns 422',
              'Only deleted tasks are returned',
            ],
            correctIndex: 1,
            explanation: '`False` is falsy, so `if done:` fails to apply the `done == False` filter.',
          },
          {
            id: 'fa-6-q2',
            question: 'Why pass `le=100` in `limit: int = Query(default=20, ge=1, le=100)`?',
            options: [
              'PostgreSQL refuses queries larger than 100 rows',
              'It prevents clients from requesting huge page sizes that strain memory and DB load',
              'It converts `limit` to a string',
              'It speeds up password hashing',
            ],
            correctIndex: 1,
            explanation: 'Capping page size protects API stability and keeps response times predictable.',
          },
          {
            id: 'fa-6-q3',
            question: 'How does FastAPI respond when you `raise HTTPException(status_code=404, detail="Task not found")`?',
            options: [
              'It crashes the Uvicorn server',
              'It returns HTTP 404 with JSON body `{"detail": "Task not found"}`',
              'It returns HTTP 200 with `"error"`',
              'It logs out the user',
            ],
            correctIndex: 1,
            explanation: 'FastAPI catches `HTTPException` and formats it as a clean JSON error response with the specified status code.',
          },
        ],
      },
    ],
  },
  {
    id: 'code-quality-debugging',
    stageId: 'backend-core',
    number: 8,
    title: 'Code quality and debugging',
    shortDescription: 'Readable naming, small functions, ruff/black formatting, reading tracebacks & VS Code debugger.',
    lessons: [
      {
        id: 'naming-small-functions-ruff-black',
        title: 'Naming, small functions & ruff / black',
        readTimeMinutes: 2,
        summary:
          'Code is read far more often than it is written. Consistent naming, small single-purpose functions, and automated tools (`ruff`, `black`) eliminate clutter and catch bugs before runtime.',
        blocks: [
          { type: 'heading', text: 'PEP 8 naming conventions' },
          {
            type: 'table',
            headers: ['Construct', 'Convention', 'Example'],
            rows: [
              ['Variables & functions', '`snake_case`', '`get_active_users()`'],
              ['Classes', '`PascalCase`', '`OrderService`'],
              ['Constants', '`UPPER_SNAKE_CASE`', '`MAX_PAGE_SIZE = 100`'],
              ['Booleans', 'Question prefix', '`is_active`, `has_access`'],
            ],
          },
          { type: 'heading', text: 'Automate style & linting' },
          {
            type: 'code',
            language: 'bash',
            code: `# Ruff: ultra-fast linter AND formatter (replaces flake8 + isort + black)
ruff check .          # find unused imports, bugs, style issues
ruff check --fix .    # auto-fix safe lint issues
ruff format .         # format all Python files consistently

# Or Black (classic opinionated formatter)
black .`,
          },
        ],
        takeaways: [
          'Name functions with verbs (`calculate_total`, `fetch_user`) and variables with nouns.',
          'Break long functions into focused helpers — if a function does 4 unrelated things, split it.',
          'Let `ruff` or `black` handle formatting automatically so reviews focus on logic, not spacing.',
        ],
        mcqs: [
          {
            id: 'cq-1-q1',
            question: 'Which Python naming style follows PEP 8 for a class vs a function?',
            options: [
              'class `user_service`, def `CreateUser`',
              'class `UserService`, def `create_user`',
              'class `USER_SERVICE`, def `createUser`',
              'Both must be `UPPER_CASE`',
            ],
            correctIndex: 1,
            explanation: 'PEP 8 uses `PascalCase` for classes, `snake_case` for functions/variables, and `UPPER_SNAKE_CASE` for constants.',
          },
          {
            id: 'cq-1-q2',
            question: 'What is the difference between a **formatter** (like `black` / `ruff format`) and a **linter** (like `ruff check`)?',
            options: [
              'They are identical — both only delete comments',
              'A formatter rewrites code layout/style; a linter flags potential bugs, unused imports, and bad patterns',
              'A linter runs unit tests; a formatter deploys to Render',
              'Formatters only work on SQL',
            ],
            correctIndex: 1,
            explanation: 'Formatters enforce consistent whitespace/wrapping; linters analyze code for mistakes and anti-patterns.',
          },
          {
            id: 'cq-1-q3',
            question: 'Why are small, single-purpose functions easier to maintain?',
            options: [
              'They skip Python type checking',
              'They are simpler to name, read, reuse, and test in isolation',
              'They bypass Git merge conflicts entirely',
              'They automatically run asynchronously',
            ],
            correctIndex: 1,
            explanation: 'When a function has one clear job, bugs are obvious and unit tests stay short.',
          },
        ],
      },
      {
        id: 'tracebacks-vscode-debugger',
        title: 'Tracebacks & the VS Code debugger',
        readTimeMinutes: 2,
        summary:
          'When Python crashes, the traceback gives you the exact map of what happened. Pair that with VS Code breakpoints and you’ll stop guessing with random `print()` statements.',
        blocks: [
          { type: 'heading', text: 'How to read a traceback (bottom-up!)' },
          {
            type: 'code',
            language: 'text',
            code: `Traceback (most recent call last):
  File "app/routers/orders.py", line 24, in create_order
    total = apply_discount(order.subtotal, user)
  File "app/services/pricing.py", line 11, in apply_discount
    return subtotal * (1 - user["discount"])
TypeError: unsupported operand type(s) for -: 'int' and 'NoneType'`,
          },
          {
            type: 'bullets',
            items: [
              '**1. Read the LAST line first**: tells you *what* went wrong (`TypeError: int - NoneType`).',
              '**2. Read the frame right above it**: tells you *where* in your code it crashed (`pricing.py:11`).',
              '**3. Walk upward**: see how bad data arrived there (`orders.py:24`).',
            ],
          },
          { type: 'heading', text: 'VS Code debugger essentials' },
          {
            type: 'bullets',
            items: [
              '**Breakpoint** (click left of line number): pauses execution so you can inspect live variables.',
              '**Step Over (`F10`)**: run the current line and pause on the next.',
              '**Step Into (`F11`)**: jump inside the function being called on this line.',
              '**Call Stack & Watch**: inspect exact variable values right before the crash.',
            ],
          },
        ],
        takeaways: [
          'Always read Python tracebacks from the **bottom up**: error type/message first, then your closest file frame.',
          'Skip noisy `site-packages/` frames and focus on the lines inside your own project.',
          'Use breakpoints + Step Over/Into to see real runtime state instead of edit-print-rerun loops.',
        ],
        mcqs: [
          {
            id: 'cq-2-q1',
            question: 'Where should your eyes go FIRST when reading a long Python traceback?',
            options: [
              'The very first line at the top',
              'The last line at the bottom (exception type and message), then the frame in your code right above it',
              'The middle line',
              'Only lines inside `site-packages/`',
            ],
            correctIndex: 1,
            explanation: 'Python prints tracebacks oldest-call-first, so the actual error and crash site sit at the bottom.',
          },
          {
            id: 'cq-2-q2',
            question: 'In the VS Code debugger, what does **Step Into (`F11`)** do?',
            options: [
              'Deletes the breakpoint',
              'Enters the function called on the current line to debug inside it',
              'Skips straight to the end of the program',
              'Commits your changes to Git',
            ],
            correctIndex: 1,
            explanation: 'Step Over executes a call and stays in the current function; Step Into pauses on the first line inside the callee.',
          },
          {
            id: 'cq-2-q3',
            question: 'What is `TypeError: unsupported operand type(s) for -: \'int\' and \'NoneType\'` telling you?',
            options: [
              'A module failed to import',
              'Your code tried to subtract `None` from an integer (likely a missing/unset value)',
              'The file does not exist',
              'The database port is wrong',
            ],
            correctIndex: 1,
            explanation: 'Reading the exact types in the message immediately narrows down which variable is unexpectedly `None`.',
          },
        ],
      },
    ],
  },
  {
    id: 'postgresql-sqlalchemy',
    stageId: 'backend-core',
    number: 9,
    title: 'PostgreSQL and SQLAlchemy',
    shortDescription: 'PostgreSQL & psql, SQLAlchemy 2.0 models/relationships/queries, session lifecycle & .env.',
    lessons: [
      {
        id: 'postgresql-and-psql',
        title: 'PostgreSQL setup & psql essentials',
        readTimeMinutes: 2,
        summary:
          'SQLite is great for learning and small tools; **PostgreSQL** is the production standard for Python backends thanks to concurrency, strict types, JSONB, and reliability.',
        blocks: [
          { type: 'heading', text: 'Essential `psql` meta-commands' },
          {
            type: 'code',
            language: 'bash',
            code: `# Connect with a connection URL
psql "postgresql://postgres:password@localhost:5432/taskflow"

# Inside psql:
\\l          # list all databases
\\c taskflow # connect to database
\\dt         # list tables
\\d users    # describe columns, types, indexes & constraints of users
\\q          # quit`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Why switch from SQLite to PostgreSQL?',
            text: 'SQLite allows only one writer at a time (database file locking). PostgreSQL handles many concurrent writers, enforces column types strictly, supports rich indexing, and works natively on Render/Railway.',
          },
        ],
        takeaways: [
          'Remember `\\l` (databases), `\\dt` (tables), `\\d <table>` (schema), `\\q` (quit).',
          'Standard connection URL format: `postgresql+psycopg://user:password@host:5432/dbname`.',
        ],
        mcqs: [
          {
            id: 'pg-1-q1',
            question: 'Inside the `psql` CLI, which command shows columns, types, and constraints of the `tasks` table?',
            options: ['\\l tasks', '\\d tasks', '\\q tasks', 'SHOW tasks;'],
            correctIndex: 1,
            explanation: '`\\d <table>` describes a table’s structure in PostgreSQL.',
          },
          {
            id: 'pg-1-q2',
            question: 'Why do most production Python APIs choose PostgreSQL over SQLite?',
            options: [
              'SQLite cannot store text strings',
              'PostgreSQL handles concurrent writes, enforces strict types, and scales cleanly as a network service',
              'PostgreSQL does not require SQL queries',
              'SQLite cannot use primary keys',
            ],
            correctIndex: 1,
            explanation: 'SQLite locks the whole file during writes; Postgres is built for concurrent multi-user web traffic.',
          },
          {
            id: 'pg-1-q3',
            question: 'Which command lists all tables in the currently connected PostgreSQL database in `psql`?',
            options: ['\\dt', '\\ls', '\\tables', 'LIST;'],
            correctIndex: 0,
            explanation: '`\\dt` stands for "describe tables" in `psql`.',
          },
        ],
      },
      {
        id: 'sqlalchemy-2-models-queries',
        title: 'SQLAlchemy 2.0 models, relationships & queries',
        readTimeMinutes: 3,
        summary:
          'SQLAlchemy 2.0 gives you fully type-checked Python models mapped to database tables, plus a clean SQL-like `select()` API that prevents SQL injection automatically.',
        blocks: [
          { type: 'heading', text: 'Models & relationships (2.0 style)' },
          {
            type: 'code',
            language: 'python',
            code: `from sqlalchemy import ForeignKey, String, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    tasks: Mapped[list["Task"]] = relationship(back_populates="owner")

class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(200))
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    owner: Mapped["User"] = relationship(back_populates="tasks")`,
          },
          { type: 'heading', text: '2.0 queries with `select()`' },
          {
            type: 'code',
            language: 'python',
            code: `# Single item by PK
user = db.get(User, 1)

# Filtered query
stmt = select(Task).where(Task.owner_id == 1).order_by(Task.id.desc())
tasks = db.scalars(stmt).all()`,
            caption: 'SQLAlchemy 2.0 uses `select(...)` + `db.scalars(...)` rather than legacy `db.query(...)`.',
          },
        ],
        takeaways: [
          'Use `Mapped[...]` and `mapped_column(...)` for modern typed SQLAlchemy 2.0 models.',
          'Link both sides cleanly with `relationship(back_populates="...")`.',
          'Add `index=True` on columns frequently searched in `WHERE` clauses (like `email`).',
        ],
        mcqs: [
          {
            id: 'pg-2-q1',
            question: 'In SQLAlchemy 2.0, which style executes a `select(User)` query returning `User` model instances directly?',
            options: [
              'db.scalars(select(User)).all()',
              'User.find_all_json()',
              'db.select_raw("User")',
              'select(User).fetch()',
            ],
            correctIndex: 0,
            explanation: '`db.scalars(stmt).all()` unwraps each row directly to the mapped ORM object (`User`).',
          },
          {
            id: 'pg-2-q2',
            question: 'What does `back_populates="owner"` do on `User.tasks = relationship(...)`?',
            options: [
              'Deletes all tasks when a user logs out',
              'Keeps both sides (`user.tasks` and `task.owner`) synchronized in Python',
              'Adds a SQL `UNIQUE` constraint',
              'Creates an API endpoint automatically',
            ],
            correctIndex: 1,
            explanation: '`back_populates` connects the two relationship attributes bi-directionally.',
          },
          {
            id: 'pg-2-q3',
            question: 'Why add `index=True` on `User.email`?',
            options: [
              'To encrypt email values',
              'To make lookups like `WHERE email = ...` during login much faster as the table grows',
              'To allow duplicate emails',
              'SQLAlchemy requires it on every string column',
            ],
            correctIndex: 1,
            explanation: 'An index avoids scanning every single row on lookup queries (`unique=True` also creates one in Postgres).',
          },
        ],
      },
      {
        id: 'session-lifecycle',
        title: 'Session lifecycle & unit of work',
        readTimeMinutes: 2,
        summary:
          'A SQLAlchemy `Session` is a short-lived workspace ("unit of work") for **one** request: stage changes with `add()`, persist with `commit()`, undo with `rollback()`, reload defaults with `refresh()`.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `task = Task(title="Ship API", owner_id=current_user.id)
db.add(task)        # staged in memory (NOT written yet)
db.commit()         # writes transaction permanently to DB
db.refresh(task)    # reloads DB-generated fields (id, created_at)
return task`,
          },
          {
            type: 'bullets',
            items: [
              '**One session per request**: never share a global `Session` across requests — sessions are not thread-safe.',
              '**`db.flush()` vs `db.commit()`**: `flush()` sends SQL inside the open transaction (so you can read `task.id`); `commit()` finishes and saves the transaction.',
              '**On exception**: call `db.rollback()` so the session/connection returns cleanly to the pool.',
            ],
          },
        ],
        takeaways: [
          'Flow: `db.add(obj)` → `db.commit()` → `db.refresh(obj)` → return response.',
          'Never reuse one global `Session` object across concurrent HTTP requests.',
        ],
        mcqs: [
          {
            id: 'pg-3-q1',
            question: 'Why do FastAPI endpoints commonly call `db.refresh(task)` right after `db.commit()`?',
            options: [
              'To restart PostgreSQL',
              'To reload database-generated values (like auto-increment `id` or `created_at`) onto the Python object',
              'To delete cached cookies',
              'To close the connection pool',
            ],
            correctIndex: 1,
            explanation: 'After `commit()`, SQLAlchemy expires attributes by default; `refresh()` fetches the freshly committed row.',
          },
          {
            id: 'pg-3-q2',
            question: 'What is the difference between `db.flush()` and `db.commit()`?',
            options: [
              '`flush()` deletes the table; `commit()` saves it',
              '`flush()` sends pending SQL inside the current transaction (still rollback-able); `commit()` makes it permanent',
              'They do the exact same thing',
              '`commit()` only works with SQLite',
            ],
            correctIndex: 1,
            explanation: '`flush()` lets you get generated IDs mid-transaction while keeping everything atomic until `commit()`.',
          },
          {
            id: 'pg-3-q3',
            question: 'Should you create ONE global `db = SessionLocal()` at module import time for your whole FastAPI app?',
            options: [
              'Yes — it saves memory',
              'No — sessions are not thread-safe and must be created per request (via `Depends(get_db)`)',
              'Yes, as long as you use `GET` routes',
              'Only on Windows',
            ],
            correctIndex: 1,
            explanation: 'Concurrent requests sharing one session corrupt transactions and trigger errors.',
          },
        ],
      },
      {
        id: 'env-vars-dotenv',
        title: 'Environment variables & .env',
        readTimeMinutes: 2,
        summary:
          'Twelve-factor backends keep secrets and environment-specific settings (DB URL, JWT secret, CORS origins) **outside** source code using environment variables and `.env` locally.',
        blocks: [
          {
            type: 'code',
            language: 'ini',
            filename: '.env.example',
            code: `DATABASE_URL=postgresql+psycopg://postgres:changeme@localhost:5432/taskflow
SECRET_KEY=replace-with-long-random-secret
DEBUG=false`,
          },
          {
            type: 'code',
            language: 'python',
            filename: 'app/config.py',
            code: `from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    debug: bool = False

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()  # fails fast at startup if required vars are missing!`,
          },
        ],
        takeaways: [
          'Keep `.env` out of Git; commit `.env.example` with safe placeholders.',
          'Validate required env vars at startup with `pydantic-settings` so missing config fails immediately.',
          'In production (Render/Railway), set env vars in the host dashboard — no `.env` file uploaded.',
        ],
        mcqs: [
          {
            id: 'pg-4-q1',
            question: 'Why use `pydantic-settings` (`BaseSettings`) instead of calling `os.getenv("SECRET_KEY")` scattered across files?',
            options: [
              'It makes secrets public automatically',
              'It centralizes config, parses types (`bool`, `int`), and fails fast on startup if a required variable is missing',
              'It replaces Git branches',
              'It disables `.env` files completely',
            ],
            correctIndex: 1,
            explanation: 'Failing loudly at boot beats crashing 2 hours later on the first login request.',
          },
          {
            id: 'pg-4-q2',
            question: 'In cloud hosting (Render/Railway), where do production secrets like `DATABASE_URL` live?',
            options: [
              'Hardcoded inside `app/main.py`',
              'In the platform’s encrypted Environment Variables settings',
              'Committed inside `.env` on GitHub',
              'Inside `README.md`',
            ],
            correctIndex: 1,
            explanation: 'Cloud hosts inject environment variables directly into the running process.',
          },
          {
            id: 'pg-4-q3',
            question: 'What happens if `DEBUG=false` is parsed by `pydantic-settings` when the field is typed `debug: bool`?',
            options: [
              'It stays the truthy string `"false"`',
              'Pydantic converts it to the real boolean `False`',
              'It raises SyntaxError',
              'It becomes `None`',
            ],
            correctIndex: 1,
            explanation: 'A subtle bug with raw `os.getenv` is that `bool("false")` is `True` — Pydantic parses `"false"` cleanly to `False`.',
          },
        ],
      },
    ],
  },
  {
    id: 'pydantic-and-alembic',
    stageId: 'backend-core',
    number: 10,
    title: 'Pydantic and Alembic',
    shortDescription: 'Create/Update/Read schemas, validation, custom validators, from_attributes & Alembic migrations.',
    lessons: [
      {
        id: 'create-update-read-schemas',
        title: 'Create, update & read schemas',
        readTimeMinutes: 2,
        summary:
          'Never reuse one schema for every operation. Creating requires a password, updating makes fields optional for `PATCH`, and reading exposes `id` + `created_at` (never secrets).',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `from datetime import datetime
from pydantic import BaseModel

class TaskBase(BaseModel):
    title: str
    description: str | None = None

class TaskCreate(TaskBase):
    pass                         # client sends title (+ optional description)

class TaskUpdate(BaseModel):
    title: str | None = None     # all fields optional for PATCH!
    done: bool | None = None

class TaskRead(TaskBase):
    id: int
    done: bool
    created_at: datetime`,
          },
          {
            type: 'code',
            language: 'python',
            code: `# Applying a PATCH cleanly without wiping untouched fields:
updates = payload.model_dump(exclude_unset=True)
for field, value in updates.items():
    setattr(task, field, value)`,
            caption: '`exclude_unset=True` is the secret weapon for safe `PATCH` endpoints!',
          },
        ],
        takeaways: [
          'Split schemas into `Create` (required input), `Update` (all optional for PATCH), and `Read` (output with IDs/timestamps).',
          'Use `payload.model_dump(exclude_unset=True)` so omitted PATCH fields are not overwritten with `None`.',
        ],
        mcqs: [
          {
            id: 'pa-1-q1',
            question: 'What does `payload.model_dump(exclude_unset=True)` do in a `PATCH` endpoint?',
            options: [
              'Deletes null rows from PostgreSQL',
              'Returns a dict containing ONLY the fields the client actually included in the JSON body',
              'Encrypts all string values',
              'Skips Pydantic validation',
            ],
            correctIndex: 1,
            explanation: 'Without `exclude_unset=True`, omitted optional fields default to `None` and could accidentally overwrite real DB values.',
          },
          {
            id: 'pa-1-q2',
            question: 'Why should `UserRead` NOT simply inherit `password: str` from `UserCreate`?',
            options: [
              'Pydantic forbids inheriting strings',
              'So password/hash fields are never accidentally serialized in API responses',
              'It makes SQL slower',
              'FastAPI blocks inheritance',
            ],
            correctIndex: 1,
            explanation: 'Keep input secrets strictly on `Create` schemas; put only safe public fields on `Read` schemas.',
          },
          {
            id: 'pa-1-q3',
            question: 'On a `TaskUpdate` schema meant for `PATCH /tasks/{id}`, how should fields generally be typed?',
            options: [
              'All strictly required',
              'Optional with default `None` so clients can send only the fields they want to change',
              'All typed as `list[str]`',
              'Without type annotations',
            ],
            correctIndex: 1,
            explanation: '`PATCH` represents a partial update, so every editable field should be optional.',
          },
        ],
      },
      {
        id: 'field-validation-from-attributes',
        title: 'Field validation, validators & from_attributes',
        readTimeMinutes: 3,
        summary:
          'Pydantic v2 lets you constrain strings/numbers with `Field(...)`, run custom business checks with `@field_validator`, and read SQLAlchemy objects directly via `from_attributes=True`.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `from pydantic import BaseModel, ConfigDict, Field, field_validator

class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    priority: int = Field(default=3, ge=1, le=5)

    @field_validator("title")
    @classmethod
    def strip_and_check(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Title cannot be blank spaces")
        return cleaned

class TaskRead(BaseModel):
    id: int
    title: str
    priority: int
    model_config = ConfigDict(from_attributes=True)  # reads ORM objects!`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Pydantic v2 renamed `orm_mode`',
            text: 'In Pydantic v1 it was `class Config: orm_mode = True`. In Pydantic v2, always use **`model_config = ConfigDict(from_attributes=True)`** so Pydantic reads `task.id` instead of expecting `task["id"]`.',
          },
        ],
        takeaways: [
          'Use `Field(min_length=..., max_length=..., ge=..., le=...)` for declarative bounds.',
          'Normalize inputs (like `.strip()` or `.lower()` on emails) inside `@field_validator`.',
          'Enable `ConfigDict(from_attributes=True)` on `Read` schemas returning SQLAlchemy models.',
        ],
        mcqs: [
          {
            id: 'pa-2-q1',
            question: 'In Pydantic v2, what does `model_config = ConfigDict(from_attributes=True)` enable?',
            options: [
              'Automatic SQL table creation',
              'Reading fields from object attributes (like SQLAlchemy ORM models) instead of only dicts',
              'Skipping validation on nested models',
              'Generating JWT tokens',
            ],
            correctIndex: 1,
            explanation: 'SQLAlchemy returns objects with attributes (`user.email`), not dicts; `from_attributes=True` bridges them seamlessly.',
          },
          {
            id: 'pa-2-q2',
            question: 'Which `Field` option ensures `priority` is between 1 and 5 inclusive?',
            options: ['min=1, max=5', 'ge=1, le=5', 'from=1, to=5', 'range=(1, 5)'],
            correctIndex: 1,
            explanation: '`ge` = greater than or equal (`>=`), `le` = less than or equal (`<=`).',
          },
          {
            id: 'pa-2-q3',
            question: 'What happens if a `@field_validator` raises `ValueError("cannot be blank")` during a FastAPI request?',
            options: [
              'The server crashes with 500',
              'FastAPI returns `422 Unprocessable Entity` containing that validation error message',
              'Pydantic silently ignores it',
              'It returns `200 OK`',
            ],
            correctIndex: 1,
            explanation: 'Raising `ValueError` inside a Pydantic validator integrates directly with FastAPI’s `422` validation response.',
          },
        ],
      },
      {
        id: 'alembic-migrations',
        title: 'Database migrations with Alembic',
        readTimeMinutes: 3,
        summary:
          'When your app is live with real users, you can’t drop and recreate tables whenever you add a column. **Alembic** tracks versioned schema changes — like Git for your database.',
        blocks: [
          { type: 'heading', text: 'Core Alembic workflow' },
          {
            type: 'code',
            language: 'bash',
            code: `# 1. Initialize once in your repo
alembic init alembic

# 2. Edit SQLAlchemy model (e.g., add Task.due_date), then generate migration
alembic revision --autogenerate -m "add due_date to tasks"

# 3. REVIEW the generated file in alembic/versions/! Always inspect it.

# 4. Apply pending migrations to the database
alembic upgrade head

# 5. Undo the most recent migration if needed
alembic downgrade -1`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Never trust `--autogenerate` blindly',
            text: 'Autogenerate cannot always tell a **column rename** apart from **drop + add** (which would destroy existing data!). Always open and read the generated migration before committing or running it.',
          },
        ],
        takeaways: [
          'Commit `alembic/versions/*.py` files to Git alongside your model changes.',
          'Always review autogenerated migrations before running `alembic upgrade head`.',
          'Stop calling `Base.metadata.create_all()` in production once Alembic manages your schema.',
        ],
        mcqs: [
          {
            id: 'pa-3-q1',
            question: 'Which command applies all pending Alembic migrations to bring your database up to the latest schema?',
            options: [
              'alembic revision --apply',
              'alembic upgrade head',
              'alembic push main',
              'alembic sync all',
            ],
            correctIndex: 1,
            explanation: '`upgrade head` runs every unapplied migration script in order up to the newest revision.',
          },
          {
            id: 'pa-3-q2',
            question: 'Why must you ALWAYS manually inspect a file generated by `alembic revision --autogenerate`?',
            options: [
              'Alembic generates invalid Python syntax',
              'It can misinterpret a renamed column as dropping the old column (data loss!) and adding a new one',
              'It removes your `.gitignore`',
              'It executes `DROP DATABASE` automatically',
            ],
            correctIndex: 1,
            explanation: 'Reviewing migrations prevents accidental destructive operations on live production data.',
          },
          {
            id: 'pa-3-q3',
            question: 'Should you commit the migration scripts inside `alembic/versions/` to Git?',
            options: [
              'No — add them to `.gitignore`',
              'Yes — every environment (teammates, staging, production) applies the same versioned history',
              'Only if they fail',
              'Only on Fridays',
            ],
            correctIndex: 1,
            explanation: 'Migration files are source code representing your schema’s history across every environment.',
          },
        ],
      },
    ],
  },
];
