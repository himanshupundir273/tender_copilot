import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";

interface TenderRecord {
  id: string;
  title: string;
  reference: string;
  summary: string | null;
  status: string;
  submission_deadline: string | null;
  estimated_value: string | null;
  pdf_url: string | null;
}

interface AnalysisRecord {
  summary: string | null;
  eligibility: string | null;
  technical_analysis: string | null;
  commercial_analysis: string | null;
  gap_analysis: string[] | null;
  missing_documents: string[] | null;
  risk_analysis: string[] | null;
  compliance_matrix: { requirement: string; status: string }[] | null;
  qualification_status: string | null;
  expected_bid_range: { low?: number; high?: number } | null;
  bid_readiness_score: number | null;
  win_probability: number | null;
}

const sampleTender: TenderRecord = {
  id: "sample-1",
  title: "Regional Rail Maintenance Program",
  reference: "RRMP-2026-09",
  summary:
    "An opportunity to provide maintenance, track upgrades, and safety system improvements for the regional rail network.",
  status: "Open",
  submission_deadline: "2026-09-30",
  estimated_value: "$2.4M",
  pdf_url: null,
};

const sampleAnalysis: AnalysisRecord = {
  summary: "Preliminary analysis indicates strong technical alignment, but compliance gaps remain in safety subtasks.",
  eligibility: "Mostly eligible with a requirement to validate certifications and partner selection.",
  technical_analysis: "Technical capability fits the scope. Update the signalling compliance plan and mobilization schedule.",
  commercial_analysis: "Bid range is competitive, but the cost breakdown must reflect local labour and materials.",
  gap_analysis: [
    "Need supplier warranty evidence",
    "Missing railway standards checklist",
    "Site mobilization plan needs refinement",
  ],
  missing_documents: ["Quality management manual", "Site health and safety plan"],
  risk_analysis: [
    "Tight submission window",
    "Integration with existing railway signalling",
    "Project value requires strong financial proof",
  ],
  compliance_matrix: [
    { requirement: "Technical submittals", status: "Complete" },
    { requirement: "Cost breakdown", status: "Partial" },
    { requirement: "Quality plan", status: "Complete" },
    { requirement: "Safety procedures", status: "Pending" },
  ],
  qualification_status: "Qualified with conditions",
  expected_bid_range: { low: 1800000, high: 2400000 },
  bid_readiness_score: 78,
  win_probability: 62,
};

function calculateReadiness(status: string, deadline: string | null) {
  const base = status === "Draft" ? 60 : 80;
  if (!deadline) {
    return base;
  }
  const target = new Date(deadline).getTime();
  const diff = Math.floor((target - Date.now()) / 86400000);
  if (diff < 0) {
    return 40;
  }
  return Math.max(45, Math.min(98, base + Math.max(0, 15 - diff)));
}

