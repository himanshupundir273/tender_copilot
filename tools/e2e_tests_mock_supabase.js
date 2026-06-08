(async () => {
  const baseUrl = "http://localhost:3000";
  const pdfUrl = "https://arxiv.org/pdf/quant-ph/0410100.pdf";
  let results = { passed: 0, failed: 0 };

  async function test(name, fn) {
    try {
      await fn();
      console.log("✓", name);
      results.passed++;
    } catch (e) {
      console.log("✗", name, "-", e.message);
      results.failed++;
    }
  }

  console.log("=== E2E Tests Against Mock Supabase ===\n");

  // Test 1: Parse API
  await test("POST /api/parse returns parsed requirements", async () => {
    const res = await fetch(`${baseUrl}/api/parse`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pdfUrl }),
    });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    const json = await res.json();
    if (!json.parsed || !json.parsed.rawText) throw new Error("missing parsed data");
  });

  // Test 2: Upload-Parse API (mock Supabase persistence)
  let tenderId = null;
  await test("POST /api/upload-parse uploads PDF and persists to mock Supabase", async () => {
    const res = await fetch(`${baseUrl}/api/upload-parse`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pdfUrl, meta: { source: "e2e-test" } }),
    });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    const json = await res.json();
    if (!json.tender || !json.tender.id) throw new Error("missing tender id");
    tenderId = json.tender.id;
    if (!json.stored) console.warn("  (Warning: stored flag not set)");
  });

  // Test 3: Document upload API
  let docId = null;
  await test("POST /api/documents/upload uploads document to mock storage", async () => {
    const res = await fetch(`${baseUrl}/api/documents/upload`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pdfUrl, name: "FinancialReport.pdf", category: "Financials" }),
    });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    const json = await res.json();
    if (!json.document || !json.document.id) throw new Error("missing document id");
    docId = json.document.id;
  });

  // Test 4: Analyze API
  await test("POST /api/analyze runs analysis on tender", async () => {
    const res = await fetch(`${baseUrl}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tenderId }),
    });
    if (res.status !== 200) throw new Error(`status ${res.status}`);
    const json = await res.json();
    if (!json.analysis) throw new Error("missing analysis");
    if (!json.analysis.summary) throw new Error("missing summary");
  });

  // Test 5: Verify persistence - check data directory
  await test("Mock Supabase data persisted to data/mock-supabase directory", async () => {
    const fs = require("fs");
    const path = require("path");
    const dataDir = path.join(process.cwd(), "data", "mock-supabase");
    if (!fs.existsSync(dataDir)) throw new Error("data directory not created");
    const storageDir = path.join(dataDir, "storage");
    if (!fs.existsSync(storageDir)) throw new Error("storage directory not created");
  });

  console.log(`\n=== Results ===`);
  console.log(`Passed: ${results.passed}`);
  console.log(`Failed: ${results.failed}`);
  process.exit(results.failed === 0 ? 0 : 2);
})();
