"use client";

import { useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setLoading(true);

    if (!isSupabaseConfigured || !supabase) {
      setMessage("Supabase is not configured yet. Fill in environment variables.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Check your inbox for a sign-in link.");
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm shadow-slate-200/40">
      <div className="mb-6 space-y-2">
        <h1 className="text-3xl font-semibold text-slate-950">Sign in to TenderCopilot</h1>
        <p className="text-sm text-slate-600">
          Use your email to authenticate for your personal tender workspace.
        </p>
      </div>
      {!isSupabaseConfigured && (
        <Badge variant="warning" className="mb-4 block">
          Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
        </Badge>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Email address
          <Input
            className="mt-2"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send sign-in link"}
          </Button>
          <Button variant="ghost" onClick={() => setEmail("")}>
            Reset
          </Button>
        </div>
      </form>
      {message ? <p className="mt-4 text-sm text-slate-700">{message}</p> : null}
    </div>
  );
}
