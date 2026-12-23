import type { Module } from '../types';

export const STAGE_4_MODULES: Module[] = [
  {
    id: 'authentication',
    stageId: 'production',
    number: 11,
    title: 'Authentication',
    shortDescription: 'Password hashing with bcrypt, register/login flows, JWT tokens, protected routes & data ownership.',
    lessons: [
      {
        id: 'password-hashing-bcrypt',
        title: 'Password hashing with bcrypt',
        readTimeMinutes: 2,
        summary:
          'Never store plaintext passwords — and never use fast hashes like SHA-256 or MD5 for passwords. **bcrypt** is intentionally slow and adds a unique random **salt** per password.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `import bcrypt

def hash_password(plain: str) -> str:
    salt = bcrypt.gensalt()  # unique random salt every time
    return bcrypt.hashpw(plain.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

# Hashing is ONE-WAY — you cannot decrypt it back!
h = hash_password("hunter2")
verify_password("hunter2", h)  # True
verify_password("wrong", h)    # False`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Why slow + salted matters',
            text: 'A unique salt stops attackers from using precomputed lookup tables ("rainbow tables") and guarantees two users with the same password get **different** hashes. Slowness makes brute-force guessing massively expensive.',
          },
        ],
        takeaways: [
          'Hashing is **one-way** (unlike encryption, which is reversible).',
          'Never use MD5 or plain SHA-256 for passwords — use `bcrypt` or `argon2`.',
          'Two users with the same password must produce different hashes because of per-password salts.',
        ],
        mcqs: [
          {
            id: 'auth-1-q1',
            question: 'Two users both pick `"Summer2026!"` as their password. With `bcrypt`, how do their stored hashes compare?',
            options: [
              'They are identical',
              'They are completely different because each gets a unique random salt',
              'bcrypt rejects the second user’s password',
              'They share the same first 16 characters of plaintext',
            ],
            correctIndex: 1,
            explanation: 'Each `gensalt()` call generates a fresh salt stored inside the hash string itself.',
          },
          {
            id: 'auth-1-q2',
            question: 'Why is `SHA-256` alone a poor choice for storing user passwords?',
            options: [
              'It cannot hash strings longer than 8 chars',
              'It is designed to be blazing fast, letting attackers brute-force billions of guesses per second',
              'It is reversible with a key',
              'PostgreSQL refuses to store it',
            ],
            correctIndex: 1,
            explanation: 'Password hashers like `bcrypt` or `Argon2` are intentionally slow and salted.',
          },
          {
            id: 'auth-1-q3',
            question: 'How does your login endpoint check a submitted password against the database?',
            options: [
              'Decrypt the stored hash back into plaintext and compare with `==`',
              'Use `bcrypt.checkpw(plain_bytes, stored_hash_bytes)` to re-hash with the stored salt and compare safely',
              'Compare lengths only',
              'Send the hash to the browser',
            ],
            correctIndex: 1,
            explanation: 'Hashes are one-way and cannot be decrypted; `checkpw` performs constant-time verification.',
          },
        ],
      },
      {
        id: 'register-and-login',
        title: 'Register & login flows',
        readTimeMinutes: 3,
        summary:
          'Good auth flows normalize emails, prevent duplicates, hash passwords before saving, and return generic login errors so attackers can’t guess which emails exist.',
        blocks: [
          { type: 'heading', text: 'Register vs Login checklist' },
          {
            type: 'bullets',
            items: [
              '**Register (`POST /auth/register`)**: normalize email (`.strip().lower()`), return `409 Conflict` if email already exists, hash password, save user, return safe `UserRead` (`201 Created`).',
              '**Login (`POST /auth/login`)**: look up user by email, verify password with `bcrypt.checkpw`, return **the exact same `401`** error whether the email or password failed, otherwise issue a signed JWT.',
            ],
          },
          {
            type: 'code',
            language: 'python',
            code: `user = db.scalar(select(User).where(User.email == email.lower()))
if not user or not verify_password(password, user.hashed_password):
    # Generic message avoids leaking whether the email is registered!
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password",
    )`,
          },
        ],
        takeaways: [
          'Always return a generic `"Invalid email or password"` on login failure to prevent user enumeration.',
          'Enforce `UNIQUE` on `email` in the DB and handle duplicate registrations gracefully with `409 Conflict`.',
          'Never log plaintext passwords or tokens.',
        ],
        mcqs: [
          {
            id: 'auth-2-q1',
            question: 'Why should login return `"Invalid email or password"` for BOTH unknown emails and wrong passwords?',
            options: [
              'It saves 5 bytes of JSON bandwidth',
              'It prevents attackers from discovering which email addresses have accounts (user enumeration)',
              'HTTP 401 forbids mentioning passwords',
              'bcrypt cannot tell the difference',
            ],
            correctIndex: 1,
            explanation: 'Distinct error messages like `"Email not found"` let attackers scrape valid accounts.',
          },
          {
            id: 'auth-2-q2',
            question: 'Which HTTP status code fits best when someone tries to register with an email that already exists?',
            options: ['200 OK', '404 Not Found', '409 Conflict', '500 Internal Server Error'],
            correctIndex: 2,
            explanation: '`409 Conflict` communicates that the request conflicts with existing state (duplicate unique email).',
          },
          {
            id: 'auth-2-q3',
            question: 'Why should emails be normalized with `.strip().lower()` before storing and querying?',
            options: [
              'To satisfy bcrypt requirements',
              'So `Ada@Example.com` and `ada@example.com` are treated as the same account',
              'SQL only stores lowercase letters',
              'To speed up DNS lookups',
            ],
            correctIndex: 1,
            explanation: 'Consistent normalization avoids confusing duplicate accounts or failed logins due to capitalization.',
          },
        ],
      },
      {
        id: 'jwt-tokens',
        title: 'JWT tokens (structure, signing & expiry)',
        readTimeMinutes: 3,
        summary:
          'A **JWT** (JSON Web Token) lets your stateless API trust *who* is calling without querying a session store for every check — just remember: JWTs are **signed, NOT encrypted**.',
        blocks: [
          { type: 'heading', text: 'The 3 dot-separated parts' },
          {
            type: 'code',
            language: 'text',
            code: `header.payload.signature
  │       │        │
 alg    claims   HMAC/RSA proof verified with SECRET_KEY`,
          },
          {
            type: 'code',
            language: 'python',
            code: `from datetime import datetime, timedelta, timezone
import jwt

def create_access_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=30)
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.secret_key, algorithm="HS256")`,
            caption: 'Store only minimal claims (`sub`, `exp`) — NEVER passwords, card numbers, or private secrets inside a JWT payload!',
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Anyone can Base64-decode a JWT payload!',
            text: 'Signing proves the token was **not tampered with**, NOT that its contents are secret. Anyone holding the token can read the payload. Always set a short expiry (`exp`) and send tokens only over **HTTPS**.',
          },
        ],
        takeaways: [
          'JWT = `header.payload.signature` — Base64URL-encoded and cryptographically **signed** (not encrypted).',
          'Always include `exp` (expiration) and keep `SECRET_KEY` strong, random, and in env vars.',
          'Never put sensitive data inside a JWT payload.',
        ],
        mcqs: [
          {
            id: 'auth-3-q1',
            question: 'Is it safe to put a user’s secret API key or password inside a JWT payload?',
            options: [
              'Yes — JWT payloads are encrypted by default',
              'No — JWT payloads are only Base64URL-encoded and anyone with the token can decode and read them',
              'Yes, if you use `HS256`',
              'Only if the token expires in 1 hour',
            ],
            correctIndex: 1,
            explanation: 'A JWT signature prevents *tampering*, not *reading*. Keep payloads minimal (e.g., `sub`, `exp`).',
          },
          {
            id: 'auth-3-q2',
            question: 'What does the standard JWT claim `exp` represent?',
            options: [
              'The user’s experience level',
              'The expiration timestamp after which the token must be rejected',
              'The export format',
              'The password salt',
            ],
            correctIndex: 1,
            explanation: 'Short-lived `exp` limits the damage if an access token is ever leaked.',
          },
          {
            id: 'auth-3-q3',
            question: 'If an attacker modifies `"sub": "1"` to `"sub": "2"` inside a JWT without knowing your `SECRET_KEY`, what happens on the server?',
            options: [
              'The server accepts them as user 2',
              'Signature verification fails and the server rejects the token with `401`',
              'The server upgrades them to admin',
              'The token auto-renews',
            ],
            correctIndex: 1,
            explanation: 'Changing even one character breaks the cryptographic signature.',
          },
        ],
      },
      {
        id: 'protected-routes-ownership',
        title: 'Protected routes & data ownership',
        readTimeMinutes: 3,
        summary:
          '**Authentication** verifies *who* you are. **Authorization (ownership)** verifies *what you are allowed to touch* — never forget to check `task.owner_id == current_user.id`!',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your task")
    db.delete(task)
    db.commit()`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Beware IDOR bugs (Broken Object Level Authorization)',
            text: 'Being logged in does NOT mean User A may read or delete `/tasks/99` belonging to User B. Always scope queries with `.where(Task.owner_id == current_user.id)` or verify ownership explicitly.',
          },
        ],
        takeaways: [
          'Protect routes with `current_user: User = Depends(get_current_user)`.',
          'Check ownership (`resource.owner_id == current_user.id`) on every single read, update, and delete!',
          'Return `401` for missing/invalid tokens; `403` (or `404` to hide existence) for another user’s resource.',
        ],
        mcqs: [
          {
            id: 'auth-4-q1',
            question: 'User A is logged in and sends `DELETE /tasks/52`, where task 52 belongs to User B. Your route checks `get_current_user` but forgets to check `task.owner_id`. What vulnerability is this?',
            options: [
              'SQL injection',
              'Broken object-level authorization / IDOR',
              'Cross-origin error',
              'Missing `.gitignore`',
            ],
            correctIndex: 1,
            explanation: 'Authentication alone only proves who the caller is — ownership checks stop users from accessing each other’s records.',
          },
          {
            id: 'auth-4-q2',
            question: 'Where do clients normally send a JWT access token on protected API requests?',
            options: [
              'Inside the URL path like `/tasks/eyJhbG...`',
              'In the `Authorization: Bearer <token>` HTTP header',
              'Inside `README.md`',
              'As the HTTP status code',
            ],
            correctIndex: 1,
            explanation: '`OAuth2PasswordBearer` automatically extracts the token from the `Authorization: Bearer ...` header.',
          },
          {
            id: 'auth-4-q3',
            question: 'Always specifying `algorithms=["HS256"]` in `jwt.decode(...)` protects you against what?',
            options: [
              'Slow SQL queries',
              'Algorithm-confusion / `"none"` algorithm token forgery attacks',
              'Missing `.env` files',
              'Forgot-password emails',
            ],
            correctIndex: 1,
            explanation: 'Never trust the algorithm advertised by an untrusted token header — explicitly pin the allowed algorithm list.',
          },
        ],
      },
    ],
  },
  {
    id: 'testing',
    stageId: 'production',
    number: 12,
    title: 'Testing',
    shortDescription: 'pytest, fixtures, parametrize, coverage, FastAPI TestClient & test database overrides.',
    lessons: [
      {
        id: 'pytest-fixtures-parametrize-coverage',
        title: 'pytest, fixtures, parametrize & coverage',
        readTimeMinutes: 3,
        summary:
          'Automated tests catch regressions in seconds so you can refactor and deploy confidently. `pytest` uses plain `assert`, reusable fixtures, and clean parametrized cases.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            filename: 'tests/test_pricing.py',
            code: `import pytest
from app.services.pricing import apply_discount

@pytest.fixture
def sample_price() -> int:
    return 100

@pytest.mark.parametrize(
    "pct,expected",
    [
        (0, 100.0),
        (10, 90.0),
        (50, 50.0),
    ],
)
def test_apply_discount(sample_price: int, pct: int, expected: float):
    assert apply_discount(sample_price, pct) == expected`,
          },
          {
            type: 'code',
            language: 'bash',
            code: `pytest                         # run all tests
pytest --cov=app --cov-report=term-missing   # see uncovered lines`,
          },
        ],
        takeaways: [
          'Follow the **Arrange → Act → Assert** pattern inside `test_*.py` files.',
          'Fixtures eliminate repeated setup; `@pytest.mark.parametrize` tests many cases without copy-paste.',
          'Coverage shows **untested lines** — aim to cover critical paths & edge cases, not just chase 100%.',
        ],
        mcqs: [
          {
            id: 'test-1-q1',
            question: 'What does `@pytest.mark.parametrize("a,b,expected", [(1,2,3), (4,5,9)])` do?',
            options: [
              'Runs only the first tuple',
              'Runs the test function once per tuple as separate reported test cases',
              'Skips the test in CI',
              'Connects to PostgreSQL',
            ],
            correctIndex: 1,
            explanation: 'Parametrizing lets you verify many inputs/edge cases cleanly with zero duplicated test code.',
          },
          {
            id: 'test-1-q2',
            question: 'What does a `pytest` fixture provide?',
            options: [
              'Reusable test setup (and optional teardown via `yield`) injected by parameter name',
              'A production web server',
              'Automatic code formatting',
              'A replacement for Git',
            ],
            correctIndex: 0,
            explanation: 'Fixtures keep tests DRY — perfect for sample users, auth headers, or temporary DB sessions.',
          },
          {
            id: 'test-1-q3',
            question: 'What does `--cov-report=term-missing` show you after running `pytest`?',
            options: [
              'Only which tests passed',
              'Which exact line numbers in your code were NOT executed during the test run',
              'Your slowest SQL queries',
              'Outdated pip packages',
            ],
            correctIndex: 1,
            explanation: 'Spotting missing lines helps you write targeted tests for untested error branches.',
          },
        ],
      },
      {
        id: 'fastapi-testclient',
        title: 'FastAPI TestClient',
        readTimeMinutes: 2,
        summary:
          'FastAPI’s `TestClient` lets you fire real HTTP requests (`GET`, `POST`, `PATCH`, `DELETE`) against your app directly in memory — fast, deterministic, and no separate server needed.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            filename: 'tests/test_health.py',
            code: `from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}

def test_create_task_requires_auth():
    resp = client.post("/tasks", json={"title": "Buy milk"})
    assert resp.status_code == 401`,
          },
        ],
        takeaways: [
          'Always test BOTH happy paths (`200`/`201`) and failure paths (`401`, `403`, `404`, `422`).',
          'Assert both `resp.status_code` AND the important keys/values in `resp.json()`.',
        ],
        mcqs: [
          {
            id: 'test-2-q1',
            question: 'Do you need Uvicorn running in another terminal to use FastAPI’s `TestClient(app)`?',
            options: [
              'Yes — always on port 8000',
              'No — `TestClient` invokes your FastAPI app directly in memory',
              'Only on Linux',
              'Yes, for POST requests only',
            ],
            correctIndex: 1,
            explanation: '`TestClient` runs the full routing/validation/middleware stack in-process, making tests super fast.',
          },
          {
            id: 'test-2-q2',
            question: 'Which test case confirms a protected endpoint rejects anonymous users?',
            options: [
              'Sending a request with no `Authorization` header and asserting `status_code == 401`',
              'Checking `README.md` mentions auth',
              'Sending an admin token and asserting `200`',
              'Checking `/docs` loads',
            ],
            correctIndex: 0,
            explanation: 'Testing unauthenticated (`401`) and unauthorized (`403`) cases catches accidental security gaps.',
          },
          {
            id: 'test-2-q3',
            question: 'In `TestClient`, what does `resp.json()` return?',
            options: [
              'A raw JSON string',
              'The parsed Python dict/list from the response body',
              'The HTTP headers only',
              'A SQLAlchemy model',
            ],
            correctIndex: 1,
            explanation: '`resp.json()` parses the JSON body straight into Python objects for easy `assert` checks.',
          },
        ],
      },
      {
        id: 'test-db-dependency-overrides',
        title: 'Test databases & dependency overrides',
        readTimeMinutes: 3,
        summary:
          'Tests must **never** touch your real dev or production database. Use `app.dependency_overrides[get_db]` to redirect every route to an isolated test DB cleanly.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            filename: 'tests/conftest.py',
            code: `import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.deps import get_db
from app.database import Base

TEST_DB_URL = "sqlite:///./test.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(bind=engine)

@pytest.fixture()
def client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Always clear overrides after the test',
            text: 'Calling `app.dependency_overrides.clear()` in teardown prevents test setup from leaking into other test files.',
          },
        ],
        takeaways: [
          'Put shared fixtures (`client`, `db_session`, `auth_headers`) inside `tests/conftest.py`.',
          'Use `app.dependency_overrides[get_db]` to swap in a clean isolated database per test.',
          'When possible in CI, run tests against real PostgreSQL to catch dialect differences from SQLite.',
        ],
        mcqs: [
          {
            id: 'test-3-q1',
            question: 'What does `app.dependency_overrides[get_db] = override_get_db` accomplish in tests?',
            options: [
              'Deletes the production database',
              'Tells FastAPI to inject `override_get_db` everywhere routes declare `Depends(get_db)`',
              'Disables all route validation',
              'Bypasses pytest fixtures',
            ],
            correctIndex: 1,
            explanation: 'Dependency overrides let you swap DB sessions, auth users, or external API clients cleanly without editing app code.',
          },
          {
            id: 'test-3-q2',
            question: 'Why call `app.dependency_overrides.clear()` after yielding the test client?',
            options: [
              'To commit test rows to production',
              'So overrides from one test do not accidentally leak into unrelated tests',
              'To free up disk space',
              'Pytest refuses to run otherwise',
            ],
            correctIndex: 1,
            explanation: 'Keeping tests isolated means test order never changes pass/fail results.',
          },
          {
            id: 'test-3-q3',
            question: 'Where does `pytest` automatically discover shared fixtures used across multiple test files?',
            options: ['tests/conftest.py', 'app/main.py', 'README.md', '.env.test'],
            correctIndex: 0,
            explanation: '`conftest.py` is pytest’s special convention for shared fixtures — no manual import needed.',
          },
        ],
      },
    ],
  },
  {
    id: 'deployment',
    stageId: 'production',
    number: 13,
    title: 'Deployment',
    shortDescription: 'Hosting on Render/Railway with managed Postgres, production server, logs, CORS & Git redeploys.',
    lessons: [
      {
        id: 'hosting-render-railway-postgres',
        title: 'Hosting (Render / Railway) & managed PostgreSQL',
        readTimeMinutes: 2,
        summary:
          'Platforms like Render and Railway pull your GitHub repo, install `requirements.txt`, attach a managed PostgreSQL database, and give you HTTPS on a public URL.',
        blocks: [
          { type: 'heading', text: 'Deployment checklist' },
          {
            type: 'bullets',
            items: [
              'Provision a **managed PostgreSQL** database on the platform (automatic backups, internal networking, zero server maintenance).',
              'Copy its connection string into your web service’s **`DATABASE_URL`** environment variable.',
              'Set **`SECRET_KEY`** and any other secrets in the dashboard — never commit them.',
              'Run `alembic upgrade head` before (or as part of) starting the server so tables exist.',
              'Keep a lightweight **`GET /health`** endpoint for platform health checks.',
            ],
          },
        ],
        takeaways: [
          'Managed PostgreSQL beats running a database file on a disposable container disk (ephemeral filesystems reset on redeploy!).',
          'Never store SQLite `.db` files in cloud containers expecting data to survive restarts.',
        ],
        mcqs: [
          {
            id: 'dep-1-q1',
            question: 'Why should you avoid storing a production SQLite `.db` file on a standard Render/Railway web container?',
            options: [
              'SQLite does not run on Linux',
              'Container filesystems are ephemeral — data gets wiped on redeploys or restarts',
              'GitHub deletes `.db` files nightly',
              'FastAPI blocks SQLite in production',
            ],
            correctIndex: 1,
            explanation: 'Use a persistent managed PostgreSQL database so user data survives every redeploy.',
          },
          {
            id: 'dep-1-q2',
            question: 'What is the purpose of a `GET /health` endpoint in production?',
            options: [
              'To list all user emails',
              'To let the hosting platform quickly verify your app is alive and ready for traffic',
              'To run Alembic downgrades',
              'To serve static images',
            ],
            correctIndex: 1,
            explanation: 'Cloud hosts ping `/health` to decide whether a new deploy succeeded before routing users to it.',
          },
          {
            id: 'dep-1-q3',
            question: 'Before handling real requests on a brand-new hosted PostgreSQL database, what command ensures your schema tables exist?',
            options: ['pip freeze', 'alembic upgrade head', 'pytest --cov', 'git init'],
            correctIndex: 1,
            explanation: '`alembic upgrade head` creates and updates all tables cleanly to match your code.',
          },
        ],
      },
      {
        id: 'prod-server-logs-cors',
        title: 'Production server, logs & CORS',
        readTimeMinutes: 3,
        summary:
          'Running in production differs from `localhost`: bind to `0.0.0.0:$PORT`, skip `--reload`, log structured info without secrets, and lock down CORS to your real frontend origin.',
        blocks: [
          { type: 'heading', text: 'Production start command' },
          {
            type: 'code',
            language: 'bash',
            code: `# NO --reload! Bind to 0.0.0.0 and the platform-injected $PORT
uvicorn app.main:app --host 0.0.0.0 --port $PORT`,
          },
          { type: 'heading', text: 'Configuring CORS safely' },
          {
            type: 'code',
            language: 'python',
            code: `from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-frontend.com"],  # exact origins, NOT "*" with credentials!
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Structured logs > print()',
            text: 'Use Python’s `logging` module (stdout) so Render/Railway captures timestamps and levels (`INFO`, `WARNING`, `ERROR`). Never log passwords, JWTs, or full `DATABASE_URL` strings!',
          },
        ],
        takeaways: [
          'Never run `--reload` in production — bind `--host 0.0.0.0 --port $PORT`.',
          'CORS is enforced by **browsers** to control which frontend origins can read your API responses.',
          'Never combine `allow_origins=["*"]` with `allow_credentials=True`.',
        ],
        mcqs: [
          {
            id: 'dep-2-q1',
            question: 'Why must a cloud production start command bind to `--host 0.0.0.0` instead of `127.0.0.1`?',
            options: [
              '127.0.0.1 enables `--reload` automatically',
              '127.0.0.1 accepts only connections inside the same container, blocking external traffic from the platform router',
              '0.0.0.0 encrypts HTTPS automatically',
              'PostgreSQL requires 0.0.0.0',
            ],
            correctIndex: 1,
            explanation: '`0.0.0.0` listens on all network interfaces so the cloud load balancer can reach your app.',
          },
          {
            id: 'dep-2-q2',
            question: 'Which CORS configuration mistake exposes credentialed APIs or gets rejected by browsers?',
            options: [
              'Listing `https://myapp.com` explicitly',
              'Combining `allow_origins=["*"]` with `allow_credentials=True`',
              'Allowing `GET` and `POST`',
              'Including `Content-Type` header',
            ],
            correctIndex: 1,
            explanation: 'Always list explicit trusted frontend origins in production — load them from an env var!',
          },
          {
            id: 'dep-2-q3',
            question: 'Which of these should you NEVER write to production server logs?',
            options: [
              'HTTP method and status code',
              'Request duration in ms',
              'Plaintext passwords, JWT tokens, or DB credentials',
              'Startup version number',
            ],
            correctIndex: 2,
            explanation: 'Logs are often shared with teammates or external tools — treat them as sensitive, never secret storage.',
          },
        ],
      },
      {
        id: 'redeploying-from-git',
        title: 'Redeploying safely from Git',
        readTimeMinutes: 2,
        summary:
          'Modern PaaS hosts watch your `main` branch and redeploy on every push. A short pre-push checklist keeps broken code and missing migrations off production.',
        blocks: [
          { type: 'heading', text: 'Safe deploy cycle' },
          {
            type: 'bullets',
            items: [
              '1. Run `ruff check .` and `pytest` locally (or in GitHub Actions CI) first.',
              '2. If dependencies changed, update `requirements.txt`.',
              '3. If models changed, include and review the new Alembic migration.',
              '4. Commit and `git push origin main` — the platform builds, runs migrations, and swaps traffic cleanly.',
              '5. Smoke-test `/health` and inspect the deploy logs right after it turns green.',
            ],
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Zero-downtime mindset for migrations',
            text: 'Prefer **additive** schema changes (add a nullable column first, deploy code, backfill, tighten constraint later) so the old version running during deploy never crashes.',
          },
        ],
        takeaways: [
          'Always verify tests pass and `requirements.txt` + migrations are committed before pushing to `main`.',
          'Check live logs and hit `/health` after every redeploy.',
        ],
        mcqs: [
          {
            id: 'dep-3-q1',
            question: 'Your app works locally after installing `bcrypt`, but crashes on Render after pushing with `ModuleNotFoundError: No module named \'bcrypt\'`. Most likely cause?',
            options: [
              'Render does not support Python',
              'You forgot to update `requirements.txt` before committing and pushing',
              'Missing `.env` file locally',
              'Incorrect CORS origin',
            ],
            correctIndex: 1,
            explanation: 'Cloud hosts only install what is declared in `requirements.txt` (or `pyproject.toml`).',
          },
          {
            id: 'dep-3-q2',
            question: 'Right after a push triggers an auto-deploy and turns green, what is the smartest final check?',
            options: [
              'Delete the GitHub repo',
              'Check deploy logs and hit `/health` (plus one key endpoint) on the live URL',
              'Drop the production database',
              'Disable HTTPS',
            ],
            correctIndex: 1,
            explanation: 'A quick smoke test confirms env vars, DB connectivity, and migrations all succeeded in the real environment.',
          },
          {
            id: 'dep-3-q3',
            question: 'Why are **additive** migrations (adding a new optional column) safer during redeploys than immediately dropping/renaming a column?',
            options: [
              'The previous app version still serving traffic during rollout won’t crash looking for the old column',
              'PostgreSQL forbids dropping columns',
              'They bypass Alembic entirely',
              'They shrink the Docker image',
            ],
            correctIndex: 0,
            explanation: 'During rolling deploys, old and new versions briefly overlap against the same database.',
          },
        ],
      },
    ],
  },
  {
    id: 'presenting-your-work',
    stageId: 'production',
    number: 14,
    title: 'Presenting your work',
    shortDescription: 'Technical writing, standout README structure, clean commit history & GitHub profile.',
    lessons: [
      {
        id: 'technical-writing-readme-structure',
        title: 'Technical writing & README structure',
        readTimeMinutes: 2,
        summary:
          'Great backend engineers write clearly so reviewers, recruiters, and teammates immediately grasp their design decisions — not just their code.',
        blocks: [
          { type: 'heading', text: 'What makes a backend portfolio README stand out' },
          {
            type: 'bullets',
            items: [
              '**Live URL + `/docs` link** right at the top (so anyone can try your API immediately).',
              '**Problem & Architecture**: 3–4 lines + a simple diagram or endpoint table explaining *why* you chose Postgres, JWT, etc.',
              '**Trade-offs & Decisions**: e.g., *"Used short-lived JWTs + ownership checks; kept email verification out of v1 scope."* Shows senior thinking!',
              '**Setup, `.env.example`, and Tests**: copy-pasteable commands that actually work.',
              '**Screenshot or curl example**: show a real request and JSON response.',
            ],
          },
        ],
        takeaways: [
          'Lead with value: what it does, live `/docs` link, and tech stack.',
          'Briefly explain **why** you made key design choices — hiring managers love trade-off clarity.',
          'Short paragraphs, scannable headings, and real `curl` examples beat walls of text.',
        ],
        mcqs: [
          {
            id: 'pw-1-q1',
            question: 'What distinguishes a standout backend portfolio README from a generic one?',
            options: [
              'Pasting 500 lines of Python inside the README',
              'Live `/docs` link, clear architecture/endpoints summary, key design trade-offs, and verified setup steps',
              'Using 12 blinking GIFs',
              'Hiding how to run tests',
            ],
            correctIndex: 1,
            explanation: 'Reviewers spend ~60 seconds scanning a repo — make the live API, architecture, and reasoning effortless to grasp.',
          },
          {
            id: 'pw-1-q2',
            question: 'Why mention "what I deliberately left out of v1" or key trade-offs in a README?',
            options: [
              'It makes the project look broken',
              'It demonstrates deliberate engineering judgment and realistic scoping',
              'GitHub requires it for public repos',
              'To replace code comments',
            ],
            correctIndex: 1,
            explanation: 'Real engineering is about trade-offs; documenting them clearly signals maturity.',
          },
          {
            id: 'pw-1-q3',
            question: 'Which link is especially helpful to put near the top of a deployed FastAPI repo README?',
            options: [
              'A link to your local `127.0.0.1:8000`',
              'The live deployed `/docs` (Swagger UI) URL',
              'Your database password link',
              'A link to `node_modules/`',
            ],
            correctIndex: 1,
            explanation: 'Anyone reviewing your repo can test your endpoints directly in Swagger UI without cloning anything.',
          },
        ],
      },
      {
        id: 'commit-history-github-profile',
        title: 'Commit history & GitHub profile',
        readTimeMinutes: 2,
        summary:
          'Your commit log tells the story of how you build software. Small focused commits and a tidy GitHub profile make your best backend projects easy to discover.',
        blocks: [
          { type: 'heading', text: 'Weak vs strong commit messages' },
          {
            type: 'table',
            headers: ['Weak', 'Strong (imperative, specific)'],
            rows: [
              ['`update`', '`Add pagination bounds to GET /tasks`'],
              ['`fix bug`', '`Check task ownership before DELETE /tasks/{id}`'],
              ['`final final v2`', '`Add Alembic migration for tasks.due_date`'],
              ['`wip`', '`Hash passwords with bcrypt on registration`'],
            ],
          },
          { type: 'heading', text: 'Quick GitHub profile polish' },
          {
            type: 'bullets',
            items: [
              '**Pin your 3–4 best repos** (deployed, tested, clean READMEs) — hide or archive tutorial clones.',
              '**One-line repo descriptions + topics** (`python`, `fastapi`, `postgresql`, `sqlalchemy`, `pytest`).',
              '**Clean repo hygiene**: no leftover `.env`, `*.db`, `__pycache__`, or dead commented-out code.',
            ],
          },
        ],
        takeaways: [
          'Keep commits small and focused on one logical change with imperative messages.',
          'Pin 3–4 polished, deployed backend projects with clear descriptions and topics.',
          'Every push tells a story — show consistent, thoughtful progress instead of one giant `"initial commit"`.',
        ],
        mcqs: [
          {
            id: 'pw-2-q1',
            question: 'Which commit message best follows clear engineering conventions?',
            options: [
              '"stuff"',
              '"fixed it"',
              '"Return 403 when non-owner tries to delete a task"',
              '"final_commit_really_done"',
            ],
            correctIndex: 2,
            explanation: 'Imperative, specific messages let future teammates (and recruiters) scan *why* and *what* changed instantly.',
          },
          {
            id: 'pw-2-q2',
            question: 'Why is a sequence of small focused commits better than a single giant `"upload project"` commit?',
            options: [
              'GitHub only accepts 5 files per commit',
              'Small commits show your engineering workflow, are easy to review, and are safe to revert if something breaks',
              'Large commits run slower on Uvicorn',
              'Small commits disable `.gitignore`',
            ],
            correctIndex: 1,
            explanation: 'Incremental commits make debugging (`git bisect`), code review, and rollbacks effortless.',
          },
          {
            id: 'pw-2-q3',
            question: 'Which practice makes your GitHub profile immediately stronger to hiring managers?',
            options: [
              'Pinning 3–4 clean, tested, documented backend projects with one-line descriptions and topic tags',
              'Pinning 6 unfinished tutorial forks',
              'Removing all README files',
              'Committing `.venv/` to prove you used Python',
            ],
            correctIndex: 0,
            explanation: 'Curation beats volume — a handful of finished, deployed APIs leaves a lasting impression.',
          },
        ],
      },
    ],
  },
];
