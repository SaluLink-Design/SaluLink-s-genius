export type ChronicCondition =
  | 'Cardiac Failure'
  | 'Hypertension'
  | 'Diabetes Insipidus'
  | 'Diabetes Mellitus Type 1'
  | 'Diabetes Mellitus Type 2';

export interface ConditionScore {
  condition: ChronicCondition;
  score: number;
  exactMatches: string[];
  semanticMatches: string[];
  rationale: string[];
}

export interface ConditionCode {
  condition: string;
  code: string;
  description: string;
}

export interface BasketDescriptor {
  description: string;
  code: string;
  covered?: number | null;
  specialists?: string;
}

export interface TreatmentBaskets {
  condition: string;
  diagnostic: BasketDescriptor[];
  management: BasketDescriptor[];
}

export interface SelectedProcedure extends BasketDescriptor {
  quantity: number;
  note?: string;
  attachments?: string[];
  bucket: 'diagnostic' | 'management';
}

export interface MedicineRecord {
  condition: string;
  cdaCorePrioritySaver: string;
  cdaExecutiveComprehensive: string;
  className: string;
  activeIngredient: string;
  nameAndStrength: string;
  exclusionNote?: string;
}

export interface SelectedMedication extends MedicineRecord {
  plan: 'Core & Saver' | 'Executive & Comprehensive';
}

export interface CaseSummary {
  id: string;
  createdAt: string;
  condition?: ChronicCondition;
  icdCodes: ConditionCode[];
  diagnostics: SelectedProcedure[];
  management: SelectedProcedure[];
  medications: SelectedMedication[];
  registrationNote?: string;
  originalNote: string;
  confidence?: ConditionScore;
}

