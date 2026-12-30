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
- `Book` — id, bookName
- `Chunks` — id, bookId, content, embedding `vector(1536)`
- `Conversation`, `ConversationBook`, `Message` — chat history with sources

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

## Deployment (Vercel + Neon)

1. Create a Neon Postgres database (with `pgvector` enabled) and get its connection string.
2. Import this repo into Vercel and connect it to your GitHub branch.
3. Add `DATABASE_URL` and `NVIDIA_API_KEY` to the Vercel project environment variables.
4. Apply the migrations to the empty Neon database before/at deploy (see `migrations/`).
5. Deploy.

### Vercel-specific limitations (from the code)

- **Uploads:** `/api/ingest` reads the whole PDF into memory and is limited to **4.5 MB** (Vercel serverless payload ceiling). Larger PDFs will fail.
- **Storage:** nothing is written to local disk; chunks/vectors live in Postgres, which works on Vercel via Neon.
- **No localhost:** the AI calls go to `https://integrate.api.nvidia.com/v1` (not Ollama/localhost).
- **Runtime:** embedding/indexing a large book can exceed the 300-second serverless timeout; keep books reasonably sized or move indexing to a background job.
- **Prisma:** this is Prisma ORM v8 — the contract is committed, so there is no separate `prisma generate` step required at build time.

## Security — read before exposing publicly

The app currently has:

- **No authentication** — anyone can upload, ask, and read.
- **No rate limiting** on `/api/ingest` or `/api/ask`.
- **No user isolation** — there is no `User` model; `Book`, `Conversation`, and `Message` are not scoped to a user, so one user can read another's documents. `/api/books` returns every book.
- **File validation** — `/api/ingest` checks the PDF header and caps size at 4.5 MB, but accepts any `.pdf`.

Add auth, rate limiting, and per-user scoping before exposing the app publicly.

## Known deployment blockers

Do not deploy publicly until these are resolved:

1. **No authentication / no user isolation.** Anyone can upload, ask, and read. There is no `User` model, so `Book`, `Conversation`, and `Message` are not scoped to a user — one user can read another's documents. `/api/books` returns every book. Add auth + per-user scoping before public exposure (architectural change).
2. **No rate limiting** on `/api/ingest` or `/api/ask`.
3. **4.5 MB upload ceiling + possible >300s indexing.** `/api/ingest` reads the whole PDF into memory and Vercel serverless functions cap request payloads at ~4.5 MB; embedding/indexing a large book can also exceed the 300-second serverless timeout. Large books need direct-to-object-storage upload plus a background indexing job (storage/AI change).
4. **Migrations unverified against a real database.** No local PostgreSQL is available in this environment, so the migrations under `migrations/` have not been applied to an empty test/Neon database. Apply them to an empty Neon DB before deploy — never against a database holding real data.

## Scripts

- `npm run dev` — dev server (Turbopack)
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
- `npm run contract:emit` — regenerate Prisma contract files
