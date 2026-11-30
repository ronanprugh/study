<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version (Next.js 16) has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Repo Conventions

## What this is

A flashcard study app served at **ronanprugh.com/study** (Next.js `basePath: "/study"`), proxied from the personal-site repo via a rewrite. Users sign up with a username and password, build study sets (by hand or by importing CSV/HTML), and study them in Flashcards, Learn and Match modes. Per-card progress (`new` → `learning` → `mastered`) is saved.

## Stack & layout

- **Framework:** Next.js 16, App Router only. Server components by default; client components marked with `"use client"`.
- **Language:** TypeScript, `strict`. No `any`, no `@ts-ignore`.
- **Styling:** Tailwind CSS v4, CSS-first config in `app/globals.css`. Shared classes (`btn-primary`, `input`, `surface`, …) are `@utility` definitions there. Light theme only (white background, `color-scheme: light`); don't add `dark:` variants. The logo is `components/logo.tsx`, mirrored in `app/icon.svg` (favicon). Mobile-first; `min-h-dvh`; touch targets ≥ 44px (`min-h-11`).
- **Database:** Postgres via Drizzle ORM. Schemas in `db/schema/`, generated migrations in `db/migrations/` (committed). Production uses Neon's HTTP driver (no interactive transactions — don't use `db.transaction`); local dev uses postgres.js against the Docker container in `docker-compose.yml`.
- **Auth:** Hand-rolled username/password (no Auth.js). scrypt password hashes (`lib/auth/password.ts`); opaque session tokens in an httpOnly cookie scoped to `/study`, stored SHA-256-hashed in `sessions` (`lib/auth/session.ts`). Pages call `requireUser()`; every query filters by the signed-in user's id.
- **Card images:** optional `termImage` / `definitionImage` per card, stored as links only (`https://` or `data:image/…;base64`), never uploaded or hosted. The allow-list and size cap live in `lib/images.ts` and are enforced in zod validation. Render them with `components/card-face.tsx` (plain `<img>`, `referrerPolicy="no-referrer"`). A side may be image-only, so anything that needs text (Learn's typed stage) must check `writtenQuestion()` in `lib/study/learn.ts`.
- **Progress:** `cards.status` (new → learning → mastered; users can also set mastered by hand via `setCardMastered`), lifetime `times_correct`/`times_incorrect`, and `recent_results`: the last 20 graded answers as a "1"/"0" string, appended in SQL by `recordResults` whenever a result has `correct` set (Learn and Quiz do; Flashcards self-sorting doesn't). Record an answer once, when the user moves on, so "I was right" overrides don't leave a miss behind.
- **Public sets:** `study_sets.is_public`. Only `listPublicSets` / `getPublicSet` (lib/sets/queries.ts) may read other users' sets, and they always filter on `is_public`; everything else goes through the owner-scoped `getSet`. "Save a copy" (`copySet`) makes a private copy with `source_set_id` pointing at the original, reusing an existing copy if there is one.
- **Bulk import:** the client parses each file (`lib/import/load.ts`, folders via `lib/import/files.ts`) and calls the `importSet` action once per set so each request stays under the ~4 MB body limit.
- **Quiz:** a direction (answer with term or definition) is only available if every card's answer on that side is text under `QUIZ_MAX_ANSWER_LENGTH` (100) characters — see `lib/study/quiz.ts`.
- **Package manager:** pnpm.

```
app/                  routes (all under basePath /study)
  account               change password (signs out other sessions)
  public, public/[id]   public set list + read-only view (no login needed)
  api/sets/[id]/export  CSV download
  sets/[id]/{flashcards,learn,match,quiz,edit}
components/           client UI (study modes, editor, importer)
lib/
  auth/               password hashing, sessions, login/signup actions
  sets/               queries, server actions, zod validation
  import/             CSV + HTML parsers (run in the browser), CSV export
  study/              grading, shuffling, Learn queue, quiz eligibility, recent accuracy
db/                   Drizzle client, schema, migrations
scripts/              dev-setup (starts local DB + migrates), db-migrate
public/templates/     downloadable CSV + HTML import templates
samples/geography/    continent map sets (HTML imports); checked by lib/import/samples.test.ts
```

## basePath gotchas

- `<Link>`, `redirect()` and `router.push()` add `/study` automatically.
- Plain `<a href>`, `fetch()` and public files do **not** — wrap them with `withBase()` from `lib/base-path.ts`.

## Quality gates

`pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:ci`, `pnpm build` — all run in CI (`.github/workflows/ci.yml`). Tests are colocated (`foo.ts` + `foo.test.ts`).

## Commits

Conventional Commits (`feat:`, `fix:`, `chore:`, …), enforced by commitlint.

## Environment variables

Canonical list in `.env.example`. Never commit `.env.local`.
