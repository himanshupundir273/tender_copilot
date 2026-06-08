import { NextResponse } from "next/server";
import { supabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase-server";

export async function POST(request: Request) {
  if (!supabaseServerClient) {
    return NextResponse.json({ error: "Supabase server client is unavailable." }, { status: 500 });
  }
  try {
    const body = await request.json().catch(() => ({}));
    const pdfUrl = body?.pdfUrl;
    const name = body?.name || 'document';
    const category = body?.category || 'uncategorized';
    if (!pdfUrl) return NextResponse.json({ error: 'Missing pdfUrl' }, { status: 400 });

    const res = await fetch(pdfUrl);
    if (!res.ok) return NextResponse.json({ error: 'Failed to fetch pdf' }, { status: res.status });
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const id = String(Date.now());
    const path = `documents/${id}_${name.replace(/[^a-z0-9\-_.]/gi,'_')}.pdf`;

    const upload = await supabaseServerClient.storage.from('documents').upload(path, buffer, { contentType: 'application/pdf' });
    if (upload.error) return NextResponse.json({ error: 'Upload failed', details: upload.error }, { status: 500 });
    const { data: urlData } = supabaseServerClient.storage.from('documents').getPublicUrl(path);
    const doc = { name, category, description: body?.description || '', metadata: body?.metadata || {}, url: urlData?.publicUrl };
    const { data, error } = await supabaseServerClient.from('documents').insert([doc]).select().single();
    if (error) return NextResponse.json({ error: 'DB insert failed', details: error }, { status: 500 });
    return NextResponse.json({ document: data });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
