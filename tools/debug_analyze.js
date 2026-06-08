(async () => {
  const baseUrl = "http://localhost:3000";
  const pdfUrl = "https://arxiv.org/pdf/quant-ph/0410100.pdf";

  // First upload a tender
  const uploadRes = await fetch(`${baseUrl}/api/upload-parse`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pdfUrl, meta: { source: "test" } }),
  });
  const uploadJson = await uploadRes.json();
  const tenderId = uploadJson.tender.id;
  console.log("Tender ID:", tenderId);

  // Now try analyze
  const res = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tenderId }),
  });
  console.log("Analyze status:", res.status);
  const json = await res.json();
  console.log("Analyze response:", JSON.stringify(json, null, 2));
})();
