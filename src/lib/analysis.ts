import { QUALIFICATION_STATUSES, DOCUMENT_CATEGORIES } from "@/lib/constants";

export interface TenderAnalysis {
  summary: string;
  eligibility: string;
  technicalAnalysis: string;
  commercialAnalysis: string;
  gapAnalysis: string[];
  missingDocuments: string[];
  riskAnalysis: string[];
  bidReadinessScore: number;
  complianceMatrix: Array<{ requirement: string; status: string; notes: string }>;
  qualificationStatus: typeof QUALIFICATION_STATUSES[number];
  expectedBidRange: { min: string; max: string; confidence: number };
  winProbability: number;
}

interface CompanyDocument {
  id: string;
  category: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
}

interface MarketPricingRecord {
  id: string;
  category: string;
  range_low: number | null;
  range_high: number | null;
  confidence: number | null;
  notes: string | null;
}

interface HistoricalTenderRecord {
  id: string;
  tender_reference: string | null;
  outcome: string | null;
  bid_value: string | null;
  estimated_value: string | null;
  competitor_name: string | null;
}

function parseAmount(value?: string | null): number | null {
  if (!value) return null;
  const normalized = value
    .replace(/\s+/g, "")
    .replace(/,/g, "")
    .replace(/USD/i, "")
    .replace(/\$/g, "")
    .toUpperCase();

  const millionMatch = normalized.match(/([0-9]+\.?[0-9]*)M/);
  const thousandMatch = normalized.match(/([0-9]+\.?[0-9]*)K/);
  const numberMatch = normalized.match(/^[0-9]+\.?[0-9]*/);

  if (millionMatch) {
    return parseFloat(millionMatch[1]) * 1_000_000;
  }
  if (thousandMatch) {
    return parseFloat(thousandMatch[1]) * 1_000;
  }
  if (numberMatch) {
    return parseFloat(numberMatch[0]);
  }
  return null;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getRequiredCategories(title: string, summary: string | null) {
  const text = `${title} ${summary ?? ""}`.toLowerCase();
  const required = new Set<string>();
  if (text.includes("financial") || text.includes("budget") || text.includes("cost")) {
    required.add("Financials");
  }
  if (text.includes("certif") || text.includes("license") || text.includes("iso")) {
    required.add("Certifications");
  }
  if (text.includes("product") || text.includes("catalog")) {
    required.add("Product Catalogs");
  }
  if (text.includes("test") || text.includes("trial")) {
    required.add("Test Reports");
  }
  if (text.includes("work order") || text.includes("project history") || text.includes("past work")) {
    required.add("Past Work Orders");
  }
  if (text.includes("railway") || text.includes("rail")) {
    required.add("Railway Standards");
  }
  if (text.includes("tender") || text.includes("bid")) {
    required.add("Standard Bid Documents");
  }
  if (required.size === 0) {
    return ["Company Profile", "Financials", "Certifications", "Product Catalogs", "Standard Bid Documents"];
  }
  return Array.from(required);
}

function combineMarketPricing(pricing: MarketPricingRecord[]) {
  const valid = pricing.filter((row) => row.range_low != null && row.range_high != null);
  if (!valid.length) {
    return null;
  }
  const low = valid.reduce((acc, row) => Math.min(acc, row.range_low ?? acc), Number.POSITIVE_INFINITY);
  const high = valid.reduce((acc, row) => Math.max(acc, row.range_high ?? acc), 0);
  const confidence = Math.round(valid.reduce((acc, row) => acc + (row.confidence ?? 50), 0) / valid.length);
  return { low, high, confidence: Math.min(100, Math.max(20, confidence)) };
}

export function generateTenderAnalysis(
  tender: Record<string, any>,
  companyDocuments: CompanyDocument[],
  pricingData: MarketPricingRecord[],
  historicalTenders: HistoricalTenderRecord[]
): TenderAnalysis {
  const documentCategories = new Set(companyDocuments.map((doc) => doc.category));
  const requiredCategories = getRequiredCategories(tender.title, tender.summary);
  const missingDocuments = requiredCategories.filter((required) => !documentCategories.has(required));

  const estimatedAmount = parseAmount(tender.estimated_value);
  const pricingAggregate = combineMarketPricing(pricingData);

  const readinessBase = Math.max(30, Math.min(95, 70 + (requiredCategories.length - missingDocuments.length) * 5));
  const deadlineScore = tender.submission_deadline ? Math.max(0, 15 - Math.floor((new Date(tender.submission_deadline).getTime() - Date.now()) / 86400000)) : 5;
  const riskCount = missingDocuments.length + (missingDocuments.length ? 1 : 0);
  const bidReadinessScore = Math.max(20, Math.min(98, readinessBase - missingDocuments.length * 8 - deadlineScore + (pricingAggregate?.confidence ?? 50) / 20));

  const expectedRange = (() => {
    if (estimatedAmount) {
      const min = pricingAggregate ? Math.max(estimatedAmount * 0.85, pricingAggregate.low * 0.9) : estimatedAmount * 0.85;
      const max = pricingAggregate ? Math.min(estimatedAmount * 1.15, pricingAggregate.high * 1.1) : estimatedAmount * 1.15;
      return {
        min: formatCurrency(Math.round(min)),
        max: formatCurrency(Math.round(max)),
        confidence: pricingAggregate?.confidence ?? 60,
      };
    }
    if (pricingAggregate) {
      return {
        min: formatCurrency(Math.round(pricingAggregate.low)),
        max: formatCurrency(Math.round(pricingAggregate.high)),
        confidence: pricingAggregate.confidence,
      };
    }
    return { min: "$0", max: "$0", confidence: 50 };
  })();

  const winProbability = Math.max(
    10,
    Math.min(
      96,
      Math.round(
        bidReadinessScore * 0.65 + (pricingAggregate?.confidence ?? 50) * 0.2 - missingDocuments.length * 4 + (tender.status === "Open" ? 4 : -4)
      )
    )
  );

  const qualificationStatus = missingDocuments.length === 0
    ? "Compliant"
    : missingDocuments.length <= 2
    ? "Partially Compliant"
    : textHasClarificationNeed(tender)
    ? "Needs Clarification"
    : "Non-Compliant";

  const complianceMatrix = [
    {
      requirement: "Company credentials and certifications",
      status: documentCategories.has("Certifications") ? "Complete" : "Partial",
      notes: documentCategories.has("Certifications") ? "Certification records are available." : "Upload certifications and licenses.",
    },
    {
      requirement: "Financial capability proof",
      status: documentCategories.has("Financials") ? "Complete" : "Partial",
      notes: documentCategories.has("Financials") ? "Financial documents uploaded." : "Financial records are missing.",
    },
    {
      requirement: "Technical capability",
      status: documentCategories.has("Product Catalogs") || documentCategories.has("Test Reports") ? "Complete" : "Pending",
      notes: documentCategories.has("Product Catalogs") ? "Product catalogs available." : "Consider uploading technical data sheets.",
    },
    {
      requirement: "Railway standards compliance",
      status: documentCategories.has("Railway Standards") ? "Complete" : "Pending",
      notes: documentCategories.has("Railway Standards") ? "Railway standards are documented." : "Add railway-specific compliance documents.",
    },
  ];

  const analysisSummary = `This analysis compares the tender to your company knowledge base and market signals. Required document categories: ${requiredCategories.join(", ")}. Missing: ${missingDocuments.length ? missingDocuments.join(", ") : "none"}.`;
  const eligibility = missingDocuments.length
    ? `Eligibility is limited by missing documentation in ${missingDocuments.join(", ")}. Prioritize those categories before bid submission.`
    : "Eligibility is strong based on available company documents and bid readiness.";
  const technicalAnalysis = `Technical analysis identifies ${documentCategories.has("Product Catalogs") ? "strong product coverage" : "potential technical gaps"}. ${documentCategories.has("Test Reports") ? "Test reports are present." : "Testing evidence should be added."}`;
  const commercialAnalysis = `Commercial analysis uses the tender estimate ${tender.estimated_value ?? "N/A"} and available market pricing. Expected bid range: ${expectedRange.min} to ${expectedRange.max}.`;

  const gapAnalysis = requiredCategories
    .filter((category) => !documentCategories.has(category))
    .map((missing) => `Missing required document category: ${missing}`);

  const riskAnalysis = [
    missingDocuments.length ? `Missing ${missingDocuments.length} key company document categories.` : "Core document categories are present.",
    tender.submission_deadline ? `Submission deadline is ${tender.submission_deadline}.` : "Deadline not provided.",
    pricingAggregate ? `Market confidence is ${pricingAggregate.confidence}%.` : "Market pricing coverage is limited.",
  ];

  return {
    summary: analysisSummary,
    eligibility,
    technicalAnalysis,
    commercialAnalysis,
    gapAnalysis,
    missingDocuments,
    riskAnalysis,
    bidReadinessScore,
    complianceMatrix,
    qualificationStatus,
    expectedBidRange: expectedRange,
    winProbability,
  };
}

function textHasClarificationNeed(tender: Record<string, unknown>) {
  const text = `${tender.title ?? ""} ${tender.summary ?? ""}`.toLowerCase();
  return text.includes("unclear") || text.includes("to be confirmed") || text.includes("tbc") || text.includes("subject to");
}
