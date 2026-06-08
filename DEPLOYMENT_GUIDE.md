**Deployment Guide — TenderCopilot**

- **Overview**: This document shows how to run TenderCopilot locally with Supabase for persistence. If you prefer not to use Supabase, a local fallback exists (`/api/upload-parse-local`) which persists to `data/`.

Prerequisites
-------------
- Docker & Docker Compose (for local Supabase)
- Node.js 18+ and npm
- Optional: `supabase` CLI for local dev

Run Supabase locally (recommended)
----------------------------------
1. Start Docker.
2. From the project root run:

```bash
docker compose -f docker-compose.supabase.yml up -d
```

3. Create a Supabase project or use the local container. Set env variables in `.env.local` (copy from `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54322
NEXT_PUBLIC_SUPABASE_ANON_KEY=anon
SUPABASE_SERVICE_ROLE_KEY=service_role
```

4. Run DB migrations (execute `supabase/schema.sql`). If you have `psql` and connection details:

```bash
./tools/run_schema.sh "postgres://supabase_admin:example@localhost:54321/postgres"
```

If using the Supabase CLI, follow its migration steps.

Start the app
-------------

```powershell
npm install
npm run dev
```

APIs
----
- `POST /api/upload-parse` — Fetch a `pdfUrl`, upload to Supabase storage `tenders`, insert tender record and run analysis.
- `POST /api/upload-parse-local` — Local fallback: fetch pdf and persist to `data/` and run analysis (useful without Supabase).
- `POST /api/parse` — Returns parsed text and heuristics for a `pdfUrl` without persisting.
- `POST /api/documents/upload` — Uploads a document to Supabase storage `documents` and inserts a `documents` row.

Notes
-----
- Create storage buckets named `tenders` and `documents` in Supabase storage before using upload APIs.
- Ensure `supabase/schema.sql` is executed to create DB tables.
