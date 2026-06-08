# TenderCopilot

TenderCopilot is a single-user Next.js 15 application for managing tender documents, uploads, and AI-style analysis.

## Features

- Personal document vault with folders for certifications, financials, catalogs, and more.
- Tender upload system with PDF storage and metadata.
- Tender detail, history, and analysis pages.
- Generated document section for compliance sheets, cover letters, checklists, and undertakings.
- Supabase integration for storage, database tables, and authentication.

## Setup

1. Copy the example environment file:

```bash
copy .env.local.example .env.local
```

2. Update `.env.local` with your Supabase project values.

3. Install dependencies:

```bash
npm install
```

4. Run the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000).

## Supabase Schema

The Supabase schema is defined in `supabase/schema.sql`. It includes tables for:

- `profiles`
- `documents`
- `tenders`
- `tender_histories`
- `analyses`

If you connect Supabase, the application will persist uploads, tenders, and history.

## Notes

- This is designed as a personal-use application without billing, team management, or multi-tenant architecture.
- If Supabase is not configured, the app still renders sample content for local development.
