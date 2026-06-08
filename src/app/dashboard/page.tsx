"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";

interface TenderSummary {
  id: string;
  title: string;
  status: string;
  submission_deadline: string | null;
  estimated_value: string | null;
}

interface DocumentSummary {
  id: string;
  name: string;
  category: string;
  uploaded_at: string;
}

const sampleTenders: TenderSummary[] = [
  {
    id: "example-1",
    title: "Regional Railway Maintenance Tender",
    status: "Open",
    submission_deadline: "2026-09-14",
    estimated_value: "$1.8M",
  },
  {
    id: "example-2",
    title: "Signal Upgrade Bid",
    status: "Draft",
    submission_deadline: "2026-10-03",
    estimated_value: "$950K",
  },
];

const sampleDocuments: DocumentSummary[] = [
  {
    id: "doc-1",
    name: "Company Profile 2026.pdf",
    category: "Company Profile",
    uploaded_at: "2026-05-28",
  },
  {
    id: "doc-2",
    name: "Safety Certification.pdf",
    category: "Certifications",
    uploaded_at: "2026-05-19",
  },
];

export default function DashboardPage() {
  const [sessionReady, setSessionReady] = useState<boolean | null>(null);
  const [tenders, setTenders] = useState<TenderSummary[]>(sampleTenders);
  const [documents, setDocuments] = useState<DocumentSummary[]>(sampleDocuments);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSessionReady(false);
      setMessage("Supabase is not configured. Using sample dashboard content.");
      return;
    }

    const load = async () => {
      const client = supabase;
      if (!client) {
        setSessionReady(false);
        return;
      }

      const session = await client.auth.getSession();
      setSessionReady(Boolean(session.data.session));

      if (!session.data.session) {
        return;
      }

      try {
        const client = supabase;
        if (!client) {
          setMessage("Supabase client is unavailable.");
          return;
        }

        const [{ data: tenderData }, { data: docData }] = await Promise.all([
          client
            .from("tenders")
            .select("id,title,status,submission_deadline,estimated_value")
            .order("created_at", { ascending: false })
            .limit(5),
          client
            .from("documents")
            .select("id,name,category,uploaded_at")
            .order("uploaded_at", { ascending: false })
            .limit(5),
        ]);

        if (tenderData) {
          setTenders(
            tenderData.map((item) => ({
              id: item.id,
              title: item.title,
              status: item.status ?? "Unknown",
              submission_deadline: item.submission_deadline ?? "TBD",
              estimated_value: item.estimated_value ?? "TBD",
            }))
          );
        }

        if (docData) {
          setDocuments(
            docData.map((item) => ({
              id: item.id,
              name: item.name,
              category: item.category,
              uploaded_at: new Date(item.uploaded_at).toISOString().split("T")[0],
            }))
          );
        }
      } catch (error) {
        setMessage("Unable to load Supabase dashboard content. Using sample values.");
      }
    };

    load();
  }, []);

  return (
    <AppShell>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dashboard</CardTitle>
              <CardDescription>
                Track your tender pipeline, document vault activity, and AI readiness at a glance.
              </CardDescription>
            </CardHeader>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl bg-slate-950 p-6 text-white">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-400">Active tenders</p>
                <p className="mt-4 text-4xl font-semibold">{tenders.length}</p>
              </div>
              <div className="rounded-3xl bg-slate-50 p-6">
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Vault documents</p>
                <p className="mt-4 text-4xl font-semibold">{documents.length}</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-900">Ready to bid?</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Our AI analysis engine gives you instant compliance and risk insights for every tender.
                </p>
              </div>
              <div className="rounded-3xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-900">Next step</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Upload documents, review tender requirements, and prepare generated bid sheets.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Latest tenders</CardTitle>
              <CardDescription>
                View the most recent tenders you've added or manage them from the Tender upload page.
              </CardDescription>
            </CardHeader>
            <div className="space-y-3">
              {tenders.map((item) => (
                <div
                  key={item.id}
                  className="rounded-3xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{item.title}</p>
                      <p className="text-sm text-slate-500">Submission: {item.submission_deadline}</p>
                    </div>
                    <Badge variant={item.status === "Open" ? "success" : item.status === "Draft" ? "warning" : "default"}>
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">Estimated: {item.estimated_value}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              <Link href="/documents">
                <Button className="w-full" variant="outline">
                  Open document vault
                </Button>
              </Link>
              <Link href="/tenders">
                <Button className="w-full">Upload a tender</Button>
              </Link>
              <Link href="/generated">
                <Button className="w-full" variant="secondary">
                  Generate bid documents
                </Button>
              </Link>
            </div>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Latest documents</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {documents.map((item) => (
                <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-950">{item.name}</p>
                  <p className="mt-1 text-sm text-slate-500">{item.category}</p>
                  <p className="mt-2 text-sm text-slate-500">Uploaded {item.uploaded_at}</p>
                </div>
              ))}
            </div>
          </Card>
          {message ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{message}</div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
