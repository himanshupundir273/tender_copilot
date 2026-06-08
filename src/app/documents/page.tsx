"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase, isSupabaseConfigured } from "@/lib/supabase-client";
import { DOCUMENT_CATEGORIES } from "@/lib/constants";

interface DocumentRecord {
  id: string;
  category: string;
  name: string;
  description: string;
  uploaded_at: string;
  file_url?: string;
}

const sampleDocuments: DocumentRecord[] = [
  {
    id: "doc-1",
    category: "Company Profile",
    name: "Company Qualifications",
    description: "Overview of certifications, team, and prior railway experience.",
    uploaded_at: "2026-05-28",
    file_url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
  },
];

export default function DocumentsPage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [docName, setDocName] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>(sampleDocuments);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<DocumentRecord | null>(sampleDocuments[0]);

  const filteredDocuments = useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase();
    return documents.filter((document) => {
      const categoryMatches = selectedCategory === "All" || document.category === selectedCategory;
      const searchMatches =
        document.name.toLowerCase().includes(normalizedSearch) ||
        document.description.toLowerCase().includes(normalizedSearch) ||
        document.category.toLowerCase().includes(normalizedSearch);
      return categoryMatches && searchMatches;
    });
  }, [documents, selectedCategory, searchTerm]);

  useEffect(() => {
    const loadDocuments = async () => {
      if (!isSupabaseConfigured) {
        setStatusMessage("Supabase not configured. Showing sample documents.");
        setSelectedDocument(sampleDocuments[0] || null);
        return;
      }
      try {
        const client = supabase;
        if (!client) {
          setStatusMessage("Supabase client is unavailable.");
          return;
        }

        const { data, error } = await client
          .from("documents")
          .select("id,category,name,description,uploaded_at,file_url")
          .order("uploaded_at", { ascending: false });

        if (error) {
          setStatusMessage("Unable to load documents from Supabase.");
          return;
        }

        if (data) {
          const mapped = data.map((item) => ({
            id: item.id,
            category: item.category,
            name: item.name,
            description: item.description ?? "",
            uploaded_at: new Date(item.uploaded_at).toISOString().split("T")[0],
            file_url: item.file_url ?? undefined,
          }));
          setDocuments(mapped);
          setSelectedDocument(mapped[0] ?? null);
        }
      } catch (error) {
        setStatusMessage("Document load failed. Showing sample content.");
      }
    };

    loadDocuments();
  }, []);

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!docName || !file) {
      setStatusMessage("Please provide a document name and file.");
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    if (!isSupabaseConfigured) {
      const localDoc = {
        id: `local-${Date.now()}`,
        category: selectedCategory === "All" ? DOCUMENT_CATEGORIES[0] : selectedCategory,
        name: docName,
        description,
        uploaded_at: new Date().toISOString().split("T")[0],
      };
      setDocuments((current) => [localDoc, ...current]);
      setSelectedDocument(localDoc);
      setStatusMessage("Document added locally. Configure Supabase to persist uploads.");
      setLoading(false);
      return;
    }

    const path = `${selectedCategory === "All" ? DOCUMENT_CATEGORIES[0] : selectedCategory}/${Date.now()}-${file.name}`;
    try {
      const client = supabase;
      if (!client) {
        throw new Error("Supabase client is unavailable.");
      }

      const { error: uploadError } = await client.storage.from("documents").upload(path, file, {
        upsert: true,
      });
      if (uploadError) {
        throw uploadError;
      }

      const publicUrlData = client.storage.from("documents").getPublicUrl(path);
      const publicUrl = publicUrlData.data.publicUrl;
      const { data: insertData, error: insertError } = await client.from("documents").insert([
        {
          category: selectedCategory === "All" ? DOCUMENT_CATEGORIES[0] : selectedCategory,
          name: docName,
          description,
          file_url: publicUrl,
        },
      ]).select("id,category,name,description,uploaded_at,file_url");

      if (insertError) {
        throw insertError;
      }

      const createdDocument = insertData?.[0];
      if (createdDocument) {
        setDocuments((current) => [createdDocument, ...current]);
        setSelectedDocument(createdDocument);
      }

      setDocName("");
      setDescription("");
      setFile(null);
      setStatusMessage("Document uploaded successfully.");
    } catch (error) {
      setStatusMessage("Failed to upload document. Ensure the Supabase bucket 'documents' exists.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Document vault</CardTitle>
            <CardDescription>
              Upload company documents and build a searchable tender knowledge base for analysis.
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Document search</CardTitle>
              </CardHeader>
              <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by title, description, or category"
                />
                <select
                  value={selectedCategory}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="All">All categories</option>
                  {DOCUMENT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Documents</CardTitle>
              </CardHeader>
              <div className="space-y-4">
                {filteredDocuments.length > 0 ? (
                  filteredDocuments.map((document) => (
                    <button
                      key={document.id}
                      type="button"
                      onClick={() => setSelectedDocument(document)}
                      className="w-full rounded-3xl border border-slate-200 bg-white p-4 text-left transition hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-950">{document.name}</p>
                          <p className="text-sm text-slate-500">{document.category}</p>
                        </div>
                        <span className="text-sm text-slate-600">Preview</span>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">{document.description}</p>
                    </button>
                  ))
                ) : (
                  <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    No documents match your search. Upload a new document to feed the analysis engine.
                  </p>
                )}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Document preview</CardTitle>
            </CardHeader>
            <div className="flex min-h-[420px] flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4">
              {selectedDocument ? (
                <>
                  <div>
                    <p className="font-semibold text-slate-950">{selectedDocument.name}</p>
                    <p className="text-sm text-slate-500">{selectedDocument.category}</p>
                  </div>
                  <div className="min-h-[320px] overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
                    {selectedDocument.file_url ? (
                      <iframe
                        src={selectedDocument.file_url}
                        className="h-[320px] w-full"
                        title={selectedDocument.name}
                      />
                    ) : (
                      <div className="flex h-[320px] items-center justify-center text-sm text-slate-500">
                        No preview available
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-slate-600">{selectedDocument.description}</p>
                </>
              ) : (
                <p className="text-sm text-slate-600">Select a document to preview it here.</p>
              )}
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Upload new document</CardTitle>
          </CardHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Document category
              <select
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="All">All categories</option>
                {DOCUMENT_CATEGORIES.map((categoryOption) => (
                  <option key={categoryOption} value={categoryOption}>
                    {categoryOption}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Document title
              <Input value={docName} onChange={(event) => setDocName(event.target.value)} placeholder="Project qualification booklet" required />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description
              <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Brief description for quick search" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              File
              <input
                type="file"
                accept="application/pdf"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="mt-2 block w-full text-sm text-slate-700"
                required
              />
            </label>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={loading}>
                {loading ? "Uploading..." : "Upload document"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => {
                setDocName("");
                setDescription("");
                setFile(null);
              }}>
                Reset
              </Button>
            </div>
            {statusMessage ? <p className="text-sm text-slate-600">{statusMessage}</p> : null}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
