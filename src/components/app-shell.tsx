"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/documents", label: "Documents" },
  { href: "/tenders", label: "Tenders" },
  { href: "/competitors", label: "Competitors" },
  { href: "/generated", label: "Generated" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSessionEmail(null);
      return;
    }

    const loadSession = async () => {
      const client = supabase;
      if (!client) {
        setSessionEmail(null);
        return;
      }
      const session = await client.auth.getSession();
      setSessionEmail(session.data.session?.user.email ?? null);
    };

    loadSession();
    const client = supabase;
    if (!client) {
      return;
    }
    const { data: listener } = client.auth.onAuthStateChange((_, session) => {
      setSessionEmail(session?.user.email ?? null);
    });
    return () => listener?.subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    if (!supabase) {
      setSessionEmail(null);
      return;
    }
    await supabase.auth.signOut();
    setSessionEmail(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4">
          <div>
            <Link href="/dashboard" className="text-lg font-semibold text-slate-950">
              TenderCopilot
            </Link>
            <p className="text-sm text-slate-500">Single-user tender intelligence workspace.</p>
          </div>
          <div className="flex items-center gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  pathname === item.href
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {sessionEmail ? (
              <div className="flex items-center gap-2">
                <Badge>{sessionEmail}</Badge>
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  Sign out
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button variant="secondary" size="sm">
                  Sign in
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
      <footer className="border-t border-slate-200 bg-white/80 py-6 text-center text-sm text-slate-500">
        {isSupabaseConfigured ? (
          <span>Connected to Supabase backend.</span>
        ) : (
          <span>Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.</span>
        )}
      </footer>
    </div>
  );
}
