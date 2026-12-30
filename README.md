# Reading Room ("Ask my notes")

Upload PDFs/books, ask questions about them, and get answers grounded in the book text with cited sources.

## What the app does

- **Upload a PDF** (`/api/ingest`): the file is read in memory, its text extracted, split into chunks, embedded with the NVIDIA `nemotron-3.5-embed-1b` model, and stored in Postgres with the `pgvector` extension. The PDF itself is **not** saved to disk — only extracted chunks and their vectors live in the database.
- **Ask a question** (`/api/ask`): the question is embedded, the most relevant chunks are retrieved by cosine similarity across the books attached to a conversation, and an answer is generated with `nemotron-3.5-super-vl-120b-a12b`, citing the excerpts used.
- **Conversations**: create, list, rename, and delete conversations; attach up to 5 books per conversation; conversation history is carried into follow-up questions.
- **Thinking levels**: `summary`, `thinking`, `high`, `deep` — control retrieval budget, number of search queries, and whether a "collect notes then answer" pass is used.

## Tech stack

- **Framework:** Next.js 16.5.1 (App Router, Turbopack), React 19, Tailwind CSS 4
- **Database / ORM:** PostgreSQL 15+ with `pgvector`; Prisma ORM v8 (`@prisma/orm-postgres`, `@prisma/orm-extension-pgvector`)
- **AI / embeddings:** `ai` SDK + `@ai-sdk/openai-compatible` against `https://integrate.api.nvidia.com/v1`
  - Embeddings: `nvidia/nemotron-3.5-embed-1b` (1536 dims)
  - Chat: `nvidia/nemotron-3.5-super-vl-120b-a12b`
- **PDF parsing:** `pdf-parse`; **text splitting:** `@langchain/textsplitters`
- **Validation:** `zod`; **HTTP client:** `axios`; **Markdown rendering:** `react-markdown`

## Data contract

Defined in `src/prisma/contract.prisma`:
- `User` — id, email, name, passwordHash, emailVerified
- `Session` — id, userId, token, expiresAt
- `Book` — id, bookName, userId
- `Chunks` — id, bookId, content, embedding `vector(1536)`
- `Conversation`, `ConversationBook`, `Message` — chat history with sources, scoped to user

Migrations live in `migrations/app` and `migrations/pgvector` (including `pgvector` extension install). `src/prisma/contract.json` and `contract.d.ts` are committed; regenerate with `npx prisma contract emit` after editing the contract.

## Local setup

Prerequisites: Node.js, a PostgreSQL 15+ server with the `pgvector` extension, and an NVIDIA API key.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env: set DATABASE_URL and NVIDIA_API_KEY

# 3. Apply migrations to an EMPTY test/local database (never a database with real data)
# See the migration files under migrations/; apply them in order against your Postgres instance.

# 4. Run dev server
npm run dev
```

Then open `http://localhost:3000`.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string (Postgres 15+), e.g. `postgresql://user:pass@host:5432/db?sslmode=require` |
| `NVIDIA_API_KEY` | Yes | API key for `https://integrate.api.nvidia.com/v1` (embedding + chat) |

Copy `.env.example` to `.env` and fill in real values. Never commit `.env`.

## Authentication

The app now uses cookie-based session auth:

- `POST /api/auth/register` — create account (email + password, min 8 chars)
- `POST /api/auth/login` — create session, sets `reading_room_session` cookie
- `POST /api/auth/logout` — delete session, clear cookie
- `GET /api/auth/session` — get current user

All data routes (`/api/books`, `/api/ingest`, `/api/ask`, `/api/conversations/*`) require a valid session and scope data to the authenticated user. Passwords are hashed with PBKDF2 (100k iterations, SHA-512).

## Security

The app now has:

- **Cookie-based session auth** — register, login, logout, session routes; all data routes require a valid session.
- **Per-user scoping** — `Book`, `Conversation`, `Message` are scoped to the authenticated user via `userId`. One user cannot read another's documents.
- **Rate limiting** — `/api/ingest` (10/min) and `/api/ask` (30/min) per IP.
- **File validation** — `/api/ingest` checks the PDF header and caps size at 4.5 MB, but accepts any `.pdf`.

Remaining gaps before public exposure:

- **Frontend auth UI** — login/register forms need to be added to the client (the API routes are protected but the UI currently assumes an authenticated session).
- No OAuth / social login providers.

## Deployment (Vercel + Neon)

1. Create a Neon Postgres database (with `pgvector` enabled) and get its connection string.
2. Import this repo into GitHub, then import into Vercel and connect it to your branch.
3. Add `DATABASE_URL` and `NVIDIA_API_KEY` to the Vercel project environment variables.
4. Apply the migrations to the empty Neon database before/at deploy (see `migrations/`).
5. Deploy.

## Known deployment blockers

Do not deploy publicly until these are resolved:

1. **Frontend auth UI** — the API routes require authentication, but the client UI (`app/page.tsx`) does not yet have login/register forms or auth state handling. Add these before users can sign in.
2. **4.5 MB upload ceiling + possible >300s indexing.** `/api/ingest` reads the whole PDF into memory and Vercel serverless functions cap request payloads at ~4.5 MB; embedding/indexing a large book can also exceed the 300-second serverless timeout. Large books need direct-to-object-storage upload plus a background indexing job (storage/AI change).
3. **Migrations unverified against a real database.** No local PostgreSQL is available in this environment, so the migrations under `migrations/` have not been applied to an empty test/Neon database. Apply them to an empty Neon DB before deploy — never against a database holding real data.

## Scripts

- `npm run dev` — dev server (Turbopack)
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
- `npm run contract:emit` — regenerate Prisma contract files
