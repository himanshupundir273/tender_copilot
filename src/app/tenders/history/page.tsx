"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";

interface HistoryItem {
  id: string;
  tender_id: string;
  event: string;
  details: string;
  event_at: string;
}

const sampleHistory: HistoryItem[] = [
  {
    id: "history-1",
    tender_id: "sample-1",
    event: "Tender uploaded",
    details: "PDF and metadata were added to the bid workspace.",
    event_at: "2026-06-01",
  },
  {
    id: "history-2",
    tender_id: "sample-1",
    event: "Compliance review",
    details: "Initial compliance checklist identified missing safety documentation.",
    event_at: "2026-06-02",
  },
  {
    id: "history-3",
    tender_id: "sample-2",
    event: "Document vault updated",
    details: "Financial statement and certifications were uploaded.",
    event_at: "2026-06-04",
  },
];

export default function TenderHistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>(sampleHistory);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadHistory = async () => {
      if (!isSupabaseConfigured) {
        setMessage("Supabase is not configured. Showing sample history.");
        return;
      }

      try {
        const client = supabase;
        if (!client) {
          setMessage("Supabase client is unavailable.");
          return;
        }

        const { data, error } = await client
          .from("tender_histories")
          .select("id,tender_id,event,details,event_at")
          .order("event_at", { ascending: false })
          .limit(20);

        if (error) {
          setMessage("Unable to load tender history from Supabase.");
          return;
        }

        if (data) {
          setHistory(
            data.map((item) => ({
              id: item.id,
              tender_id: item.tender_id,
              event: item.event,
              details: item.details,
              event_at: new Date(item.event_at).toISOString().split("T")[0],
            }))
          );
        }
      } catch (error) {
        setMessage("Tender history load failed.");
      }
    };

    loadHistory();
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Tender history</CardTitle>
            <CardDescription>
              Review timeline events, document updates, and compliance checkpoints for your bids.
            </CardDescription>
          </CardHeader>
          {message ? (
            <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              {message}
            </div>
          ) : null}
          <div className="space-y-4">
            {history.map((item) => (
              <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950">{item.event}</p>
                    <p className="mt-1 text-sm text-slate-500">{item.details}</p>
                  </div>
                  <div className="text-right">
                    <Badge>{item.event_at}</Badge>
                    <p className="text-xs text-slate-500">Tender {item.tender_id}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
