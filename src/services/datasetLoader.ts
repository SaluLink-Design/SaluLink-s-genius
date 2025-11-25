import Papa from 'papaparse';
import {
  BasketDescriptor,
  ConditionCode,
  MedicineRecord,
  TreatmentBaskets
} from '../types';

export interface DatasetBundle {
  conditions: ConditionCode[];
  treatments: TreatmentBaskets[];
  medicines: MedicineRecord[];
}

const publicPath = (file: string) => `/data/${file}`;

const fetchCsv = async (file: string) => {
  const response = await fetch(publicPath(file));
  if (!response.ok) {
    throw new Error(`Unable to load ${file}`);
  }
  return response.text();
};

const cleanText = (value?: string | number | null) =>
  (value ?? '')
    .toString()
    .replace(/\u00a0/g, ' ')
    .replace(/\s*\n+\s*/g, ' / ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const toNumber = (value?: string | number | null) => {
  const numeric = Number((value ?? '').toString());
  return Number.isFinite(numeric) ? numeric : null;
};

const parseConditions = (text: string): ConditionCode[] => {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy'
  });

  return (parsed.data ?? [])
    .map((row) => ({
      condition: cleanText(row['CHRONIC CONDITIONS']),
      code: cleanText(row['ICD-C0DE']),
      description: cleanText(row['ICD-CODE DESCRIPTION'])
    }))
    .filter((row) => row.condition && row.code);
};

const parseTreatments = (text: string): TreatmentBaskets[] => {
  const parsed = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: 'greedy'
  });

  const [, , ...rows] = parsed.data as string[][];
  const map = new Map<string, TreatmentBaskets>();

  rows.forEach((row) => {
    const [
      rawCondition,
      diagDescription,
      diagCode,
      diagCount,
      manageDescription,
      manageCode,
      manageCount,
      manageSpecialists
    ] = row;

    const condition = cleanText(rawCondition);
    if (!condition) {
      return;
    }

    const record =
      map.get(condition) ?? { condition, diagnostic: [], management: [] as BasketDescriptor[] };

    const diagLabel = cleanText(diagDescription);
    const diagCodeClean = cleanText(diagCode);
    if (diagLabel || diagCodeClean) {
      record.diagnostic.push({
        description: diagLabel || diagCodeClean,
        code: diagCodeClean,
        covered: toNumber(diagCount)
      });
    }

    const manageLabel = cleanText(manageDescription);
    const manageCodeClean = cleanText(manageCode);
    if (manageLabel || manageCodeClean) {
      record.management.push({
        description: manageLabel || manageCodeClean,
        code: manageCodeClean,
        covered: toNumber(manageCount),
        specialists: cleanText(manageSpecialists)
      });
    }

    map.set(condition, record);
  });

  return Array.from(map.values());
};

const parseMedicines = (text: string): MedicineRecord[] => {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy'
  });

  return (parsed.data ?? [])
    .map((row) => {
      const rawName = row['MEDICINE NAME AND STRENGTH'] ?? '';
      const nameSegments = rawName.split('\n').map((segment) => segment.trim()).filter(Boolean);
      const nameAndStrength = nameSegments[0] ?? '';
      const exclusionNote =
        nameSegments.length > 1 ? nameSegments.slice(1).join(' ') : undefined;

      return {
        condition: cleanText(row['CHRONIC DISEASE LIST CONDITION']),
        cdaCorePrioritySaver: cleanText(row['CDA FOR CORE, PRIORITY AND SAVER PLANS']),
        cdaExecutiveComprehensive: cleanText(
          row['CDA FOR EXECUTIVE AND COMPREHENSIVE PLANS']
        ),
        className: cleanText(row['MEDICINE CLASS']),
        activeIngredient: cleanText(row['ACTIVE INGREDIENT']),
        nameAndStrength: cleanText(nameAndStrength),
        exclusionNote
      };
    })
    .filter((row) => row.condition && row.nameAndStrength);
};

export const loadDatasets = async (): Promise<DatasetBundle> => {
  const [conditionsText, treatmentsText, medicinesText] = await Promise.all([
    fetchCsv('Cardiovascular and Endocrine Conditions.csv'),
    fetchCsv('Cardiovascular and Endocrine Treatments.csv'),
    fetchCsv('Cardiovascular and Endocrine Medicine.csv')
  ]);

  return {
    conditions: parseConditions(conditionsText),
    treatments: parseTreatments(treatmentsText),
    medicines: parseMedicines(medicinesText)
  };
};

