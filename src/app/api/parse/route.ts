import { NextResponse } from "next/server";
import { extractTextFromPdfBuffer, extractRequirementsFromText } from "@/lib/pdf-parser";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const pdfUrl = body?.pdfUrl;
  if (!pdfUrl || typeof pdfUrl !== "string") {
    return NextResponse.json({ error: "Missing pdfUrl in request body." }, { status: 400 });
  }

  try {
    const res = await fetch(pdfUrl);
    if (!res.ok) return NextResponse.json({ error: "Failed to fetch PDF." }, { status: res.status });
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const text = await extractTextFromPdfBuffer(buffer);
    const parsed = extractRequirementsFromText(text);
    return NextResponse.json({ parsed });
  } catch (err) {
    return NextResponse.json({ error: "Unable to parse PDF." }, { status: 500 });
  }
}
