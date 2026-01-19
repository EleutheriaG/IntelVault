import XLSX from 'xlsx';
import { db } from './db';
import { incidentReports, crimeTypes, provinces, districts, institutions } from '@shared/schema';
import { eq } from 'drizzle-orm';

function parseExcelDate(value: any): Date | null {
  if (!value) return null;
  
  // If it's a number (Excel serial date)
  if (typeof value === 'number') {
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
    return date;
  }
  
  // If it's a string, try to parse it
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    
    // Try various date formats
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }
    
    // Try DD-MMM-YY format
    const match = trimmed.match(/(\d{1,2})-(\w{3})-(\d{2,4})/);
    if (match) {
      const months: Record<string, number> = {
        'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
        'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
      };
      const day = parseInt(match[1]);
      const month = months[match[2]];
      let year = parseInt(match[3]);
      if (year < 100) {
        year += year > 50 ? 1900 : 2000;
      }
      if (month !== undefined) {
        return new Date(year, month, day);
      }
    }
  }
  
  return null;
}

export async function importIncidentsFromExcel(filePath: string): Promise<{ inserted: number; skipped: number; errors: string[] }> {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json<any>(sheet);
  
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];
  
  // First, seed lookup data if not exists
  await seedLookupData(data);
  
  for (const row of data) {
    try {
      const sn = parseInt(row['SN']);
      if (isNaN(sn)) {
        errors.push(`Invalid SN: ${row['SN']}`);
        skipped++;
        continue;
      }
      
      // Check if already exists
      const [existing] = await db.select().from(incidentReports).where(eq(incidentReports.sn, sn));
      if (existing) {
        skipped++;
        continue;
      }
      
      const incidentDate = parseExcelDate(row['Incident Date']);
      const age = parseInt(row['Age']);
      
      await db.insert(incidentReports).values({
        sn,
        martusCode: row['Martus Code']?.toString()?.trim() || null,
        crime: row['Crime']?.toString()?.trim() || 'Unknown',
        victimName: row['Name of the victim']?.toString()?.trim() || 'Unknown',
        incidentDate,
        age: isNaN(age) ? null : age,
        district: row['District']?.toString()?.trim() || null,
        province: row['Province']?.toString()?.trim() || null,
        institution: row['Institution']?.toString()?.trim() || null,
        barracks: row['Barracks/Police Station']?.toString()?.trim() || null,
        perpetrator: row['Perpetrator']?.toString()?.trim() || null,
        summary: row['Summary of the Incident']?.toString()?.trim() || null,
        source: row['Source']?.toString()?.trim() || null,
        createdBy: 'system',
      });
      
      inserted++;
    } catch (error: any) {
      errors.push(`Row ${row['SN']}: ${error.message}`);
      skipped++;
    }
  }
  
  return { inserted, skipped, errors };
}

async function seedLookupData(data: any[]): Promise<void> {
  // Extract unique values from data
  const uniqueProvinces = Array.from(new Set(data.map(r => r['Province']?.toString()?.trim()).filter(Boolean)));
  const uniqueCrimes = Array.from(new Set(data.map(r => r['Crime']?.toString()?.trim()).filter(Boolean)));
  const uniqueInstitutions = Array.from(new Set(data.map(r => r['Institution']?.toString()?.trim()).filter(Boolean)));
  const uniqueDistricts = Array.from(new Set(data.map(r => r['District']?.toString()?.trim()).filter(Boolean)));
  
  // Seed provinces
  for (const name of uniqueProvinces) {
    try {
      const [existing] = await db.select().from(provinces).where(eq(provinces.name, name));
      if (!existing) {
        await db.insert(provinces).values({ name });
      }
    } catch (e) {}
  }
  
  // Seed crime types
  for (const name of uniqueCrimes) {
    try {
      const [existing] = await db.select().from(crimeTypes).where(eq(crimeTypes.name, name));
      if (!existing) {
        await db.insert(crimeTypes).values({ name });
      }
    } catch (e) {}
  }
  
  // Seed institutions
  for (const name of uniqueInstitutions) {
    try {
      const [existing] = await db.select().from(institutions).where(eq(institutions.name, name));
      if (!existing) {
        await db.insert(institutions).values({ name });
      }
    } catch (e) {}
  }
  
  // Seed districts
  for (const name of uniqueDistricts) {
    try {
      const [existing] = await db.select().from(districts).where(eq(districts.name, name));
      if (!existing) {
        await db.insert(districts).values({ name });
      }
    } catch (e) {}
  }
}

// Check if run directly using ESM approach
const isMainModule = import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
  const filePath = process.argv[2] || 'attached_assets/Example_Data_1768827928018.xlsx';
  console.log(`Importing incidents from: ${filePath}`);
  
  importIncidentsFromExcel(filePath)
    .then(result => {
      console.log(`Import complete: ${result.inserted} inserted, ${result.skipped} skipped`);
      if (result.errors.length > 0) {
        console.log('Errors:', result.errors.slice(0, 10));
      }
      process.exit(0);
    })
    .catch(err => {
      console.error('Import failed:', err);
      process.exit(1);
    });
}
