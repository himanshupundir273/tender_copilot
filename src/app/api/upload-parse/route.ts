import { NextResponse } from "next/server";
import { extractTextFromPdfBuffer, extractRequirementsFromText } from "@/lib/pdf-parser";
import { supabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { generateTenderAnalysis } from "@/lib/analysis";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const pdfUrl = body?.pdfUrl;
  const meta = body?.meta ?? {};

  if (!pdfUrl || typeof pdfUrl !== "string") {
    return NextResponse.json({ error: "Missing pdfUrl" }, { status: 400 });
  }

  try {
    const res = await fetch(pdfUrl);
    if (!res.ok) return NextResponse.json({ error: "Failed to fetch PDF" }, { status: res.status });
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const text = await extractTextFromPdfBuffer(buffer);
    const parsed = extractRequirementsFromText(text);

    const tenderRecord: any = {
      pdf_url: pdfUrl,
      summary: (text || "").slice(0, 2000),
      metadata: meta,
      parsed_requirements: parsed,
      created_at: new Date().toISOString(),
    };

    // If Supabase configured (or mock available), store PDF in storage and insert tender row
    if (supabaseServerClient) {
      const id = String(Date.now());
      const path = `tenders/${id}.pdf`;
      const upload = await supabaseServerClient.storage.from('tenders').upload(path, buffer, { contentType: 'application/pdf', upsert: false });
      if (!upload.error) {
        const { data: urlData } = supabaseServerClient.storage.from('tenders').getPublicUrl(path);
        tenderRecord.pdf_url = urlData?.publicUrl ?? pdfUrl;
      }

      const { data, error } = await supabaseServerClient.from('tenders').insert([tenderRecord]).select().single();
      if (!error && data) {
        tenderRecord.id = data.id;
      }

      const analysis = generateTenderAnalysis(tenderRecord, [], [], []);
      await supabaseServerClient.from('analyses').insert([{ tender_id: tenderRecord.id ?? null, summary: analysis.summary, eligibility: analysis.eligibility, technical_analysis: analysis.technicalAnalysis, commercial_analysis: analysis.commercialAnalysis, gap_analysis: analysis.gapAnalysis, risk_analysis: analysis.riskAnalysis, missing_documents: analysis.missingDocuments, compliance_matrix: analysis.complianceMatrix, bid_readiness_score: analysis.bidReadinessScore, qualification_status: analysis.qualificationStatus, expected_bid_range: analysis.expectedBidRange, win_probability: analysis.winProbability }]);

      return NextResponse.json({ tender: tenderRecord, stored: true });
    }

    // Fallback: return parsed tender and analysis without persistence
    const analysis = generateTenderAnalysis(tenderRecord as any, [], [], []);
    return NextResponse.json({ tender: tenderRecord, analysis });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
