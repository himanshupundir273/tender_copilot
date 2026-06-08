"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";

interface CompetitorRecord {
  id: string;
  name: string;
  sector: string;
  notes: string;
  created_at: string;
}

interface HistoricalTenderRecord {
  id: string;
  tender_reference: string;
  competitor_name: string;
  outcome: string;
  bid_value: string;
  estimated_value: string;
  notes: string;
  event_at: string;
}

interface MarketPricingRecord {
  id: string;
  category: string;
  range_low: number | null;
  range_high: number | null;
  confidence: number | null;
  notes: string;
}

const sampleCompetitor: CompetitorRecord = {
  id: "competitor-1",
  name: "BlueRail Partners",
  sector: "Rail Infrastructure",
  notes: "Known for maintenance and signalling packages.",
  created_at: "2026-05-20",
};

export default function CompetitorsPage() {
  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [notes, setNotes] = useState("");
  const [competitors, setCompetitors] = useState<CompetitorRecord[]>([sampleCompetitor]);
  const [history, setHistory] = useState<HistoricalTenderRecord[]>([]);
  const [marketPricing, setMarketPricing] = useState<MarketPricingRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadAll = async () => {
      if (!isSupabaseConfigured) {
        setMessage("Supabase is not configured. Showing sample competitor data.");
        setHistory([
          {
            id: "history-1",
            tender_reference: "RRMP-2026-09",
            competitor_name: "BlueRail Partners",
            outcome: "Shortlisted",
            bid_value: "$2.1M",
            estimated_value: "$2.4M",
            notes: "Strong bid, conservative price position.",
            event_at: "2026-05-22",
          },
        ]);
        setMarketPricing([
          {
            id: "market-1",
            category: "Railway Standards",
            range_low: 1500000,
            range_high: 2600000,
            confidence: 70,
            notes: "Typical regional rail tender range.",
          },
        ]);
        return;
      }

      try {
        const client = supabase;
        if (!client) {
          setMessage("Supabase client is unavailable.");
          return;
        }
        const [competitorResult, historyResult, marketResult] = await Promise.all([
          client.from("competitors").select("id,name,sector,notes,created_at").order("created_at", { ascending: false }),
          client.from("historical_tenders").select("id,tender_reference,competitor_name,outcome,bid_value,estimated_value,notes,event_at").order("event_at", { ascending: false }),
          client.from("market_pricings").select("id,category,range_low,range_high,confidence,notes").order("category", { ascending: true }),
        ]);

        if (competitorResult.data) {
          setCompetitors(
            competitorResult.data.map((item) => ({
              id: item.id,
              name: item.name,
              sector: item.sector,
              notes: item.notes ?? "",
              created_at: new Date(item.created_at).toISOString().split("T")[0],
            }))
          );
        }
        if (historyResult.data) {
          setHistory(
            historyResult.data.map((item) => ({
              id: item.id,
              tender_reference: item.tender_reference ?? "",
              competitor_name: item.competitor_name ?? "",
              outcome: item.outcome ?? "",
              bid_value: item.bid_value ?? "",
              estimated_value: item.estimated_value ?? "",
              notes: item.notes ?? "",
              event_at: new Date(item.event_at).toISOString().split("T")[0],
            }))
          );
        }
        if (marketResult.data) {
          setMarketPricing(
            marketResult.data.map((item) => ({
              id: item.id,
              category: item.category,
              range_low: item.range_low,
              range_high: item.range_high,
              confidence: item.confidence,
              notes: item.notes ?? "",
            }))
          );
        }
      } catch (error) {
        setMessage("Unable to load competitor intelligence data.");
      }
    };

    loadAll();
  }, []);

  const handleAddCompetitor = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name || !sector) {
      setMessage("Please enter both competitor name and sector.");
      return;
    }
    setLoading(true);
    if (!isSupabaseConfigured) {
      setCompetitors((current) => [
        {
          id: `local-${Date.now()}`,
          name,
          sector,
          notes,
          created_at: new Date().toISOString().split("T")[0],
        },
        ...current,
      ]);
      setMessage("Added locally. Configure Supabase to persist competitor data.");
      setName("");
      setSector("");
      setNotes("");
      setLoading(false);
      return;
    }
    try {
      const client = supabase;
      if (!client) {
        throw new Error("Supabase client is unavailable.");
      }
      const { error } = await client.from("competitors").insert([
        { name, sector, notes },
      ]);
      if (error) throw error;
      setCompetitors((current) => [
        {
          id: `${Date.now()}`,
          name,
          sector,
          notes,
          created_at: new Date().toISOString().split("T")[0],
        },
        ...current,
      ]);
      setName("");
      setSector("");
      setNotes("");
      setMessage("Competitor added successfully.");
    } catch (error) {
      setMessage("Unable to add competitor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Competitor intelligence</CardTitle>
            <CardDescription>
              Maintain a competitor database, historical tender outcomes, and market pricing signals.
            </CardDescription>
          </CardHeader>
          {message ? <p className="text-sm text-slate-600">{message}</p> : null}
        </Card>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <CardHeader>
              <CardTitle>Add competitor</CardTitle>
            </CardHeader>
            <form onSubmit={handleAddCompetitor} className="space-y-4">
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Competitor name" required />
              <Input value={sector} onChange={(event) => setSector(event.target.value)} placeholder="Sector or expertise" required />
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes or patterns" />
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : "Add competitor"}
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Market pricing</CardTitle>
            </CardHeader>
            <div className="space-y-3">
              {marketPricing.map((item) => (
                <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-950">{item.category}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {item.range_low ? `$${item.range_low.toLocaleString()}` : "N/A"} - {item.range_high ? `$${item.range_high.toLocaleString()}` : "N/A"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Confidence: {item.confidence ?? 0}%</p>
                  <p className="mt-2 text-sm text-slate-600">{item.notes}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Competitor database</CardTitle>
          </CardHeader>
          <div className="grid gap-4">
            {competitors.map((competitor) => (
              <div key={competitor.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950">{competitor.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{competitor.sector}</p>
                  </div>
                  <Badge>{competitor.created_at}</Badge>
                </div>
                <p className="mt-3 text-sm text-slate-600">{competitor.notes}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historical tender outcomes</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            {history.map((item) => (
              <div key={item.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950">{item.tender_reference}</p>
                    <p className="mt-1 text-sm text-slate-500">Competitor: {item.competitor_name}</p>
                  </div>
                  <Badge>{item.outcome}</Badge>
                </div>
                <p className="mt-3 text-sm text-slate-600">Bid: {item.bid_value} • Estimate: {item.estimated_value}</p>
                <p className="mt-2 text-sm text-slate-600">{item.notes}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
