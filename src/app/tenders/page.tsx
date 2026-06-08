"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";

interface TenderItem {
  id: string;
  title: string;
  reference: string;
  status: string;
  submission_deadline: string | null;
  estimated_value: string | null;
}

const sampleTenders: TenderItem[] = [
  {
    id: "sample-1",
    title: "Regional Rail Maintenance Program",
    reference: "RRMP-2026-09",
    status: "Open",
    submission_deadline: "2026-09-30",
    estimated_value: "$2.4M",
  },
  {
    id: "sample-2",
    title: "Bridge Rehabilitation Framework",
    reference: "BRF-2026-06",
    status: "Draft",
    submission_deadline: "2026-10-15",
    estimated_value: "$3.1M",
  },
];

export default function TendersPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [deadline, setDeadline] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("Open");
  const [tenders, setTenders] = useState<TenderItem[]>(sampleTenders);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadTenders = async () => {
      if (!isSupabaseConfigured) {
        setMessage("Supabase is not configured. Displaying sample tenders.");
        return;
      }
      try {
        const client = supabase;
        if (!client) {
          setMessage("Supabase client is unavailable.");
          return;
        }

        const { data, error } = await client
          .from("tenders")
          .select("id,title,reference,status,submission_deadline,estimated_value")
          .order("created_at", { ascending: false });

        if (error) {
          setMessage("Unable to load tenders from Supabase.");
          return;
        }

        if (data) {
          setTenders(
            data.map((item) => ({
              id: item.id,
              title: item.title,
              reference: item.reference ?? "",
              status: item.status ?? "Open",
              submission_deadline: item.submission_deadline ?? "TBD",
              estimated_value: item.estimated_value ?? "TBD",
            }))
          );
        }
      } catch (error) {
        setMessage("Tender list failed to load.");
      }
    };

    loadTenders();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setAnalysisMessage(null);

    if (!title || !reference || !file) {
      setMessage("Please complete the tender title, reference, and PDF file.");
      return;
    }

    setLoading(true);
    if (!isSupabaseConfigured) {
      setTenders((current) => [
        {
          id: `local-${Date.now()}`,
          title,
          reference,
          status,
          submission_deadline: deadline || "TBD",
          estimated_value: estimatedValue || "TBD",
        },
        ...current,
      ]);
      setMessage("Tender stored locally. Configure Supabase to persist uploads.");
      setLoading(false);
      return;
    }

    const path = `tenders/${Date.now()}-${file.name}`;
    try {
      const client = supabase;
      if (!client) {
        throw new Error("Supabase client is unavailable.");
      }

      const { error: uploadError } = await client.storage.from("tenders").upload(path, file, {
        upsert: true,
      });
      if (uploadError) {
        throw uploadError;
      }

      const publicUrlData = client.storage.from("tenders").getPublicUrl(path);
      const pdfUrl = publicUrlData.data.publicUrl;
      const { data: insertData, error: insertError } = await client.from("tenders").insert([
        {
          title,
          reference,
          submission_deadline: deadline || null,
          estimated_value: estimatedValue,
          status,
          pdf_url: pdfUrl,
        },
      ]).select("id");

      if (insertError || !insertData?.[0]?.id) {
        throw insertError || new Error("Tender insert failed.");
      }

      const tenderId = insertData[0].id;
      setAnalysisMessage("Tender uploaded. Running analysis...");
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenderId }),
      });

      if (!response.ok) {
        setMessage("Tender uploaded, but analysis failed. You can retry from tender details.");
        router.push(`/tenders/${tenderId}`);
        return;
      }

      setAnalysisMessage("Analysis complete. Redirecting to results...");
      router.push(`/tenders/${tenderId}`);
    } catch (error) {
      setMessage("Tender upload failed. Ensure the Supabase bucket 'tenders' exists.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Tender upload</CardTitle>
              <CardDescription>Submit PDFs, save metadata, and trigger bid readiness analysis.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Tender title"
                aria-label="Tender title"
                required
              />
              <Input
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="Reference number"
                aria-label="Reference number"
                required
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  aria-label="Submission deadline"
                />
                <Input
                  value={estimatedValue}
                  onChange={(event) => setEstimatedValue(event.target.value)}
                  placeholder="Estimated value"
                  aria-label="Estimated value"
                />
              </div>
              <label className="block text-sm font-medium text-slate-700">
                Status
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="mt-2 block w-full rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  <option>Open</option>
                  <option>Draft</option>
                  <option>Closed</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Tender PDF
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="mt-2 block w-full text-sm text-slate-700"
                  required
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? "Uploading tender..." : "Upload tender"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setTitle("");
                    setReference("");
                    setDeadline("");
                    setEstimatedValue("");
                    setFile(null);
                    setStatus("Open");
                  }}
                >
                  Reset
                </Button>
              </div>
              {message ? <p className="text-sm text-slate-600">{message}</p> : null}
              {analysisMessage ? <p className="text-sm text-slate-600">{analysisMessage}</p> : null}
            </form>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent tender records</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {tenders.map((tender) => (
                <Link
                  key={tender.id}
                  href={`/tenders/${tender.id}`}
                  className="block rounded-3xl border border-slate-200 bg-slate-50 p-5 transition hover:border-slate-300"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-950">{tender.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{tender.reference}</p>
                    </div>
                    <Badge>{tender.status}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">Deadline: {tender.submission_deadline}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tender history</CardTitle>
            <CardDescription>View the full timeline of submissions, reviews, and updates.</CardDescription>
          </CardHeader>
          <div className="space-y-4">
            <Link href="/tenders/history">
              <Button className="w-full" variant="outline">
                View tender history
              </Button>
            </Link>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm text-slate-700">
                Upload PDFs and save tender metadata in one place, then review historical activity and bid readiness analysis.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
