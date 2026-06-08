import pdf from "pdf-parse";

export interface ParsedRequirements {
  eligibilityCriteria?: string[];
  turnoverRequirement?: string | null;
  experienceRequirement?: string | null;
  certifications?: string[];
  technicalSpecifications?: string[];
  emdPbg?: string | null;
  submissionDeadline?: string | null;
  rawText?: string;
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  try {
    const data = await pdf(buffer as any);
    return data.text ?? "";
  } catch (err) {
    return "";
  }
}

function findFirstMatch(regex: RegExp, text: string) {
  const m = text.match(regex);
  return m ? m[0] : null;
}

export function extractRequirementsFromText(text: string): ParsedRequirements {
  const lower = text ? text.toLowerCase() : '';
  const result: ParsedRequirements = { rawText: text };

  // === SUBMISSION DEADLINE (GeM, Railways, PSU) ===
  // Patterns: "Last date", "Closing date", "Due date", "Submission deadline"
  const deadlinePatterns = [
    /(last\s+date\s+(?:for\s+)?submission|submission\s+deadline|closing\s+date|due\s+date|submission\s+by)[:\s]*([A-Za-z0-9,\.\-\/ ]{6,80})/i,
    /(^|\n)(31|30|29|28|27|26|25|24|23|22|21|20|19|18|17|16|15|14|13|12|11|10|09|08|07|06|05|04|03|02|01)[.\-\/](0?[1-9]|1[0-2])[.\-\/](20\d{2}|202[0-9])/m,
  ];
  for (const pattern of deadlinePatterns) {
    const match = text.match(pattern);
    if (match) {
      result.submissionDeadline = match[match.length - 1].trim();
      break;
    }
  }

  // === EMD / BID SECURITY (GeM: Rs., Railways: ₹, PSU: INR) ===
  const emdPatterns = [
    /(emd|earnest\s+money\s+deposit|earnest\s+money|bid\s+security|security\s+deposit)[:\s]*(?:of\s+)?(rupees?|rs\.?|₹|inr|rsp)?\s*([0-9,\.]+)\s*(lakh|lakhs|crore|cr|thousand|million)?/i,
    /(₹|rs\.?|inr)\s*([0-9,\.]+)\s*(lakh|lakhs|crore|cr|thousand|million)?(?:\s+(?:for|as)\s+(?:emd|bid\s+security|earnest\s+money))?/i,
  ];
  for (const pattern of emdPatterns) {
    const match = text.match(pattern);
    if (match) {
      result.emdPbg = match[0].trim();
      break;
    }
  }

  // === TURNOVER / FINANCIAL REQUIREMENTS ===
  const turnoverPatterns = [
    /(average\s+annual\s+turnover|turnover\s+(?:for\s+)?(?:last\s+)?(?:\d+\s+)?years?|financial\s+capacity|annual\s+revenue)[:\s]*(?:of\s+)?(?:rupees?|rs\.?|₹|inr)?\s*([0-9,\.]+)\s*(lakh|lakhs|crore|cr|thousand|million)?/i,
    /(₹|rs\.?|inr)\s*([0-9,\.]+)\s*(lakh|lakhs|crore|cr)?(?:\s+(?:and\s+above|or\s+more|minimum))?\s+(?:as\s+)?(?:average\s+annual\s+)?turnover/i,
  ];
  for (const pattern of turnoverPatterns) {
    const match = text.match(pattern);
    if (match) {
      result.turnoverRequirement = match[0].trim();
      break;
    }
  }

  // === EXPERIENCE REQUIREMENTS ===
  const experiencePatterns = [
    /(should\s+have\s+)?(?:completed\s+)?(?:at\s+least\s+)?(\d+)\s+(?:similar\s+)?(?:projects?|works?|assignments?|contracts?)\s+(?:in\s+(?:the\s+)?last\s+)?(\d+\s+)?years?/i,
    /(experience\s+(?:of\s+)?(?:at\s+least\s+)?)?(\d+)\s+years?\s+(?:of\s+experience\s+)?(?:in\s+similar\s+(?:projects?|works?|activities?))?/i,
    /(min\.?|minimum)\s+(\d+)\s+years?\s+(?:of\s+experience|experience)/i,
  ];
  for (const pattern of experiencePatterns) {
    const match = text.match(pattern);
    if (match) {
      result.experienceRequirement = match[0].trim();
      break;
    }
  }

  // === CERTIFICATIONS ===
  const certPatterns = [
    { regex: /iso\s?9001/i, label: 'ISO 9001' },
    { regex: /iso\s?14001/i, label: 'ISO 14001' },
    { regex: /iso\s?45001/i, label: 'ISO 45001' },
    { regex: /gst\s+registration|gst/i, label: 'GST Registration' },
    { regex: /empanelment/i, label: 'Empanelment' },
    { regex: /msme|udyam/i, label: 'MSME/Udyam' },
    { regex: /en\s?50126/i, label: 'EN 50126' },
    { regex: /iec\s?61508/i, label: 'IEC 61508' },
    { regex: /rdso|railway\s+board/i, label: 'RDSO Approval' },
  ];
  const certs: string[] = [];
  certPatterns.forEach(({ regex, label }) => {
    if (regex.test(text)) certs.push(label);
  });
  if (certs.length) result.certifications = certs;

  // === TECHNICAL SPECIFICATIONS ===
  const techMatches = Array.from(text.matchAll(/(technical\s+specifications?|scope\s+(?:of\s+)?work|technical\s+requirements?|specifications?)[:\s\n]*([\s\S]{0,1200}?)(?=\n\n|\n[A-Z]|$)/gi)).slice(0, 10);
  if (techMatches.length) {
    result.technicalSpecifications = techMatches.map((m) => (m[2] || m[0]).trim()).filter(Boolean).slice(0, 5);
  }

  // === ELIGIBILITY CRITERIA ===
  const eligMatches = Array.from(text.matchAll(/(eligibility\s+criteria?|bidder\s+eligibility|pre-qualification\s+requirements?|qualification\s+requirements?)[:\s\n]*([\s\S]{0,600}?)(?=\n\n|\n[A-Z]|$)/gi)).slice(0, 10);
  if (eligMatches.length) {
    result.eligibilityCriteria = eligMatches.map((m) => (m[2] || m[0]).trim()).filter(Boolean).slice(0, 5);
  }

  // === PERFORMANCE BANK GUARANTEE (Railways, PSU) ===
  const pbgMatch = text.match(/(performance\s+bank\s+guarantee|pbg)[:\s]*(?:of\s+)?(?:rupees?|rs\.?|₹|inr)?\s*([0-9\,\.\%]+)\s*(?:lakh|lakhs|crore|cr|%|of\s+contract\s+value)?/i);
  if (pbgMatch) {
    result.emdPbg = (result.emdPbg ? result.emdPbg + '; ' : '') + pbgMatch[0].trim();
  }

  return result;
}
