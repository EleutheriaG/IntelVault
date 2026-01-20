import mammoth from "mammoth";
import fs from "fs";
import path from "path";
import { db } from "./db";
import { sql } from "drizzle-orm";

interface ExtractedFields {
  victimName?: string;
  crimeType?: string;
  incidentDate?: string;
  province?: string;
  district?: string;
  institution?: string;
  age?: number;
  summary?: string;
  perpetrator?: string;
  barracks?: string;
  martusCode?: string;
  confidence: number;
}

interface DocumentProcessResult {
  success: boolean;
  documentId?: string;
  fileName: string;
  extractedText?: string;
  extractedFields?: ExtractedFields;
  error?: string;
}

export async function extractTextFromDocx(filePath: string): Promise<string> {
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

function parseVictimName(text: string, fileName: string): string | undefined {
  const nameFromFile = fileName
    .replace(/\.docx$/i, '')
    .replace(/\+IM$/, '')
    .replace(/\+\d+$/, '')
    .replace(/\s*\(Disp\)$/, '')
    .replace(/Case Narrative$/, '')
    .trim();
  
  if (nameFromFile && nameFromFile.length > 2) {
    return nameFromFile;
  }

  const namePatterns = [
    /(?:victim|deceased|complainant|name)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)/i,
    /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s*(?:was|had|is|born)/m,
  ];

  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return nameFromFile || undefined;
}

function parseCrimeType(text: string): string | undefined {
  const crimePatterns = [
    /(?:crime|violation|offense|charge)[:\s]+([^\n.]+)/i,
    /(?:case of|accused of|alleged)[:\s]+([^\n.]+)/i,
    /(enforced disappearance|torture|extra.?judicial|arbitrary detention|unlawful killing|extrajudicial execution|illegal arrest|custodial death|murder|abduction|kidnapping)/i,
  ];

  for (const pattern of crimePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim().substring(0, 200);
    }
  }

  const lowerText = text.toLowerCase();
  if (lowerText.includes('disappear')) return 'Enforced Disappearance';
  if (lowerText.includes('torture')) return 'Torture';
  if (lowerText.includes('extrajudicial') || lowerText.includes('extra-judicial')) return 'Extrajudicial Killing';
  if (lowerText.includes('arbitrary detention')) return 'Arbitrary Detention';
  if (lowerText.includes('unlawful killing')) return 'Unlawful Killing';
  if (lowerText.includes('custodial death')) return 'Custodial Death';
  if (lowerText.includes('illegal arrest')) return 'Illegal Arrest';
  if (lowerText.includes('murder')) return 'Murder';
  if (lowerText.includes('abduction') || lowerText.includes('kidnap')) return 'Abduction/Kidnapping';

  return undefined;
}

function parseDate(text: string): string | undefined {
  const datePatterns = [
    /(?:date|on|dated?)[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i,
    /(?:on|dated?)\s+(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+(\d{4})/i,
    /(?:on|dated?)\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/i,
    /(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/,
  ];

  for (const pattern of datePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0].replace(/^(on|dated?)[:\s]+/i, '').trim();
    }
  }

  return undefined;
}

function parseLocation(text: string): { province?: string; district?: string } {
  const provinces = [
    'Province 1', 'Province 2', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim',
    'Koshi', 'Madhesh', 'Eastern', 'Central', 'Western', 'Mid-Western', 'Far-Western'
  ];

  const districtPatterns = [
    /(?:district|VDC|Municipality)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
    /in\s+([A-Z][a-z]+)\s+(?:district|VDC)/i,
  ];

  let district: string | undefined;
  let province: string | undefined;

  for (const p of provinces) {
    if (text.toLowerCase().includes(p.toLowerCase())) {
      province = p;
      break;
    }
  }

  for (const pattern of districtPatterns) {
    const match = text.match(pattern);
    if (match) {
      district = match[1].trim();
      break;
    }
  }

  return { province, district };
}

function parseInstitution(text: string): string | undefined {
  const institutionPatterns = [
    /(?:Nepal Army|Royal Nepal Army|RNA|Maoists?|CPN|Police|APF|Armed Police Force)/gi,
  ];

  for (const pattern of institutionPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0];
    }
  }

  return undefined;
}

function parseAge(text: string): number | undefined {
  const agePatterns = [
    /(?:age|aged|years old)[:\s]+(\d{1,3})/i,
    /(\d{1,3})\s*(?:years?\s+old|yrs?\s+old)/i,
  ];

  for (const pattern of agePatterns) {
    const match = text.match(pattern);
    if (match) {
      const age = parseInt(match[1], 10);
      if (age > 0 && age < 120) {
        return age;
      }
    }
  }

  return undefined;
}

