import { NextResponse } from "next/server";
import { extractTextFromPdfBuffer, extractRequirementsFromText } from "@/lib/pdf-parser";
import { generateTenderAnalysis } from "@/lib/analysis";
import fs from "fs/promises";
import path from "path";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const pdfUrl = body?.pdfUrl;
    const meta = body?.meta ?? {};
    if (!pdfUrl || typeof pdfUrl !== "string") {
      return NextResponse.json({ error: "Missing pdfUrl" }, { status: 400 });
    }

    const res = await fetch(pdfUrl);
    if (!res.ok) return NextResponse.json({ error: "Failed to fetch PDF" }, { status: res.status });
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // extract text and requirements
    const text = await extractTextFromPdfBuffer(buffer);
    const parsed = extractRequirementsFromText(text);

    // simple local persistence
    const id = String(Date.now());
    const base = path.join(process.cwd(), "data");
    const tendersDir = path.join(base, "tenders");
    const analysesDir = path.join(base, "analyses");
    await fs.mkdir(tendersDir, { recursive: true });
    await fs.mkdir(analysesDir, { recursive: true });

    const pdfPath = path.join(tendersDir, `${id}.pdf`);
    const tenderRecord = {
      id,
      pdf_url: pdfUrl,
      summary: (text || "").slice(0, 2000),
      metadata: meta,
      parsed_requirements: parsed,
      created_at: new Date().toISOString(),
    };

    await fs.writeFile(pdfPath, buffer);
    await fs.writeFile(path.join(tendersDir, `${id}.json`), JSON.stringify(tenderRecord, null, 2));

    // load local documents/pricing/historical if present
    let documents = [] as any[];
    let pricingData = [] as any[];
    let historicalTenders = [] as any[];
    try {
      const docs = await fs.readFile(path.join(base, "documents.json"), "utf-8");
      documents = JSON.parse(docs);
    } catch (e) {}
    try {
      const pricing = await fs.readFile(path.join(base, "market_pricings.json"), "utf-8");
      pricingData = JSON.parse(pricing);
    } catch (e) {}
    try {
      const hist = await fs.readFile(path.join(base, "historical_tenders.json"), "utf-8");
      historicalTenders = JSON.parse(hist);
    } catch (e) {}

    const analysis = generateTenderAnalysis(tenderRecord as any, documents, pricingData, historicalTenders);
    const analysisRecord = { id, tender_id: id, created_at: new Date().toISOString(), ...analysis };
    await fs.writeFile(path.join(analysesDir, `${id}.json`), JSON.stringify(analysisRecord, null, 2));

    return NextResponse.json({ tender: tenderRecord, analysis: analysisRecord });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
