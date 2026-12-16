export type SchemeMatchState =
  | 'matches'
  | 'need_answers'
  | 'paper_needed'
  | 'not_for_you';

export interface BilingualSchemeCopy {
  name: string;
  benefit: string;
  summary: string;
  whyMatch: string;
  whyNot?: string;
  formTitle?: string;
  steps?: string[];
}

export interface SchemeDefinition {
  id: string;
  categoryId?: string;
  category?: string;
  rules?: Record<string, string[] | undefined>;
  requiredDocIds?: string[];
  en: BilingualSchemeCopy;
  hi: BilingualSchemeCopy;
}

export interface DocStatusRecord {
  id: string;
  ready: boolean;
}

export interface EvaluatedScheme {
  scheme: SchemeDefinition;
  state: SchemeMatchState;
  missingAnswersCount: number;
  missingDocs: string[];
  failedRules: string[];
}

export function getSchemeCategoryId(scheme: SchemeDefinition): string {
  return scheme.categoryId || scheme.category || 'farming';
}

export function evaluateScheme(
  scheme: SchemeDefinition,
  answers: Record<string, string>,
  documents: DocStatusRecord[]
): EvaluatedScheme {
  const rules = scheme.rules || {};
  const ruleKeys = Object.keys(rules);
  const failedRules: string[] = [];
  let missingAnswersCount = 0;

  for (const key of ruleKeys) {
    const allowedValues = rules[key];
    if (!allowedValues || allowedValues.length === 0) {
      continue;
    }
    const userVal = answers[key];

    if (!userVal || userVal === 'skipped' || userVal === 'unsure') {
      missingAnswersCount += 1;
    } else if (!allowedValues.includes(userVal)) {
      failedRules.push(key);
    }
  }

  const readyDocSet = new Set(documents.filter((d) => d.ready).map((d) => d.id));
  const missingDocs = (scheme.requiredDocIds || []).filter((id) => !readyDocSet.has(id));

  let state: SchemeMatchState = 'matches';
  if (failedRules.length > 0) {
    state = 'not_for_you';
  } else if (missingAnswersCount > 0) {
    state = 'need_answers';
  } else if (missingDocs.length > 0) {
    state = 'paper_needed';
  }

  return {
    scheme,
    state,
    missingAnswersCount,
    missingDocs,
    failedRules,
  };
}

export const SCHEME_STATE_ORDER: Record<SchemeMatchState, number> = {
  matches: 0,
  need_answers: 1,
  paper_needed: 2,
  not_for_you: 3,
};

export function sortEvaluatedSchemes(items: EvaluatedScheme[]): EvaluatedScheme[] {
  return [...items].sort((a, b) => SCHEME_STATE_ORDER[a.state] - SCHEME_STATE_ORDER[b.state]);
}

export function buildResultsNarration(
  evaluated: EvaluatedScheme[],
  lang: 'en' | 'hi',
  resultsCopy: {
    matchesCountSuffix: string;
    emptyShown: string;
    voiceSelectHint: string;
    emptyHiddenHint: string;
    govDisclaimer: string;
    statuses: Record<SchemeMatchState, string>;
  }
): string {
  const sorted = sortEvaluatedSchemes(evaluated);
  const visible = sorted.filter((item) => item.state !== 'not_for_you');
  const hidden = sorted.filter((item) => item.state === 'not_for_you');

  if (visible.length === 0) {
    const hiddenLine = hidden.length > 0 ? ` ${resultsCopy.emptyHiddenHint}` : '';
    return `${resultsCopy.emptyShown}.${hiddenLine} ${resultsCopy.govDisclaimer}`;
  }

  const intro = `${visible.length} ${resultsCopy.matchesCountSuffix}.`;
  const schemeLines = visible
    .map((item, idx) => {
      const copy = item.scheme[lang] || item.scheme.en;
      const statusWord = resultsCopy.statuses[item.state];
      return `${idx + 1}. ${copy.name}, ${statusWord}, ${copy.benefit} — ${copy.summary}.`;
    })
    .join(' ');

  return `${intro} ${schemeLines} ${resultsCopy.voiceSelectHint} ${resultsCopy.govDisclaimer}`;
}

