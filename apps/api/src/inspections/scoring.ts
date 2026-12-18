export type Criterion = { id: string; textAr: string; textEn?: string; weight: number; critical?: boolean };
export type Response = 'pass' | 'fail' | 'na';

/** BR-004: فشل أي معيار حرج يمنع الاعتماد مهما كانت الدرجة. */
export function hasCriticalFailure(
  criteria: Criterion[],
  answers: { criterionAr: string | null; response: Response }[],
): boolean {
  const critical = new Set(criteria.filter((c) => c.critical).map((c) => c.textAr));
  return answers.some((a) => a.response === 'fail' && a.criterionAr !== null && critical.has(a.criterionAr));
}

/** Σ(weight × pass) / Σ(أوزان البنود المنطبقة) كنسبة من 100. null لو كل البنود na. */
export function calculateScore(items: { weight: number; response: Response }[]): number | null {
  let passed = 0;
  let applicable = 0;
  for (const { weight, response } of items) {
    if (response === 'na') continue;
    applicable += weight;
    if (response === 'pass') passed += weight;
  }
  if (applicable === 0) return null;
  return Math.round((passed / applicable) * 10_000) / 100;
}
