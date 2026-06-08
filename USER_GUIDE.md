**User Guide — TenderCopilot**

This guide explains how to use the application for a non-technical user.

Starting the application
------------------------
1. Open the project folder.
2. If you are running with Supabase, ensure Supabase is running and `.env.local` is configured (see `DEPLOYMENT_GUIDE.md`).
3. Install dependencies:

```powershell
npm install
```

4. Start the app:

```powershell
npm run dev
```

The app will be available at http://localhost:3000.

How to upload company documents
-------------------------------
1. Open the Documents page in the app.
2. Click "Upload Document".
3. Select the file and choose a category (Financials, Certifications, Technical, etc.).
4. Click "Upload". The app will upload to the server and store the document.

How to upload tenders
---------------------
1. Open the Tenders page.
2. Click "Upload Tender" and provide either a PDF file or a public PDF URL.
3. Click "Save". The system will store the tender and run parsing/analysis.
4. If Supabase is not configured, the app uses a local fallback and saves files under `data/tenders/`.

How to run analysis
-------------------
1. After uploading a tender, click the "Analyze" button on the tender detail page or the Tenders list.
2. The analysis engine extracts requirements, compares them with uploaded company documents, and returns:
   - Summary
   - Eligibility analysis
   - Compliance matrix
   - Gap analysis and missing documents
   - Risk analysis and bid readiness score
3. Results are shown on the tender detail page and are persisted to the database when Supabase is configured.

How to backup data
------------------
- If using Supabase: use Supabase backup/export tools (export tables and download storage objects).
- If using local fallback: copy the `data/` directory to your backup location. It contains `tenders/*.pdf`, `tenders/*.json`, and `analyses/*.json`.

Need help?
----------
If you get stuck, provide a screenshot of the page and errors, or open the developer console and copy any server error messages when contacting support.
