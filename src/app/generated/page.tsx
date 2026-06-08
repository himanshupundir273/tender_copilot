import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const docs = [
  {
    title: "Compliance sheet",
    description: "Summarizes regulatory requirements and identifies the documents needed for a compliant bid.",
  },
  {
    title: "Cover letter",
    description: "Prepares a professional cover letter tailored to the tender scope and company strengths.",
  },
  {
    title: "Bid checklist",
    description: "Provides a readiness checklist to ensure every evaluation criterion is addressed.",
  },
  {
    title: "Undertakings",
    description: "Drafts the formal undertakings required for the tender submission package.",
  },
];

export default function GeneratedPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Generated documents</CardTitle>
            <CardDescription>
              Create tender-ready documents and checklists from the bid requirements in one workspace.
            </CardDescription>
          </CardHeader>
          <div className="grid gap-4 md:grid-cols-2">
            {docs.map((doc) => (
              <div key={doc.title} className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="text-lg font-semibold text-slate-950">{doc.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{doc.description}</p>
                <div className="mt-5">
                  <Button variant="secondary">Generate {doc.title}</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Document generation engine</CardTitle>
            <CardDescription>
              Each generated document is based on your tender details, compliance matrix, and bid readiness assessment.
            </CardDescription>
          </CardHeader>
          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            <p>
              As you upload tenders and manage documents, TenderCopilot prepares cover letters, compliance sheets, checklists, and undertakings in one place.
            </p>
            <p>
              When Supabase is connected, generated documents can be stored alongside your tender history for repeat bidding.
            </p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
