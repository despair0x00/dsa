import type { Module } from '../types';

export const STAGE_2_MODULES: Module[] = [
  {
    id: 'oop-and-project-structure',
    stageId: 'building-blocks',
    number: 4,
    title: 'OOP and project structure',
    shortDescription: 'Classes, dunder methods, inheritance, composition, venv, modules, argparse, and README.',
    lessons: [
      {
        id: 'classes-init-str-repr',
        title: 'Classes, __init__, __str__ & __repr__',
        readTimeMinutes: 3,
        summary:
          'Classes bundle data (attributes) and behavior (methods) into clean blueprints. Every SQLAlchemy model and Pydantic schema you write later is a Python class.',
        blocks: [
          { type: 'heading', text: 'Blueprint vs instance' },
          {
            type: 'code',
            language: 'python',
            code: `class User:
    def __init__(self, username: str, role: str = "member") -> None:
        self.username = username
        self.role = role

    def __str__(self) -> str:
        # Friendly text for end users (print(u))
        return f"{self.username} ({self.role})"

    def __repr__(self) -> str:
        # Unambiguous text for developers & logs
        return f"User(username={self.username!r}, role={self.role!r})"

    def is_admin(self) -> bool:
        return self.role == "admin"

u = User("ada", "admin")
print(u)        # ada (admin)
print(repr(u))  # User(username='ada', role='admin')`,
          },
          {
            type: 'bullets',
            items: [
              '**`self`** refers to the specific object instance being created or called.',
              '**`__init__`** initializes attributes right after the object is constructed.',
              '**`__str__`** is for readable display; **`__repr__`** is for debugging, tracebacks, and REPL inspection.',
            ],
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Fallback rule',
            text: 'If you define only one of the two, define **`__repr__`**. Python falls back to `__repr__` when `__str__` is missing, so both logs and `print()` stay readable.',
          },
        ],
        takeaways: [
          '`__init__` sets up per-instance state on `self`.',
          '`__repr__` targets developers (debugging/logs); `__str__` targets end users.',
          'Always define `__repr__` on data models so logs never print `<User object at 0x...>`.',
        ],
        mcqs: [
          {
            id: 'oop-1-q1',
            question: 'What is the main purpose of `__repr__` compared to `__str__`?',
            options: [
              'To delete unused object attributes',
              'To provide an unambiguous developer-friendly representation for debugging and logs',
              'To convert the object into JSON automatically',
              'To encrypt password attributes before printing',
            ],
            correctIndex: 1,
            explanation: '`__repr__` is meant for developers (tracebacks, lists, REPL); `__str__` is meant for friendly user output.',
          },
          {
            id: 'oop-1-q2',
            question: 'Inside a class method, what does `self` refer to?',
            options: [
              'The parent module file',
              'The current instance of the class',
              'The global dictionary of variables',
              'A built-in Python keyword for private fields',
            ],
            correctIndex: 1,
            explanation: 'Python automatically passes the object instance as the first argument (`self`) when you call `obj.method()`.',
          },
          {
            id: 'oop-1-q3',
            question: 'If a class defines `__repr__` but NOT `__str__`, what happens when you call `print(obj)`?',
            options: [
              'Python raises AttributeError',
              'Python prints the memory address only',
              'Python falls back to calling `__repr__`',
              'Python prints `None`',
            ],
            correctIndex: 2,
            explanation: 'When `__str__` is absent, Python uses `__repr__` automatically — making `__repr__` the higher-leverage method to write.',
          },
        ],
      },
      {
        id: 'inheritance-and-composition',
        title: 'Basic inheritance & composition',
        readTimeMinutes: 3,
        summary:
          'Inheritance models an **"is-a"** relationship; composition models a **"has-a"** relationship. In real backends, favoring composition keeps code flexible and easier to test.',
        blocks: [
          { type: 'heading', text: 'Inheritance ("is-a")' },
          {
            type: 'code',
            language: 'python',
            code: `class BaseEntity:
    def __init__(self, id: int) -> None:
        self.id = id

class AdminUser(BaseEntity):
    def __init__(self, id: int, email: str) -> None:
        super().__init__(id)   # reuse parent initializer
        self.email = email`,
            caption: '`super()` calls the parent class method cleanly without hardcoding the parent class name.',
          },
          { type: 'heading', text: 'Composition ("has-a")' },
          {
            type: 'code',
            language: 'python',
            code: `class EmailSender:
    def send(self, to: str, msg: str) -> None:
        print(f"Sending to {to}: {msg}")

class AuthService:
    def __init__(self, mailer: EmailSender) -> None:
        self.mailer = mailer   # injected dependency!

    def welcome(self, email: str) -> None:
        self.mailer.send(email, "Welcome aboard!")`,
            caption: 'Because `mailer` is passed in, tests can swap in a fake mailer without sending real emails.',
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Why backend devs prefer composition',
            text: 'Deep inheritance trees get brittle fast. Composing small focused classes (services, repositories, mailers) makes FastAPI dependency injection and `pytest` mocking effortless.',
          },
        ],
        takeaways: [
          'Use inheritance for clear "is-a" hierarchies (like custom exception subclasses or ORM base classes).',
          'Use composition ("has-a") to wire collaborators like DB sessions, caches, or email clients.',
          'Call `super().__init__(...)` when overriding `__init__` in a subclass.',
        ],
        mcqs: [
          {
            id: 'oop-2-q1',
            question: 'An `OrderService` holds a `PaymentGateway` attribute to charge cards. Which design relationship is this?',
            options: ['Multiple inheritance', 'Composition ("has-a")', 'Recursion', 'Monkey patching'],
            correctIndex: 1,
            explanation: 'An order service is NOT a payment gateway — it *uses/has* one. That is composition.',
          },
          {
            id: 'oop-2-q2',
            question: 'What does `super().__init__(id)` do inside a subclass’s `__init__` method?',
            options: [
              'Creates a brand new subclass copy',
              'Calls the parent class’s `__init__` method to reuse its setup logic',
              'Makes `id` a global variable',
              'Deletes the parent class from memory',
            ],
            correctIndex: 1,
            explanation: '`super()` delegates initialization to the parent class in the method resolution order.',
          },
          {
            id: 'oop-2-q3',
            question: 'Why does passing dependencies into `__init__` (composition + injection) help with testing?',
            options: [
              'It removes the need for `pytest`',
              'Tests can pass a fake/mock object instead of calling real emails or payment APIs',
              'It compiles Python to C',
              'It hides tracebacks automatically',
            ],
            correctIndex: 1,
            explanation: 'Swapping in a fake collaborator isolates unit tests so they stay fast, reliable, and free of side effects.',
          },
        ],
      },
      {
        id: 'venv-pip-requirements',
        title: 'Virtual environments, pip & requirements.txt',
        readTimeMinutes: 2,
        summary:
          'A virtual environment isolates each project’s Python packages so Project A’s FastAPI version never breaks Project B. `requirements.txt` makes installs reproducible anywhere.',
        blocks: [
          { type: 'heading', text: 'Create and activate a venv' },
          {
            type: 'code',
            language: 'bash',
            code: `# Create isolated environment in .venv/
python -m venv .venv

# Activate (macOS / Linux)
source .venv/bin/activate

# Activate (Windows PowerShell)
.venv\\Scripts\\Activate.ps1

# Install packages inside the active venv
pip install fastapi uvicorn requests`,
          },
          { type: 'heading', text: 'Pin and reproduce dependencies' },
          {
            type: 'code',
            language: 'bash',
            code: `# Save exact installed versions
pip freeze > requirements.txt

# Recreate the exact same environment on another machine / server
pip install -r requirements.txt`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Never commit `.venv/` to Git',
            text: 'Virtual environments contain thousands of OS-specific binaries and are huge. Commit **`requirements.txt`** instead, and let every developer or cloud host run `pip install -r requirements.txt`.',
          },
        ],
        takeaways: [
          'Always create and activate a `.venv` before running `pip install`.',
          'Use `pip freeze > requirements.txt` to lock exact package versions.',
          'Commit `requirements.txt` — ignore `.venv/` in `.gitignore`.',
        ],
        mcqs: [
          {
            id: 'oop-3-q1',
            question: 'What problem does a Python virtual environment (`.venv`) solve?',
            options: [
              'It speeds up SQL queries',
              'It isolates dependencies per project so package versions do not conflict globally',
              'It replaces GitHub for version control',
              'It encrypts `.env` files automatically',
            ],
            correctIndex: 1,
            explanation: 'Each project gets its own `site-packages` folder inside `.venv`, preventing global version clashes.',
          },
          {
            id: 'oop-3-q2',
            question: 'Which command installs every package listed in `requirements.txt`?',
            options: [
              'pip freeze requirements.txt',
              'pip install -r requirements.txt',
              'python -m venv requirements.txt',
              'pip add requirements.txt',
            ],
            correctIndex: 1,
            explanation: '`-r` stands for "requirement file" — it installs all pinned dependencies in one step.',
          },
          {
            id: 'oop-3-q3',
            question: 'What should be committed to Git?',
            options: [
              'Only `.venv/`',
              'Both `.venv/` and `requirements.txt`',
              'Only `requirements.txt` (and add `.venv/` to `.gitignore`)',
              'Neither — users should guess package versions',
            ],
            correctIndex: 2,
            explanation: '`requirements.txt` is tiny, portable, and lets any OS or deployment host rebuild the environment.',
          },
        ],
      },
      {
        id: 'modules-imports-main-guard',
        title: 'Modules, imports & the main guard',
        readTimeMinutes: 2,
        summary:
          'Split growing code into focused modules and packages so it stays maintainable. The `if __name__ == "__main__":` guard keeps script logic from running unexpectedly on import.',
        blocks: [
          { type: 'heading', text: 'Modules & packages' },
          {
            type: 'bullets',
            items: [
              'Any `.py` file is a **module** (e.g., `pricing.py`).',
              'A folder of modules (traditionally with `__init__.py`) is a **package** (e.g., `app/services/auth.py`).',
              'Prefer explicit imports: `from app.services.auth import hash_password` over `from module import *`.',
            ],
          },
          { type: 'heading', text: 'Why `if __name__ == "__main__":` matters' },
          {
            type: 'code',
            language: 'python',
            filename: 'utils.py',
            code: `def slugify(title: str) -> str:
    return title.strip().lower().replace(" ", "-")

def main() -> None:
    print(slugify("Hello Backend World"))

# Runs when executed directly (python utils.py),
# NOT when imported (from utils import slugify)!
if __name__ == "__main__":
    main()`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Watch out for circular imports',
            text: 'If `users.py` imports `orders.py` and `orders.py` imports `users.py` at top level, Python raises `ImportError`. Fix it by keeping dependency flow one-directional or extracting shared types into a third module.',
          },
        ],
        takeaways: [
          'When run directly, `__name__` is `"__main__"`; when imported, `__name__` is the module name.',
          'Avoid `from x import *` — it pollutes the namespace and hides where names come from.',
          'Organize backend apps into packages (`routes/`, `models/`, `schemas/`, `services/`).',
        ],
        mcqs: [
          {
            id: 'oop-4-q1',
            question: 'When `helpers.py` is imported via `import helpers`, what is `__name__` inside `helpers.py`?',
            options: ['"__main__"', '"helpers"', '"__init__"', 'None'],
            correctIndex: 1,
            explanation: '`__name__` is `"__main__"` only for the entry script executed directly; imported modules get their module name.',
          },
          {
            id: 'oop-4-q2',
            question: 'Why should you avoid `from module import *`?',
            options: [
              'It fails in virtual environments',
              'It makes it unclear where functions come from and can silently overwrite existing names',
              'It disables type hints permanently',
              'It runs the module twice',
            ],
            correctIndex: 1,
            explanation: 'Explicit imports keep code readable, searchable, and safe from name collisions.',
          },
          {
            id: 'oop-4-q3',
            question: 'What happens if you put script-starting code (like seeding a DB) at top level WITHOUT `if __name__ == "__main__":`?',
            options: [
              'Nothing — Python ignores top-level calls on import',
              'It executes immediately every time another file or test imports that module',
              'It raises SyntaxError',
              'It runs only on Linux',
            ],
            correctIndex: 1,
            explanation: 'Importing a module executes all its top-level statements — which is why guarding entrypoints is essential.',
          },
        ],
      },
      {
        id: 'cli-argparse',
        title: 'CLI tools with argparse',
        readTimeMinutes: 2,
        summary:
          'Backend engineers build small helper scripts (seed data, export reports, run jobs). Python’s built-in `argparse` turns a script into a clean CLI with `--help` for free.',
        blocks: [
          { type: 'heading', text: 'Positional & optional arguments' },
          {
            type: 'code',
            language: 'python',
            filename: 'seed.py',
            code: `import argparse

parser = argparse.ArgumentParser(description="Seed sample users.")
parser.add_argument("env", choices=["dev", "staging"], help="Target environment")
parser.add_argument("--count", type=int, default=10, help="Number of users")
parser.add_argument("--dry-run", action="store_true", help="Preview without writing")

args = parser.parse_args()
print(f"env={args.env}, count={args.count}, dry_run={args.dry_run}")`,
          },
          {
            type: 'code',
            language: 'bash',
            code: `python seed.py dev --count 50 --dry-run
python seed.py --help   # auto-generated help message!`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: 'Type conversion & validation included',
            text: 'Passing `type=int` and `choices=[...]` makes `argparse` reject bad inputs immediately with a helpful message before your script touches the database.',
          },
        ],
        takeaways: [
          'Use `action="store_true"` for boolean flags like `--dry-run` or `--verbose`.',
          'Use `type=int` and `choices=[...]` so invalid CLI values fail fast.',
          'Run with `--help` to verify usage docs are clear for teammates.',
        ],
        mcqs: [
          {
            id: 'oop-5-q1',
            question: 'What does `action="store_true"` do on an `argparse` option like `--dry-run`?',
            options: [
              'Requires the user to pass `--dry-run true`',
              'Sets `args.dry_run` to `True` when the flag is present, and `False` when omitted',
              'Runs the script twice',
              'Saves the flag to a `.env` file',
            ],
            correctIndex: 1,
            explanation: 'Boolean flags take no value: omitting it gives `False`, passing `--dry-run` gives `True`.',
          },
          {
            id: 'oop-5-q2',
            question: 'What happens if a user passes `--count abc` when `--count` has `type=int`?',
            options: [
              '`args.count` becomes `"abc"`',
              '`argparse` exits with a clear usage error before your script logic runs',
              '`args.count` defaults to `0`',
              'Python converts `"abc"` to `None`',
            ],
            correctIndex: 1,
            explanation: '`argparse` validates and casts CLI values up front, preventing bad data from propagating.',
          },
          {
            id: 'oop-5-q3',
            question: 'Which command displays the auto-generated documentation for `seed.py`?',
            options: ['python seed.py --docs', 'python seed.py --help', 'python seed.py info', 'help seed.py'],
            correctIndex: 1,
            explanation: '`argparse` automatically wires up `-h` and `--help`.',
          },
        ],
      },
      {
        id: 'readme-writing-basics',
        title: 'README writing basics',
        readTimeMinutes: 2,
        summary:
          'A clean `README.md` is the front door of every repo. Someone cloning your project should be able to understand what it does and run it locally in under 2 minutes.',
        blocks: [
          { type: 'heading', text: 'The 5 must-have sections' },
          {
            type: 'bullets',
            items: [
              '**Title & 1-sentence summary**: what problem the project solves.',
              '**Features / Tech Stack**: short bullet list (FastAPI, PostgreSQL, pytest).',
              '**Local Setup**: exact copy-pasteable commands (venv, `pip install`, `.env`, run server).',
              '**Example Usage**: a sample request/response or CLI command.',
              '**Running Tests**: how to verify everything works (`pytest`).',
            ],
          },
          {
            type: 'code',
            language: 'markdown',
            filename: 'README.md',
            code: `# TaskFlow API

REST API for managing team tasks with JWT auth and PostgreSQL.

## Quick Start
\`\`\`bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
\`\`\`

## Tests
\`\`\`bash
pytest
\`\`\``,
          },
        ],
        takeaways: [
          'Lead with what the project does in one crisp sentence.',
          'Include exact setup commands from clone to running server.',
          'Keep it accurate — stale instructions lose trust faster than missing ones.',
        ],
        mcqs: [
          {
            id: 'oop-6-q1',
            question: 'What is the most important goal of a project’s Quick Start section in `README.md`?',
            options: [
              'List every Python keyword used in the repo',
              'Let a new reader install and run the project locally with exact copy-pasteable steps',
              'Explain how computers work from transistors up',
              'Paste all database secrets for convenience',
            ],
            correctIndex: 1,
            explanation: 'Fast time-to-first-run is the #1 sign of great documentation.',
          },
          {
            id: 'oop-6-q2',
            question: 'Which command line belongs in a Python backend README instead of hardcoding secrets?',
            options: [
              'echo "DB_PASS=realpass" > .env',
              'cp .env.example .env',
              'git add .env',
              'rm requirements.txt',
            ],
            correctIndex: 1,
            explanation: 'Users copy the safe template `.env.example` and fill in their own local values.',
          },
          {
            id: 'oop-6-q3',
            question: 'Which file name does GitHub render automatically on a repository’s home page?',
            options: ['INFO.txt', 'SETUP.py', 'README.md', 'INDEX.json'],
            correctIndex: 2,
            explanation: 'GitHub automatically renders `README.md` at the root of the repository.',
          },
        ],
      },
    ],
  },
  {
    id: 'http-and-rest',
    stageId: 'building-blocks',
    number: 5,
    title: 'HTTP and REST',
    shortDescription: 'Client/server basics, URLs, DNS, ports, HTTP methods, status codes, REST, requests & curl.',
    lessons: [
      {
        id: 'client-server-urls-dns-ports',
        title: 'Client/server, URLs, DNS & ports',
        readTimeMinutes: 3,
        summary:
          'Every API call is a client sending a request across the internet to a server listening on an IP address and port. Understanding this chain makes networking errors easy to diagnose.',
        blocks: [
          { type: 'heading', text: 'Journey of a request' },
          {
            type: 'bullets',
            items: [
              '**Client** (browser, mobile app, `curl`, `requests`) initiates the request.',
              '**DNS** translates a human domain (`api.example.com`) into a server IP address (`93.184.216.34`).',
              '**Port** routes traffic to the right program on that machine (`80` HTTP, `443` HTTPS, `5432` PostgreSQL, `8000` FastAPI dev).',
              '**Server** processes the request and sends back an HTTP response.',
            ],
          },
          { type: 'heading', text: 'Anatomy of a URL' },
          {
            type: 'code',
            language: 'text',
            code: `https://api.shop.com:443/v1/products/42?include=reviews
  │          │        │       │              │
scheme      host     port    path       query string`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: '`localhost` / `127.0.0.1` vs `0.0.0.0`',
            text: 'Binding to `127.0.0.1` accepts connections only from your own computer. Binding to `0.0.0.0` inside Docker or cloud hosts listens on all network interfaces so external traffic can reach your API.',
          },
        ],
        takeaways: [
          'DNS maps domain names to IP addresses; ports select the specific process on that machine.',
          'Default ports: HTTP `80`, HTTPS `443`, PostgreSQL `5432`.',
          'Path identifies the resource (`/products/42`); query string adds options (`?sort=price`).',
        ],
        mcqs: [
          {
            id: 'http-1-q1',
            question: 'What is DNS’s job when your Python code requests `https://api.github.com/users`?',
            options: [
              'Encrypting the JSON body',
              'Translating `api.github.com` into its IP address',
              'Creating a database session',
              'Compressing response headers',
            ],
            correctIndex: 1,
            explanation: 'DNS (Domain Name System) is the internet’s phonebook, mapping hostnames to IP addresses.',
          },
          {
            id: 'http-1-q2',
            question: 'In `https://api.example.com/v1/orders?status=paid&limit=10`, what is `status=paid&limit=10`?',
            options: ['The scheme', 'The path parameter', 'The query string', 'The port'],
            correctIndex: 2,
            explanation: 'Everything after `?` is the query string, made of `key=value` pairs separated by `&`.',
          },
          {
            id: 'http-1-q3',
            question: 'Which default port does HTTPS use?',
            options: ['80', '443', '5432', '8000'],
            correctIndex: 1,
            explanation: 'HTTP uses port `80`, HTTPS uses port `443`, PostgreSQL defaults to `5432`.',
          },
        ],
      },
      {
        id: 'methods-status-headers-json',
        title: 'Methods, status codes, headers & JSON bodies',
        readTimeMinutes: 3,
        summary:
          'HTTP messages carry a method + path, metadata headers, and an optional JSON body. Returning accurate status codes tells clients immediately what happened.',
        blocks: [
          { type: 'heading', text: 'Common HTTP methods' },
          {
            type: 'table',
            headers: ['Method', 'Purpose', 'Safe / Idempotent?'],
            rows: [
              ['`GET`', 'Read resource(s)', 'Safe & Idempotent'],
              ['`POST`', 'Create a new resource / trigger action', 'Neither (retrying may create duplicates)'],
              ['`PUT`', 'Replace an entire resource', 'Idempotent'],
              ['`PATCH`', 'Partially update a resource', 'Usually idempotent'],
              ['`DELETE`', 'Delete a resource', 'Idempotent'],
            ],
          },
          { type: 'heading', text: 'Status code families you must know' },
          {
            type: 'bullets',
            items: [
              '**2xx Success**: `200 OK`, `201 Created`, `204 No Content` (great for `DELETE`).',
              '**4xx Client Error**: `400 Bad Request`, `401 Unauthorized` (not logged in), `403 Forbidden` (logged in, no permission), `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity` (validation failed).',
              '**5xx Server Error**: `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`.',
            ],
          },
          {
            type: 'code',
            language: 'http',
            code: `POST /v1/users HTTP/1.1
Host: api.example.com
Content-Type: application/json
Authorization: Bearer eyJhbGci...

{
  "email": "ada@example.com",
  "name": "Ada"
}`,
          },
        ],
        takeaways: [
          '`401` means "who are you?" (unauthenticated); `403` means "you can’t do this" (unauthorized/forbidden).',
          'Send `Content-Type: application/json` whenever sending a JSON body.',
          'Return `201 Created` after `POST` creation and `204 No Content` after `DELETE`.',
        ],
        mcqs: [
          {
            id: 'http-2-q1',
            question: 'A logged-in regular user tries to delete an admin-only resource. Which status code fits best?',
            options: ['200 OK', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
            correctIndex: 2,
            explanation: 'The server knows *who* the user is (authenticated), so `403 Forbidden` signals they lack permission.',
          },
          {
            id: 'http-2-q2',
            question: 'Which status code is most appropriate right after a `POST /tasks` endpoint successfully creates a new task?',
            options: ['201 Created', '204 No Content', '301 Moved Permanently', '422 Unprocessable Entity'],
            correctIndex: 0,
            explanation: '`201 Created` specifically signals that a new resource was created.',
          },
          {
            id: 'http-2-q3',
            question: 'Which HTTP header tells the server that the request body is formatted as JSON?',
            options: [
              'Accept-Language: json',
              'Content-Type: application/json',
              'Body-Format: dict',
              'Authorization: json',
            ],
            correctIndex: 1,
            explanation: '`Content-Type` describes the format of the body being sent; `Accept` describes what format the client wants back.',
          },
        ],
      },
      {
        id: 'rest-design-principles',
        title: 'REST API design principles',
        readTimeMinutes: 2,
        summary:
          'Good REST APIs feel predictable. URLs name **nouns** (resources), HTTP methods express **actions**, and every request carries all context it needs (stateless).',
        blocks: [
          { type: 'heading', text: 'Nouns in URLs, verbs in HTTP methods' },
          {
            type: 'table',
            headers: ['Avoid (RPC-style)', 'Prefer (RESTful)'],
            rows: [
              ['`GET /getUsers`', '`GET /users`'],
              ['`POST /createUser`', '`POST /users`'],
              ['`POST /deleteUser/42`', '`DELETE /users/42`'],
              ['`GET /getUserOrders?id=7`', '`GET /users/7/orders`'],
            ],
          },
          { type: 'heading', text: 'Core REST habits' },
          {
            type: 'bullets',
            items: [
              '**Plural collection names**: `/tasks`, `/orders`, `/users`.',
              '**Stateless requests**: the server does not rely on in-memory session state from a prior request — send tokens on every request.',
              '**Consistent JSON shapes & pagination**: `?limit=20&offset=0` and clear error JSON (`{"detail": "..."}`).',
              '**Versioning**: prefix with `/api/v1/...` if breaking changes may happen later.',
            ],
          },
        ],
        takeaways: [
          'Use plural nouns in paths (`/users/42`) and HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE`) for actions.',
          'Keep APIs stateless so any server instance can handle any request.',
          'Stay consistent with error formats, status codes, and field naming (snake_case or camelCase).',
        ],
        mcqs: [
          {
            id: 'http-3-q1',
            question: 'Which endpoint follows RESTful naming conventions for updating only the email of user 15?',
            options: [
              'GET /updateUserEmail/15',
              'PATCH /users/15',
              'POST /users/15/updateEmailNow',
              'DELETE /users/15',
            ],
            correctIndex: 1,
            explanation: 'Use the plural resource path `/users/15` with `PATCH` for a partial update.',
          },
          {
            id: 'http-3-q2',
            question: 'What does "stateless" mean in a REST API?',
            options: [
              'The API cannot use a database',
              'Each request must contain all info needed to process it (like an auth token)',
              'The server never returns HTTP status codes',
              'Only GET requests are allowed',
            ],
            correctIndex: 1,
            explanation: 'Statelessness lets you scale horizontally across multiple server instances easily.',
          },
          {
            id: 'http-3-q3',
            question: 'Which URL best represents listing all comments belonging to post 9?',
            options: ['/getCommentsForPost9', '/posts/9/comments', '/commentsDelete/9', '/post?comment=9'],
            correctIndex: 1,
            explanation: 'Nesting sub-resources (`/posts/{id}/comments`) clearly communicates ownership and hierarchy.',
          },
        ],
      },
      {
        id: 'requests-library-errors',
        title: 'requests library & error handling',
        readTimeMinutes: 3,
        summary:
          'When your backend calls external APIs (Stripe, GitHub, email services), Python’s `requests` library is the classic client — just remember timeouts and `raise_for_status()`.',
        blocks: [
          { type: 'heading', text: 'Making safe HTTP calls' },
          {
            type: 'code',
            language: 'python',
            code: `import requests

try:
    resp = requests.get(
        "https://api.github.com/users/octocat",
        params={"per_page": 10},
        headers={"Accept": "application/json"},
        timeout=5,  # ALWAYS set a timeout!
    )
    resp.raise_for_status()   # turns 4xx/5xx into HTTPError
    data = resp.json()
except requests.exceptions.Timeout:
    print("Upstream API timed out")
except requests.exceptions.HTTPError as exc:
    print(f"API error {exc.response.status_code}")
except requests.exceptions.RequestException as exc:
    print(f"Network failure: {exc}")`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: '`requests` does NOT raise on 404 or 500 by default',
            text: 'A `404` or `500` response still returns normally! Always call **`resp.raise_for_status()`** (or check `resp.ok`) before calling `resp.json()`. And **never** omit `timeout=` in production — a hung server can freeze your worker forever.',
          },
        ],
        takeaways: [
          'Always pass `timeout=` (e.g., `timeout=5`) so stuck external servers cannot hang your backend.',
          'Call `resp.raise_for_status()` to catch 4xx/5xx responses explicitly.',
          'Use `json=...` (not `data=...`) when sending a JSON payload with `requests.post()`.',
        ],
        mcqs: [
          {
            id: 'http-4-q1',
            question: 'What happens in `requests.get(url)` if the server responds with `500 Internal Server Error` and you do NOT call `raise_for_status()`?',
            options: [
              'Python raises `HTTPError` automatically',
              'No exception is raised — execution continues with a Response whose `status_code` is 500',
              '`requests` retries 10 times then crashes',
              'It returns `None`',
            ],
            correctIndex: 1,
            explanation: '`requests` treats any HTTP response as a successful transport; call `raise_for_status()` to raise on 4xx/5xx.',
          },
          {
            id: 'http-4-q2',
            question: 'Why should every production `requests` call include a `timeout=` argument?',
            options: [
              'It makes JSON parsing faster',
              'Without it, a hanging remote server can block your worker thread indefinitely',
              'GitHub requires it for all public repos',
              'It enables HTTPS encryption',
            ],
            correctIndex: 1,
            explanation: 'Default `timeout` in `requests` is `None` (wait forever) — dangerous inside a web server.',
          },
          {
            id: 'http-4-q3',
            question: 'Which parameter sends a Python dict as a JSON request body AND sets `Content-Type: application/json` automatically?',
            options: ['params=payload', 'json=payload', 'headers=payload', 'body=payload'],
            correctIndex: 1,
            explanation: '`requests.post(url, json=payload)` serializes the dict and adds the JSON header automatically.',
          },
        ],
      },
      {
        id: 'postman-and-curl',
        title: 'Testing APIs with Postman & curl',
        readTimeMinutes: 2,
        summary:
          'Before writing frontend code or full test suites, you verify endpoints directly with `curl` (fast terminal checks) or Postman (saved collections & environments).',
        blocks: [
          { type: 'heading', text: 'Essential curl commands' },
          {
            type: 'code',
            language: 'bash',
            code: `# Simple GET (show headers with -i)
curl -i http://localhost:8000/health

# POST with JSON body
curl -X POST http://localhost:8000/tasks \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{"title": "Ship v1", "done": false}'`,
          },
          { type: 'heading', text: 'When to use Postman vs curl' },
          {
            type: 'bullets',
            items: [
              '**`curl`**: instant, scriptable, available on servers/SSH, easy to paste into bug reports.',
              '**Postman (or Insomnia / Bruno)**: great for saving collections, switching `{{base_url}}` between local & staging, and inspecting formatted JSON visually.',
              'With FastAPI, you also get interactive **`/docs`** (Swagger UI) automatically!',
            ],
          },
        ],
        takeaways: [
          'Key `curl` flags: `-X` (method), `-H` (header), `-d` (data/body), `-i` (include response headers).',
          'Use environment variables like `{{base_url}}` in Postman so switching dev/prod takes one click.',
        ],
        mcqs: [
          {
            id: 'http-5-q1',
            question: 'In `curl`, which flag adds a request header such as `Authorization: Bearer ...`?',
            options: ['-X', '-H', '-d', '-i'],
            correctIndex: 1,
            explanation: '`-H` adds an HTTP header, `-X` picks the method, `-d` sends body data, and `-i` shows response headers.',
          },
          {
            id: 'http-5-q2',
            question: 'What does passing `-i` to `curl http://localhost:8000/users` show that plain `curl` hides?',
            options: [
              'The server’s Python source code',
              'The HTTP status line and response headers above the body',
              'Your `.env` variables',
              'Database indexes',
            ],
            correctIndex: 1,
            explanation: '`-i` (`--include`) prints the status code line (e.g., `HTTP/1.1 200 OK`) and response headers.',
          },
          {
            id: 'http-5-q3',
            question: 'Why are Postman variables like `{{base_url}}` useful?',
            options: [
              'They bypass authentication on production',
              'You can switch between localhost and staging/prod without editing every saved request',
              'They replace PostgreSQL',
              'They compile FastAPI routes',
            ],
            correctIndex: 1,
            explanation: 'Environment variables make one request collection reusable across dev, staging, and production.',
          },
        ],
      },
    ],
  },
  {
    id: 'sql-and-sqlite',
    stageId: 'building-blocks',
    number: 6,
    title: 'SQL and SQLite',
    shortDescription: 'Tables, keys, CRUD, joins, GROUP BY/HAVING, sqlite3, SQL injection prevention & transactions.',
    lessons: [
      {
        id: 'tables-pk-fk',
        title: 'Tables, primary keys & foreign keys',
        readTimeMinutes: 3,
        summary:
          'Relational databases organize data into linked tables. Primary keys uniquely identify every row; foreign keys enforce valid relationships between tables.',
        blocks: [
          { type: 'heading', text: 'Designing two linked tables' },
          {
            type: 'code',
            language: 'sql',
            code: `CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE tasks (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    user_id INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);`,
            caption: 'Constraints (`NOT NULL`, `UNIQUE`, `FOREIGN KEY`) protect data integrity directly in the database.',
          },
          {
            type: 'bullets',
            items: [
              '**Primary Key (PK)**: unique, non-null identifier for each row (`id`).',
              '**Foreign Key (FK)**: column pointing to another table’s PK (`tasks.user_id` → `users.id`).',
              '**`ON DELETE CASCADE`**: deletes a user’s tasks automatically if that user is deleted.',
            ],
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'SQLite quirk: enable foreign keys!',
            text: 'SQLite ignores `FOREIGN KEY` constraints by default for backwards compatibility. Run `PRAGMA foreign_keys = ON;` on every new connection.',
          },
        ],
        takeaways: [
          'Enforce `NOT NULL`, `UNIQUE`, and `FOREIGN KEY` at the database level — not just in Python.',
          'A foreign key prevents "orphan" rows pointing to non-existent users.',
          'In SQLite, remember to execute `PRAGMA foreign_keys = ON;`.',
        ],
        mcqs: [
          {
            id: 'sql-1-q1',
            question: 'What is the purpose of a `FOREIGN KEY` constraint on `orders.user_id` referencing `users(id)`?',
            options: [
              'To encrypt the user’s ID',
              'To ensure every order points to a real, existing user row',
              'To automatically sort orders alphabetically',
              'To allow duplicate primary keys',
            ],
            correctIndex: 1,
            explanation: 'Foreign keys maintain referential integrity so orphan orders referencing non-existent users are rejected.',
          },
          {
            id: 'sql-1-q2',
            question: 'Which constraint guarantees no two users can register with the exact same email address?',
            options: ['PRIMARY KEY on title', 'UNIQUE on email', 'DEFAULT on email', 'FOREIGN KEY on email'],
            correctIndex: 1,
            explanation: '`UNIQUE` enforces uniqueness at the DB level — even under simultaneous race-condition requests.',
          },
          {
            id: 'sql-1-q3',
            question: 'What must you run per connection in SQLite so `FOREIGN KEY` constraints are actually enforced?',
            options: [
              'SET FOREIGN = TRUE;',
              'PRAGMA foreign_keys = ON;',
              'ENABLE KEYS;',
              'Nothing — SQLite enforces them by default',
            ],
            correctIndex: 1,
            explanation: 'SQLite disables foreign key enforcement by default unless `PRAGMA foreign_keys = ON;` is executed.',
          },
        ],
      },
      {
        id: 'crud-where-order-limit',
        title: 'CRUD, filtering, sorting & LIMIT',
        readTimeMinutes: 3,
        summary:
          'Every backend endpoint boils down to **C**reate (`INSERT`), **R**ead (`SELECT`), **U**pdate (`UPDATE`), and **D**elete (`DELETE`) — refined with `WHERE`, `ORDER BY`, and `LIMIT`.',
        blocks: [
          {
            type: 'code',
            language: 'sql',
            code: `-- Create
INSERT INTO tasks (title, user_id) VALUES ('Write tests', 1);

-- Read with filter, sort, and pagination
SELECT id, title, done
FROM tasks
WHERE user_id = 1 AND done = 0
ORDER BY id DESC
LIMIT 10 OFFSET 0;

-- Update (ALWAYS include WHERE!)
UPDATE tasks SET done = 1 WHERE id = 5;

-- Delete (ALWAYS include WHERE!)
DELETE FROM tasks WHERE id = 5;`,
          },
          {
            type: 'callout',
            variant: 'warning',
            title: 'Missing `WHERE` wipes everything',
            text: '`DELETE FROM tasks;` or `UPDATE tasks SET done = 1;` without a `WHERE` clause modifies **every single row** in the table.',
          },
        ],
        takeaways: [
          'Always list explicit column names instead of `SELECT *` in production queries.',
          '`LIMIT` + `OFFSET` powers simple pagination; pair it with `ORDER BY` for stable pages.',
          'Double-check your `WHERE` clause before running `UPDATE` or `DELETE`.',
        ],
        mcqs: [
          {
            id: 'sql-2-q1',
            question: 'What happens if you execute `UPDATE users SET role = \'admin\';` with NO `WHERE` clause?',
            options: [
              'SQL raises a syntax error',
              'Only the first user becomes an admin',
              'Every single row in `users` has its `role` updated to `\'admin\'`',
              'Nothing changes',
            ],
            correctIndex: 2,
            explanation: 'Without `WHERE`, `UPDATE` and `DELETE` apply to the entire table.',
          },
          {
            id: 'sql-2-q2',
            question: 'Which SQL clause retrieves page 3 when each page has 10 items (0-indexed offset)?',
            options: [
              'LIMIT 10 OFFSET 30',
              'LIMIT 10 OFFSET 20',
              'LIMIT 3 OFFSET 10',
              'ORDER BY 3 LIMIT 10',
            ],
            correctIndex: 1,
            explanation: 'Page 1 = offset 0, page 2 = offset 10, page 3 = offset `(3 - 1) * 10 = 20`.',
          },
          {
            id: 'sql-2-q3',
            question: 'Why should `LIMIT` / `OFFSET` always be paired with `ORDER BY`?',
            options: [
              'SQL requires it syntactically',
              'Without `ORDER BY`, row order is not guaranteed and items can duplicate or vanish between pages',
              'It makes the table smaller on disk',
              'It enables foreign keys',
            ],
            correctIndex: 1,
            explanation: 'Databases may return unordered rows in arbitrary order, breaking consistent pagination.',
          },
        ],
      },
      {
        id: 'joins-groupby-having',
        title: 'Joins, GROUP BY, aggregates & HAVING',
        readTimeMinutes: 3,
        summary:
          'Joins recombine related tables; `GROUP BY` and aggregate functions (`COUNT`, `SUM`, `AVG`) power dashboards, reports, and analytics queries.',
        blocks: [
          { type: 'heading', text: 'INNER JOIN vs LEFT JOIN' },
          {
            type: 'bullets',
            items: [
              '**`INNER JOIN`**: returns only rows that have a match in **both** tables.',
              '**`LEFT JOIN`**: returns **all** rows from the left table, with `NULL` where the right table has no match (great for "all users including those with 0 orders").',
            ],
          },
          {
            type: 'code',
            language: 'sql',
            code: `-- All users and how many tasks they have (including 0)
SELECT u.email, COUNT(t.id) AS task_count
FROM users u
LEFT JOIN tasks t ON t.user_id = u.id
WHERE u.active = 1        -- filters ROWS before grouping
GROUP BY u.id, u.email
HAVING COUNT(t.id) >= 3   -- filters GROUPS after aggregating
ORDER BY task_count DESC;`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: '`WHERE` vs `HAVING`',
            text: '`WHERE` filters individual rows **before** `GROUP BY`. `HAVING` filters grouped/aggregated results **after** `GROUP BY` (that’s why `WHERE COUNT(*) > 3` fails).',
          },
        ],
        takeaways: [
          'Use `LEFT JOIN` + `COUNT(t.id)` (not `COUNT(*)`) so unmatched users show `0`, not `1`.',
          '`WHERE` filters rows before grouping; `HAVING` filters aggregates after grouping.',
        ],
        mcqs: [
          {
            id: 'sql-3-q1',
            question: 'You want EVERY user listed — even users who have placed 0 orders. Which join should you use?',
            options: ['INNER JOIN', 'LEFT JOIN (users on the left)', 'CROSS JOIN', 'No join can do this'],
            correctIndex: 1,
            explanation: '`LEFT JOIN` keeps every row from `users`, filling order columns with `NULL` when there is no match.',
          },
          {
            id: 'sql-3-q2',
            question: 'Which clause filters grouped results such as "only customers with more than 5 orders"?',
            options: ['WHERE COUNT(*) > 5', 'HAVING COUNT(*) > 5', 'ORDER BY COUNT(*) > 5', 'LIMIT COUNT(*) > 5'],
            correctIndex: 1,
            explanation: 'Aggregates like `COUNT(*)` are evaluated during grouping, so you must filter them with `HAVING`.',
          },
          {
            id: 'sql-3-q3',
            question: 'After `LEFT JOIN tasks t ON t.user_id = u.id`, why is `COUNT(t.id)` better than `COUNT(*)` for counting tasks per user?',
            options: [
              '`COUNT(*)` is a syntax error with joins',
              '`COUNT(*)` counts the unmatched `NULL` row as `1`, whereas `COUNT(t.id)` skips `NULL` and returns `0`',
              '`COUNT(t.id)` sorts automatically',
              'They always return identical values',
            ],
            correctIndex: 1,
            explanation: '`COUNT(column)` ignores `NULL`s, accurately returning `0` for users with no matching tasks.',
          },
        ],
      },
      {
        id: 'sqlite3-in-python',
        title: 'sqlite3 in Python',
        readTimeMinutes: 2,
        summary:
          'Python ships with `sqlite3` in the standard library — perfect for prototypes, local tools, and learning SQL end-to-end before moving to PostgreSQL.',
        blocks: [
          {
            type: 'code',
            language: 'python',
            code: `import sqlite3

with sqlite3.connect("app.db") as conn:
    conn.row_factory = sqlite3.Row   # access columns by name!
    conn.execute("PRAGMA foreign_keys = ON;")

    cur = conn.execute(
        "SELECT id, email FROM users WHERE id = ?",
        (1,),   # trailing comma makes it a 1-tuple!
    )
    row = cur.fetchone()
    if row:
        print(dict(row))   # {"id": 1, "email": "ada@example.com"}`,
          },
          {
            type: 'callout',
            variant: 'tip',
            title: '`conn.row_factory = sqlite3.Row`',
            text: 'By default, rows come back as plain tuples like `(1, "ada@example.com")`. Setting `sqlite3.Row` lets you read `row["email"]` and convert directly to `dict(row)`.',
          },
        ],
        takeaways: [
          'Use `sqlite3.Row` so query results behave like dicts instead of mystery index tuples.',
          'Always pass parameters as a tuple `(val,)` (notice the trailing comma for single values!).',
          '`with sqlite3.connect(...) as conn:` commits on success and rolls back on exception (note: it does not close the connection — use `contextlib.closing` or explicit `close()`).',
        ],
        mcqs: [
          {
            id: 'sql-4-q1',
            question: 'What does `conn.row_factory = sqlite3.Row` let you do?',
            options: [
              'Create tables automatically',
              'Access result columns by name (like `row["email"]`) and convert to `dict`',
              'Connect to PostgreSQL servers',
              'Run async queries without Uvicorn',
            ],
            correctIndex: 1,
            explanation: '`sqlite3.Row` gives dict-like named column access instead of fragile index numbers like `row[1]`.',
          },
          {
            id: 'sql-4-q2',
            question: 'What is wrong with `conn.execute("SELECT * FROM users WHERE id = ?", (user_id))`?',
            options: [
              'SQLite does not support `?` placeholders',
              '`(user_id)` is NOT a tuple — it needs a trailing comma `(user_id,)`',
              '`SELECT *` is illegal in sqlite3',
              'You must use curly braces `{user_id}`',
            ],
            correctIndex: 1,
            explanation: 'Without the comma, `(user_id)` evaluates to just `user_id` instead of a 1-element tuple.',
          },
          {
            id: 'sql-4-q3',
            question: 'Which method fetches at most one matching row (returning `None` if no match)?',
            options: ['fetchmany()', 'fetchone()', 'fetchall()', 'fetchfirst()'],
            correctIndex: 1,
            explanation: '`fetchone()` returns the next row or `None` if the query matched nothing.',
          },
        ],
      },
      {
        id: 'parameterised-queries-sql-injection',
        title: 'Parameterised queries & SQL injection',
        readTimeMinutes: 2,
        summary:
          'Never build SQL queries with f-strings or `+`. SQL injection lets attackers rewrite your query, bypass logins, or steal entire tables — parameterised queries stop it cold.',
        blocks: [
          { type: 'heading', text: 'Vulnerable vs safe' },
          {
            type: 'code',
            language: 'python',
            code: `# ❌ VULNERABLE: attacker passes "' OR '1'='1"
email = "' OR '1'='1"
query = f"SELECT * FROM users WHERE email = '{email}'"
cur.execute(query)   # Returns ALL users!

# ✅ SAFE: placeholder keeps SQL code and user data strictly separate
cur.execute(
    "SELECT id, email FROM users WHERE email = ?",
    (email,),
)
# PostgreSQL (psycopg / SQLAlchemy) uses %s or :email instead of ?`,
          },
          {
            type: 'callout',
            variant: 'backend',
            title: 'Why parameterisation works',
            text: 'The database compiles the SQL structure **first**, then binds your tuple values strictly as literal data — so quotes, semicolons, or `DROP TABLE` inside user input can never be executed as SQL.',
          },
        ],
        takeaways: [
          'Never interpolate user input into SQL with f-strings, `.format()`, or `+`.',
          'SQLite uses `?`; PostgreSQL drivers use `%s`; SQLAlchemy uses `:name` bound parameters.',
          'Validate dynamic column names (`ORDER BY`) against an explicit Python allow-list (placeholders cannot bind column names).',
        ],
        mcqs: [
          {
            id: 'sql-5-q1',
            question: 'Why does an f-string SQL query like `f"SELECT * FROM users WHERE email = \'{email}\'"` cause SQL injection?',
            options: [
              'f-strings run slower in SQLite',
              'User input is mixed into the SQL command itself, so crafted quotes/SQL alter the query logic',
              'SQLite cannot read single quotes',
              'It disables indexes automatically',
            ],
            correctIndex: 1,
            explanation: 'With string interpolation, the database cannot tell where your query ends and untrusted user data begins.',
          },
          {
            id: 'sql-5-q2',
            question: 'Which approach safely prevents SQL injection when filtering by user input?',
            options: [
              'Stripping spaces with `.strip()`',
              'Using parameterised placeholders (`?` in sqlite3, `%s` in psycopg, `:param` in SQLAlchemy)',
              'Converting the email to uppercase',
              'Using `print()` instead of `return`',
            ],
            correctIndex: 1,
            explanation: 'Bound parameters send SQL structure and data separately so input is always treated as literal data.',
          },
          {
            id: 'sql-5-q3',
            question: 'SQL placeholders cannot bind column names in `ORDER BY ?`. How do you handle user-chosen sort columns safely?',
            options: [
              'Put the raw query param into an f-string',
              'Check it against an explicit allow-list (e.g., `ALLOWED_SORTS = {"created_at", "title"}`)',
              'Hash it with bcrypt',
              'Remove all vowels',
            ],
            correctIndex: 1,
            explanation: 'Allow-listing known safe column names guarantees attackers cannot inject SQL expressions into `ORDER BY`.',
          },
        ],
      },
      {
        id: 'database-transactions',
        title: 'Database transactions (ACID)',
        readTimeMinutes: 2,
        summary:
          'A transaction groups multiple SQL statements into one **all-or-nothing** unit. If step 2 fails halfway through a bank transfer, `ROLLBACK` undoes step 1 cleanly.',
        blocks: [
          { type: 'heading', text: 'All-or-nothing transfer' },
          {
            type: 'code',
            language: 'sql',
            code: `BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;      -- both succeed permanently

-- If anything fails before COMMIT:
ROLLBACK;    -- both are undone; zero money lost or duplicated!`,
          },
          { type: 'heading', text: 'ACID in plain English' },
          {
            type: 'bullets',
            items: [
              '**Atomicity**: all statements succeed together, or none take effect.',
              '**Consistency**: constraints (`UNIQUE`, `FOREIGN KEY`, `CHECK`) remain valid before & after.',
              '**Isolation**: concurrent requests do not see each other’s half-finished changes.',
              '**Durability**: once `COMMIT` finishes, data survives crashes and restarts.',
            ],
          },
        ],
        takeaways: [
          'Wrap multi-step writes (like transfer + ledger log, or order + order items) in a single transaction.',
          'Always `ROLLBACK` on exception so connections are never left in a failed transaction state.',
        ],
        mcqs: [
          {
            id: 'sql-6-q1',
            question: 'A transfer deducts $50 from Alice, then crashes before crediting Bob. What does **Atomicity** guarantee inside a transaction?',
            options: [
              'Alice keeps the deduction and Bob gets credited next week',
              'The deduction from Alice is rolled back so neither balance changes',
              'The server sends Alice an automatic refund email',
              'The database deletes both accounts',
            ],
            correctIndex: 1,
            explanation: 'Atomicity means all-or-nothing: partial writes are rolled back completely on failure.',
          },
          {
            id: 'sql-6-q2',
            question: 'Which SQL command permanently saves all changes made inside the current transaction?',
            options: ['SAVE', 'FLUSH', 'COMMIT', 'CLOSE'],
            correctIndex: 2,
            explanation: '`COMMIT` finalizes and persists the transaction; `ROLLBACK` discards it.',
          },
          {
            id: 'sql-6-q3',
            question: 'What does **Durability** mean in ACID?',
            options: [
              'Queries run in under 1 millisecond',
              'Committed data stays saved even if the server crashes or restarts immediately afterward',
              'SQLite databases can hold infinite users',
              'Passwords cannot be cracked',
            ],
            correctIndex: 1,
            explanation: 'Durability ensures committed transactions survive power loss or crashes.',
          },
        ],
      },
    ],
  },
];
