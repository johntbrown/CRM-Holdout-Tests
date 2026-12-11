export interface SrmCalculationInput {
  plannedTreatmentPct: number; // e.g., 90
  observedTreatment: number; // e.g., 9200
  observedHoldout: number; // e.g., 800
  alphaThreshold: number; // e.g., 0.0005 (Microsoft conservative)
}

export interface SrmCalculationResult {
  totalObserved: number;
  plannedTreatmentFrac: number;
  plannedHoldoutFrac: number;
  expectedTreatment: number;
  expectedHoldout: number;
  observedTreatmentPct: number;
  observedHoldoutPct: number;
  treatmentDelta: number;
  holdoutDelta: number;
  chiSquareTreatment: number;
  chiSquareHoldout: number;
  chiSquare: number;
  pValue: number;
  isMismatch: boolean;
  isValidInput: boolean;
  warningMessage?: string;
}

export interface SrmPreset {
  id: string;
  label: string;
  subtitle: string;
  plannedTreatmentPct: number;
  observedTreatment: number;
  observedHoldout: number;
  alphaThreshold: number;
  note: string;
}

export const SRM_PRESETS: SrmPreset[] = [
  {
    id: 'winback-10k',
    label: 'Winback 10k (Blog Example)',
    subtitle: '9,200 / 800 observed vs 90/10 planned',
    plannedTreatmentPct: 90,
    observedTreatment: 9200,
    observedHoldout: 800,
    alphaThreshold: 0.0005,
    note: 'Hypothetical winback experiment from the post: expected 9,000 and 1,000 yields χ² = 44.44 (p < 0.000001).',
  },
  {
    id: 'scale-200k',
    label: 'Scale Audit 200k',
    subtitle: '181,420 / 18,580 observed vs 90/10 planned',
    plannedTreatmentPct: 90,
    observedTreatment: 181420,
    observedHoldout: 18580,
    alphaThreshold: 0.0005,
    note: 'Matches the blog calculator illustration counts. True Pearson χ² is 112.02 (correcting the illustrative graphic’s 111.11).',
  },
  {
    id: 'clean-50k',
    label: 'Clean Holdout 50k',
    subtitle: '45,042 / 4,958 observed vs 90/10 planned',
    plannedTreatmentPct: 90,
    observedTreatment: 45042,
    observedHoldout: 4958,
    alphaThreshold: 0.0005,
    note: 'Minor natural sampling fluctuation (90.08% vs 9.92%) passes the SRM gate cleanly. Still verify suppression and join coverage.',
  },
];

/**
 * Complementary error function erfc(x) via Abramowitz & Stegun 7.1.26.
 * Max relative error < 1.5e-7 across all real x >= 0.
 */
export function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t *
                                  (1.48851587 +
                                    t * (-0.82215223 + t * 0.17087277))))))))
    );
  return x >= 0 ? ans : 2 - ans;
}

/**
 * Right-tail p-value for Chi-Square with 1 degree of freedom:
 * P(X^2 >= chi2) = erfc(sqrt(chi2 / 2))
 */
export function chiSquarePValueDf1(chi2: number): number {
  if (!Number.isFinite(chi2) || chi2 <= 0) return 1;
  return erfc(Math.sqrt(chi2 / 2));
}

export function calculateSrm(input: SrmCalculationInput): SrmCalculationResult {
  const plannedTreatmentPct = Math.min(99.9, Math.max(0.1, input.plannedTreatmentPct));
  const plannedTreatmentFrac = plannedTreatmentPct / 100;
  const plannedHoldoutFrac = 1 - plannedTreatmentFrac;

  const obsT = Math.max(0, Math.round(input.observedTreatment));
  const obsH = Math.max(0, Math.round(input.observedHoldout));
  const totalObserved = obsT + obsH;

  if (totalObserved === 0) {
    return {
      totalObserved: 0,
      plannedTreatmentFrac,
      plannedHoldoutFrac,
      expectedTreatment: 0,
      expectedHoldout: 0,
      observedTreatmentPct: 0,
      observedHoldoutPct: 0,
      treatmentDelta: 0,
      holdoutDelta: 0,
      chiSquareTreatment: 0,
      chiSquareHoldout: 0,
      chiSquare: 0,
      pValue: 1,
      isMismatch: false,
      isValidInput: false,
      warningMessage: 'Enter observed counts greater than zero to run the chi-square test.',
    };
  }

  const expectedTreatment = totalObserved * plannedTreatmentFrac;
  const expectedHoldout = totalObserved * plannedHoldoutFrac;

  const chiSquareTreatment = Math.pow(obsT - expectedTreatment, 2) / expectedTreatment;
  const chiSquareHoldout = Math.pow(obsH - expectedHoldout, 2) / expectedHoldout;
  const chiSquare = chiSquareTreatment + chiSquareHoldout;
  const pValue = chiSquarePValueDf1(chiSquare);

  const warningMessage =
    expectedTreatment < 5 || expectedHoldout < 5
      ? 'Expected count is below 5 in at least one group; chi-square approximation may be unreliable.'
      : undefined;

  return {
    totalObserved,
    plannedTreatmentFrac,
    plannedHoldoutFrac,
    expectedTreatment,
    expectedHoldout,
    observedTreatmentPct: (obsT / totalObserved) * 100,
    observedHoldoutPct: (obsH / totalObserved) * 100,
    treatmentDelta: obsT - expectedTreatment,
    holdoutDelta: obsH - expectedHoldout,
    chiSquareTreatment,
    chiSquareHoldout,
    chiSquare,
    pValue,
    isMismatch: pValue < input.alphaThreshold,
    isValidInput: true,
    warningMessage,
  };
}

export function formatPValue(p: number): string {
  if (p < 0.000001) return '< 0.000001';
  if (p < 0.0001) return '< 0.0001';
  if (p < 0.001) return p.toFixed(6);
  return p.toFixed(4);
}
