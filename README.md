# Study

Flashcard study sets at **[ronanprugh.com/study](https://ronanprugh.com/study)**.

- **Accounts:** username + password sign-up and login (optionally gated by a sign-up code).
- **Study sets:** create, edit (reorder, swap sides), delete, export to CSV.
- **Import:** upload a **CSV/TSV** or **HTML** file (or paste text), preview it, tweak the cards, then save. Templates are on the import page and in [`public/templates/`](public/templates).
- **Study modes:**
  - **Flashcards:** flip cards, sort into "know it" / "still learning", then re-run just the ones you missed.
  - **Learn:** multiple choice, then type the answer; a card is mastered after both.
  - **Match:** pair terms with definitions against the clock; best time is saved.
- **Progress:** each card is tracked as not studied → learning → mastered.

## Import formats

**CSV / TSV**: column 1 is the term, column 2 the definition. Optional extras:

```csv
# title: Spanish 1
# description: Unit 1 vocab
term,definition
hola,hello
"por favor","please, kindly"
```

The delimiter (comma, tab, semicolon or pipe) is detected automatically, and a `term,definition` header row is skipped.

**HTML**: any of these layouts (the first one found wins):

```html
<h1 data-set-title>Cell biology</h1>
<div class="card">
  <div class="term">Mitochondria</div>
  <div class="definition">Powerhouse<br />of the cell</div>
</div>

<!-- or -->
<dl>
  <dt>Term</dt>
  <dd>Definition</dd>
</dl>

<!-- or a two-column <table> -->
```

## Local development

Requirements: Node 22+, pnpm, Docker.

```bash
pnpm install
pnpm dev        # starts Postgres in Docker, applies migrations, runs Next
```

Open http://localhost:3000/study. To use a hosted database (e.g. a Neon dev branch) instead of Docker, set `DATABASE_URL` in `.env.local`.

| Script                                        | What it does                                         |
| --------------------------------------------- | ---------------------------------------------------- |
| `pnpm dev`                                    | Local DB + migrations + `next dev`                   |
| `pnpm db:generate`                            | Generate a migration after editing `db/schema/`      |
| `pnpm db:migrate`                             | Apply migrations to `DATABASE_URL` (or the local DB) |
| `pnpm db:up` / `pnpm db:down`                 | Start / stop the local Postgres container            |
| `pnpm lint` · `typecheck` · `test` · `format` | Quality gates (all run in CI)                        |

## Deploying

Hosted on Vercel (project `study`) and mounted at ronanprugh.com/study by a rewrite in the personal-site repo.

- **Database:** a Neon Postgres database connected through the Vercel project's **Storage** tab, which sets `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`).
- **Migrations:** production builds run `pnpm build:vercel` ([`scripts/vercel-build.mts`](scripts/vercel-build.mts)), which applies pending migrations and then builds. Preview builds skip migrations. Additive migrations are safe to ship with the code. For destructive ones (dropping something the live code still reads), deploy the code change first.
- **Optional:** set `SIGNUP_CODE` in the Vercel project to require a code for new accounts.
- **Mounting at `/study`:** the personal site's `next.config.ts` rewrites `/study` and `/study/:path*` to this project's production URL. This app sets `basePath: "/study"`, so its pages, assets (`/study/_next/...`) and session cookie (path `/study`) all live under that prefix.