export default async function TenderDetailPage({ params }: { params: { id: string } }) {
  let tender: TenderRecord = sampleTender;
  let analysis: AnalysisRecord = sampleAnalysis;

  if (isSupabaseConfigured) {
    const client = supabase;
    if (client) {
      const tenderPromise = client
        .from("tenders")
        .select("id,title,reference,summary,status,submission_deadline,estimated_value,pdf_url")
        .eq("id", params.id)
        .single();
      const analysisPromise = client
        .from("analyses")
        .select(
          "summary,eligibility,technical_analysis,commercial_analysis,gap_analysis,missing_documents,risk_analysis,compliance_matrix,qualification_status,expected_bid_range,bid_readiness_score,win_probability"
        )
        .eq("tender_id", params.id)
        .single();
      const [{ data: tenderData }, { data: analysisData }] = await Promise.all([tenderPromise, analysisPromise]);

      if (tenderData) {
        tender = {
          id: tenderData.id,
          title: tenderData.title,
          reference: tenderData.reference ?? "",
          summary: tenderData.summary ?? sampleTender.summary,
          status: tenderData.status ?? "Open",
          submission_deadline: tenderData.submission_deadline ?? "TBD",
          estimated_value: tenderData.estimated_value ?? "TBD",
          pdf_url: tenderData.pdf_url ?? null,
        };
      }

      if (analysisData) {
        analysis = {
          summary: analysisData.summary ?? sampleAnalysis.summary,
          eligibility: analysisData.eligibility ?? sampleAnalysis.eligibility,
          technical_analysis: analysisData.technical_analysis ?? sampleAnalysis.technical_analysis,
          commercial_analysis: analysisData.commercial_analysis ?? sampleAnalysis.commercial_analysis,
          gap_analysis: analysisData.gap_analysis ?? sampleAnalysis.gap_analysis,
          missing_documents: analysisData.missing_documents ?? sampleAnalysis.missing_documents,
          risk_analysis: analysisData.risk_analysis ?? sampleAnalysis.risk_analysis,
          compliance_matrix: analysisData.compliance_matrix ?? sampleAnalysis.compliance_matrix,
          qualification_status: analysisData.qualification_status ?? sampleAnalysis.qualification_status,
          expected_bid_range: analysisData.expected_bid_range ?? sampleAnalysis.expected_bid_range,
          bid_readiness_score: analysisData.bid_readiness_score ?? sampleAnalysis.bid_readiness_score,
          win_probability: analysisData.win_probability ?? sampleAnalysis.win_probability,
        };
      }
    }
  }

  const readinessScore = calculateReadiness(tender.status, tender.submission_deadline);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.3em] text-slate-500">Tender details</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">{tender.title}</h1>
            <p className="mt-2 text-sm text-slate-600">Reference: {tender.reference}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Badge>{tender.status}</Badge>
            <Badge variant="success">Readiness {readinessScore}%</Badge>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Tender summary</CardTitle>
                <CardDescription>Quick overview of the bid opportunity and submission criteria.</CardDescription>
              </CardHeader>
              <p className="text-sm leading-7 text-slate-700">{analysis.summary}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl bg-slate-50 p-5">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Deadline</p>
                  <p className="mt-3 font-semibold text-slate-950">{tender.submission_deadline}</p>
                </div>
                <div className="rounded-3xl bg-slate-50 p-5">
                  <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Estimated value</p>
                  <p className="mt-3 font-semibold text-slate-950">{tender.estimated_value}</p>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Eligibility checker</CardTitle>
                <CardDescription>Review whether the tender meets your company capabilities and compliance needs.</CardDescription>
              </CardHeader>
              <p className="text-sm text-slate-700">{analysis.eligibility}</p>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Technical review</CardTitle>
                <CardDescription>Potential technical issues and opportunities to close gaps.</CardDescription>
              </CardHeader>
              <p className="text-sm text-slate-700">{analysis.technical_analysis}</p>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Commercial review</CardTitle>
                <CardDescription>Budgeting, bid range, and competitive positioning.</CardDescription>
              </CardHeader>
              <p className="text-sm text-slate-700">{analysis.commercial_analysis}</p>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Compliance matrix</CardTitle>
              </CardHeader>
              <div className="space-y-3 text-sm">
                {analysis.compliance_matrix?.map((item) => (
                  <div
                    key={item.requirement}
                    className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <span>{item.requirement}</span>
                    <Badge
                      variant={
                        item.status === "Complete"
                          ? "success"
                          : item.status === "Pending"
                          ? "warning"
                          : "default"
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Gap analysis</CardTitle>
              </CardHeader>
              <ul className="space-y-3 text-sm text-slate-700">
                {analysis.gap_analysis?.map((gap) => (
                  <li key={gap}>• {gap}</li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Missing documents</CardTitle>
              </CardHeader>
              <ul className="space-y-3 text-sm text-slate-700">
                {analysis.missing_documents?.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Original tender PDF</CardTitle>
              </CardHeader>
              {tender.pdf_url ? (
                <Link href={tender.pdf_url} target="_blank" className="text-sm font-medium text-blue-600 hover:underline">
                  Open tender PDF
                </Link>
              ) : (
                <p className="text-sm text-slate-600">No PDF available for this tender record.</p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
