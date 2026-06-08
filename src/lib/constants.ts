export const DOCUMENT_CATEGORIES = [
  "Company Profile",
  "Financials",
  "Certifications",
  "Product Catalogs",
  "Test Reports",
  "Past Work Orders",
  "Standard Bid Documents",
  "Pricing Intelligence",
  "Railway Standards",
  "Tender Reviews",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_BUCKET = "documents";
export const TENDER_BUCKET = "tenders";

export const QUALIFICATION_STATUSES = [
  "Compliant",
  "Partially Compliant",
  "Non-Compliant",
  "Needs Clarification",
] as const;
export type QualificationStatus = (typeof QUALIFICATION_STATUSES)[number];
