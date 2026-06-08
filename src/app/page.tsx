import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function Home() {
  return (
    <AppShell>
      <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-12 shadow-sm shadow-slate-200/40">
          <Badge className="mb-4">Personal Tender Workspace</Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            TenderCopilot helps you organize documents, upload tenders, and analyze bids faster.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            Store your company profile, product catalogs, certifications, and past work orders alongside tender intelligence and AI-powered bid readiness insights.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/dashboard">
              <Button>Go to dashboard</Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary">Sign in</Button>
            </Link>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-slate-200 bg-slate-950/95 p-8 text-white shadow-sm shadow-slate-900/10">
            <h2 className="text-2xl font-semibold">Phase 1–5 MVP</h2>
            <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-300">
              <li>• Supabase authentication and dashboard</li>
              <li>• Document vault with category folders</li>
              <li>• Tender upload, detail, and history views</li>
              <li>• AI-style summary, compliance, gap, and risk insights</li>
              <li>• Generated bid documents and checklists</li>
            </ul>
          </div>
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm shadow-slate-200/40">
            <h3 className="text-xl font-semibold text-slate-950">Ready for your first tender?</h3>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Create your first tender upload or explore the document vault to keep bid-ready files organized.
            </p>
            <div className="mt-6 space-y-3 text-sm text-slate-500">
              <p>Folders include:</p>
              <ul className="list-disc pl-5">
                <li>Company Profile</li>
                <li>Financials</li>
                <li>Certifications</li>
                <li>Product Catalogs</li>
                <li>Tender Reviews</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
