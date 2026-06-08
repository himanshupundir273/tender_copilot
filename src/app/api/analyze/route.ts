import { NextResponse } from "next/server";
import { supabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";
import { generateTenderAnalysis } from "@/lib/analysis";
import { extractTextFromPdfBuffer, extractRequirementsFromText } from "@/lib/pdf-parser";

export async function POST(request: Request) {
  const body = await request.json();
  const tenderId = body?.tenderId;

  if (!tenderId || typeof tenderId !== "string") {
    return NextResponse.json({ error: "Missing tenderId." }, { status: 400 });
  }

  if (!supabaseServerClient) {
    return NextResponse.json({ error: "Supabase server client is unavailable." }, { status: 500 });
  }

  const { data: tender, error: tenderError } = await supabaseServerClient
    .from("tenders")
    .select("*")
    .eq("id", tenderId)
    .single();

  if (tenderError || !tender) {
    return NextResponse.json({ error: "Tender not found." }, { status: 404 });
  }

  const [{ data: documents }, { data: pricingData }, { data: historicalTenders }] = await Promise.all([
    supabaseServerClient.from("documents").select("id,category,name,description,metadata"),
    supabaseServerClient.from("market_pricings").select("id,category,range_low,range_high,confidence,notes"),
    supabaseServerClient.from("historical_tenders").select("id,tender_reference,outcome,bid_value,estimated_value,competitor_name"),
  ]);

  // If tender has a PDF URL, attempt to fetch and extract text/requirements
  let parsedRequirements = null;
  if (tender?.pdf_url) {
    try {
      const res = await fetch(tender.pdf_url);
      if (res.ok) {
        const arrayBuffer = await res.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const text = await extractTextFromPdfBuffer(buffer);
        parsedRequirements = extractRequirementsFromText(text);
        // If tender.summary is empty, populate with extracted intro
        if (!tender.summary || tender.summary.length < 50) {
          tender.summary = (text || "").slice(0, 1000);
        }
      }
    } catch (err) {
      // non-fatal: continue without parsed PDF
    }
  }

  const analysis = generateTenderAnalysis(
    tender,
    documents ?? [],
    pricingData ?? [],
    historicalTenders ?? []
  );

  // Attach parsedRequirements (not persisted separately)
  // Merge parsed requirements into analysis for richer response
  const fullAnalysis = {
    ...analysis,
    parsed_requirements: parsedRequirements,
  };

  const { data: analysisRecord, error: analysisError } = await supabaseServerClient
    .from("analyses")
    .upsert([
      {
        tender_id: tenderId,
        summary: analysis.summary,
        eligibility: analysis.eligibility,
        technical_analysis: analysis.technicalAnalysis,
        commercial_analysis: analysis.commercialAnalysis,
        gap_analysis: analysis.gapAnalysis,
        risk_analysis: analysis.riskAnalysis,
        missing_documents: analysis.missingDocuments,
        compliance_matrix: analysis.complianceMatrix,
        bid_readiness_score: analysis.bidReadinessScore,
        qualification_status: analysis.qualificationStatus,
        expected_bid_range: analysis.expectedBidRange,
        win_probability: analysis.winProbability,
      },
    ], { onConflict: "tender_id" })
    .select()
    .single();

  await supabaseServerClient.from("tender_histories").insert([
    {
      tender_id: tenderId,
      event: "Analysis generated",
      details: "Tender analysis engine completed a new assessment.",
    },
  ]);

  if (analysisError || !analysisRecord) {
    return NextResponse.json({ error: "Failed to save analysis." }, { status: 500 });
  }

  return NextResponse.json({ analysis: { ...analysisRecord, parsed_requirements: parsedRequirements } });
}