function parsePerpetrator(text: string): string | undefined {
  const perpetratorPatterns = [
    /(?:perpetrator|accused|alleged perpetrator|by)[:\s]+([^\n.]{10,200})/i,
  ];

  for (const pattern of perpetratorPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return undefined;
}

function extractSummary(text: string): string | undefined {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
  if (sentences.length >= 3) {
    return sentences.slice(0, 3).join('. ').trim() + '.';
  }
  return text.substring(0, 500).trim();
}

export function parseDocumentFields(text: string, fileName: string): ExtractedFields {
  const victimName = parseVictimName(text, fileName);
  const crimeType = parseCrimeType(text);
  const incidentDate = parseDate(text);
  const location = parseLocation(text);
  const institution = parseInstitution(text);
  const age = parseAge(text);
  const perpetrator = parsePerpetrator(text);
  const summary = extractSummary(text);

  let confidence = 0;
  if (victimName) confidence += 25;
  if (crimeType) confidence += 25;
  if (incidentDate) confidence += 15;
  if (location.province || location.district) confidence += 15;
  if (institution) confidence += 10;
  if (age) confidence += 5;
  if (perpetrator) confidence += 5;

  return {
    victimName,
    crimeType,
    incidentDate,
    province: location.province,
    district: location.district,
    institution,
    age,
    perpetrator,
    summary,
    confidence: Math.min(confidence, 100),
  };
}

export async function processAndStoreDocument(
  filePath: string,
  originalFileName: string,
  uploadedBy?: string
): Promise<DocumentProcessResult> {
  try {
    const extractedText = await extractTextFromDocx(filePath);
    const extractedFields = parseDocumentFields(extractedText, originalFileName);
    
    const fileStats = fs.statSync(filePath);
    const uniqueFileName = `${Date.now()}_${path.basename(filePath)}`;

    const result = await db.execute(sql`
      INSERT INTO documents (
        file_name, original_name, mime_type, file_size, 
        extracted_text, search_vector, extracted_fields,
        status, processing_notes, uploaded_by
      ) VALUES (
        ${uniqueFileName},
        ${originalFileName},
        ${'application/vnd.openxmlformats-officedocument.wordprocessingml.document'},
        ${fileStats.size},
        ${extractedText},
        to_tsvector('english', ${extractedText}),
        ${JSON.stringify(extractedFields)}::jsonb,
        ${'processed'},
        ${`Field extraction confidence: ${extractedFields.confidence}%`},
        ${uploadedBy || null}
      )
      RETURNING id
    `);

    const documentId = (result.rows[0] as { id: string }).id;

    return {
      success: true,
      documentId,
      fileName: originalFileName,
      extractedText: extractedText.substring(0, 500) + '...',
      extractedFields,
    };
  } catch (error) {
    console.error(`Error processing document ${originalFileName}:`, error);
    return {
      success: false,
      fileName: originalFileName,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function bulkIngestDocuments(directory: string, uploadedBy?: string): Promise<DocumentProcessResult[]> {
  const results: DocumentProcessResult[] = [];
  const files = fs.readdirSync(directory).filter(f => f.endsWith('.docx'));

  for (const file of files) {
    const filePath = path.join(directory, file);
    const result = await processAndStoreDocument(filePath, file, uploadedBy);
    results.push(result);
  }

  return results;
}

export async function searchDocuments(query: string, limit = 20, offset = 0) {
  const formattedQuery = query.trim().replace(/\s+/g, ' & ');
  
  const results = await db.execute(sql`
    SELECT 
      id,
      file_name,
      original_name,
      extracted_fields,
      status,
      linked_incident_id,
      created_at,
      ts_rank(search_vector, websearch_to_tsquery('english', ${query})) AS rank,
      ts_headline('english', extracted_text, websearch_to_tsquery('english', ${query}),
        'StartSel=<mark>, StopSel=</mark>, MaxWords=50, MinWords=25, MaxFragments=3'
      ) AS snippet
    FROM documents
    WHERE search_vector @@ websearch_to_tsquery('english', ${query})
    ORDER BY rank DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `);

  const countResult = await db.execute(sql`
    SELECT COUNT(*) as total
    FROM documents
    WHERE search_vector @@ websearch_to_tsquery('english', ${query})
  `);

  return {
    documents: results.rows,
    total: parseInt((countResult.rows[0] as { total: string }).total, 10),
    query,
  };
}

export async function getAllDocuments(limit = 50, offset = 0) {
  const results = await db.execute(sql`
    SELECT 
      id,
      file_name,
      original_name,
      extracted_fields,
      status,
      linked_incident_id,
      file_size,
      processing_notes,
      created_at
    FROM documents
    ORDER BY created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `);

  const countResult = await db.execute(sql`
    SELECT COUNT(*) as total FROM documents
  `);

  return {
    documents: results.rows,
    total: parseInt((countResult.rows[0] as { total: string }).total, 10),
  };
}

export async function getDocumentById(id: string) {
  const result = await db.execute(sql`
    SELECT * FROM documents WHERE id = ${id}
  `);
  return result.rows[0] || null;
}
