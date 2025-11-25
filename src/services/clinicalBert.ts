import { ChronicCondition, ConditionScore } from '../types';

type KeywordDictionary = Record<ChronicCondition, string[]>;

export const targetConditionsKeywords: KeywordDictionary = {
  'Cardiac Failure': [
    'heart failure',
    'congestive heart failure',
    'CHF',
    'cardiac decompensation',
    'dyspnea',
    'edema',
    'fatigue',
    'orthopnea',
    'paroxysmal nocturnal dyspnea',
    'jugular venous distension',
    'pulmonary edema',
    'cardiomegaly',
    'ejection fraction',
    'left ventricular dysfunction',
    'right ventricular dysfunction',
    'myocardial infarction history',
    'ischemic heart disease',
    'hypertension history',
    'diabetes history',
    'valvular heart disease',
    'dilated cardiomyopathy',
    'restrictive cardiomyopathy',
    'hypertrophic cardiomyopathy',
    'NYHA class',
    'BNP',
    'NT-proBNP',
    'diuretics',
    'ACE inhibitors',
    'beta-blockers',
    'aldosterone antagonists',
    'angiotensin receptor blockers',
    'ARNI',
    'SGLT2 inhibitors'
  ],
  Hypertension: [
    'high blood pressure',
    'HTN',
    'elevated blood pressure',
    'essential hypertension',
    'primary hypertension',
    'secondary hypertension',
    'systolic blood pressure',
    'diastolic blood pressure',
    'hypertensive crisis',
    'malignant hypertension',
    'renal artery stenosis',
    'pheochromocytoma',
    'aldosteronism',
    'coarctation of the aorta',
    'pre-eclampsia',
    'gestational hypertension',
    'antihypertensives',
    'thiazide diuretics',
    'calcium channel blockers',
    'ACE inhibitors',
    'ARBs',
    'beta-blockers',
    'alpha-blockers',
    'direct vasodilators',
    'retinopathy',
    'nephropathy',
    'left ventricular hypertrophy',
    'stroke risk',
    'heart attack risk'
  ],
  'Diabetes Insipidus': [
    'DI',
    'central diabetes insipidus',
    'nephrogenic diabetes insipidus',
    'polyuria',
    'polydipsia',
    'excessive thirst',
    'dilute urine',
    'low urine osmolality',
    'high serum osmolality',
    'hypernatremia',
    'vasopressin deficiency',
    'ADH deficiency',
    'desmopressin',
    'DDAVP',
    'lithium-induced DI',
    'head trauma',
    'pituitary tumor'
  ],
  'Diabetes Mellitus Type 1': [
    'DM1',
    'type 1 diabetes',
    'insulin-dependent diabetes mellitus',
    'IDDM',
    'juvenile diabetes',
    'autoimmune diabetes',
    'beta-cell destruction',
    'insulin deficiency',
    'hyperglycemia',
    'polydipsia',
    'polyuria',
    'polyphagia',
    'unexplained weight loss',
    'ketoacidosis',
    'DKA',
    'insulin therapy',
    'C-peptide',
    'islet cell antibodies',
    'glutamic acid decarboxylase antibodies (GADA)',
    'HBA1c',
    'blood glucose',
    'diabetic retinopathy',
    'diabetic nephropathy',
    'diabetic neuropathy'
  ],
  'Diabetes Mellitus Type 2': [
    'DM2',
    'type 2 diabetes',
    'non-insulin-dependent diabetes mellitus',
    'NIDDM',
    'insulin resistance',
    'impaired insulin secretion',
    'hyperglycemia',
    'obesity',
    'metabolic syndrome',
    'acanthosis nigricans',
    'polydipsia',
    'polyuria',
    'fatigue',
    'blurred vision',
    'slow-healing sores',
    'oral hypoglycemics',
    'metformin',
    'sulfonylureas',
    'thiazolidinediones',
    'GLP-1 agonists',
    'DPP-4 inhibitors',
    'SGLT2 inhibitors',
    'insulin',
    'diet and exercise',
    'HBA1c',
    'blood glucose',
    'diabetic retinopathy',
    'diabetic nephropathy',
    'diabetic neuropathy',
    'cardiovascular disease risk'
  ]
};

const tokenizer = (value: string) =>
  value
    .toLowerCase()
    .split(/[^a-z0-9%]+/i)
    .filter(Boolean);

const semanticThreshold = 0.65;

const computeSemanticOverlap = (noteTokens: Set<string>, keyword: string) => {
  const keywordTokens = tokenizer(keyword);
  if (!keywordTokens.length) return false;
  const overlap =
    keywordTokens.filter((token) => noteTokens.has(token)).length / keywordTokens.length;
  return overlap >= semanticThreshold;
};

const explainRationale = (
  condition: ChronicCondition,
  matches: { exact: string[]; semantic: string[] }
): string[] => {
  const statements: string[] = [];
  if (matches.exact.length) {
    statements.push(
      `Detected exact mentions (${matches.exact.length}) strongly linked to ${condition}.`
    );
  }
  if (matches.semantic.length) {
    statements.push(
      `Contextual cues (${matches.semantic.slice(0, 3).join(', ')}) semantically align with ${condition}.`
    );
  }
  if (!statements.length) {
    statements.push('No strong signals identified; keeping condition for clinical review.');
  }
  return statements;
};

export const analyzeClinicalNote = async (clinicalNote: string): Promise<ConditionScore[]> => {
  if (!clinicalNote.trim()) return [];

  const noteLower = clinicalNote.toLowerCase();
  const tokens = new Set(tokenizer(clinicalNote));

  const results: ConditionScore[] = Object.entries(targetConditionsKeywords).map(
    ([condition, keywords]) => {
      const exactMatches: string[] = [];
      const semanticMatches: string[] = [];

      keywords.forEach((keyword) => {
        const normalized = keyword.toLowerCase();
        if (noteLower.includes(normalized)) {
          exactMatches.push(keyword);
          return;
        }
        if (computeSemanticOverlap(tokens, keyword)) {
          semanticMatches.push(keyword);
        }
      });

      const exactWeight = 1.2;
      const semanticWeight = 0.6;
      const rawScore =
        exactMatches.length * exactWeight + semanticMatches.length * semanticWeight;
      const normalizedScore = Math.min(rawScore / Math.max(keywords.length, 1), 1);

      return {
        condition: condition as ChronicCondition,
        score: Number(normalizedScore.toFixed(3)),
        exactMatches,
        semanticMatches,
        rationale: explainRationale(condition as ChronicCondition, {
          exact: exactMatches,
          semantic: semanticMatches
        })
      };
    }
  );

  results.sort((a, b) => b.score - a.score);

  // Simulate the typical latency of a lightweight BERT inference for better UX feedback.
  await new Promise((resolve) => setTimeout(resolve, 450));

  return results;
};

