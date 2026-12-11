import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, RotateCcw } from 'lucide-react';
import { SRM_PRESETS, calculateSrm, formatPValue } from '../utils/srmMath';

const THRESHOLD_OPTIONS = [
  { value: 0.0005, label: '0.0005 (Microsoft Conservative)' },
  { value: 0.001, label: '0.001 (Strict)' },
  { value: 0.01, label: '0.01 (Standard)' },
  { value: 0.05, label: '0.05 (Illustrative)' },
];

export const SrmCalculatorPanel: React.FC = () => {
  const [activePresetId, setActivePresetId] = useState<string>('winback-10k');
  const [plannedTreatmentPct, setPlannedTreatmentPct] = useState<number>(90);
  const [observedTreatment, setObservedTreatment] = useState<number>(9200);
  const [observedHoldout, setObservedHoldout] = useState<number>(800);
  const [alphaThreshold, setAlphaThreshold] = useState<number>(0.0005);
  const [copiedFormula, setCopiedFormula] = useState(false);

  const result = useMemo(
    () =>
      calculateSrm({
        plannedTreatmentPct,
        observedTreatment,
        observedHoldout,
        alphaThreshold,
      }),
    [alphaThreshold, observedHoldout, observedTreatment, plannedTreatmentPct]
  );

  const applyPreset = (presetId: string) => {
    const preset = SRM_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setPlannedTreatmentPct(preset.plannedTreatmentPct);
    setObservedTreatment(preset.observedTreatment);
    setObservedHoldout(preset.observedHoldout);
    setAlphaThreshold(preset.alphaThreshold);
  };

  const activePreset = SRM_PRESETS.find((p) => p.id === activePresetId);

  const spreadsheetText = [
    `Treatment Observed (B2): ${observedTreatment}\tPlanned Fraction (C2): ${(plannedTreatmentPct / 100).toFixed(4)}`,
    `Holdout Observed (B3): ${observedHoldout}\tPlanned Fraction (C3): ${((100 - plannedTreatmentPct) / 100).toFixed(4)}`,
    `Expected Treatment (D2): =SUM($B$2:$B$3)*C2`,
    `Expected Holdout (D3): =SUM($B$2:$B$3)*C3`,
    `Treatment Cell Chi-Sq (E2): =(B2-D2)^2/D2`,
    `Holdout Cell Chi-Sq (E3): =(B3-D3)^2/D3`,
    `Chi-Square Statistic: =SUM(E2:E3)`,
    `P-Value (df = 1): =CHISQ.DIST.RT(SUM(E2:E3),1)`,
  ].join('\n');

  const handleCopyFormulas = async () => {
    try {
      await navigator.clipboard.writeText(spreadsheetText);
      setCopiedFormula(true);
      setTimeout(() => setCopiedFormula(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted sandboxes
    }
  };

  return (
    <div className="space-y-6">
      {/* Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#F1F5F8]">
            Interactive Sample Ratio Mismatch Calculator
          </h2>
          <p className="mt-1 text-sm text-[#9CB3C5]">
            Test observed CRM holdout counts against planned allocation using Pearson’s Chi-Square goodness-of-fit test (df = 1).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#162430] p-1 border border-[#273B4C]">
          {SRM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activePresetId === preset.id
                  ? 'bg-[#38988E] text-[#0E1A22]'
                  : 'text-[#B2C5D4] hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Light-Slate Calculator Window (Faithful to Blog Image 3!) */}
      <div className="overflow-hidden rounded-xl border border-[#C8D4DE] bg-[#F2F5F7] text-[#1A2B38] shadow-xl">
        {/* Top Deep Navy Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#254257] px-6 py-4 text-white">
          <div>
            <h3 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
              SAMPLE RATIO MISMATCH (SRM) CALCULATOR
            </h3>
            <p className="text-xs text-[#BCD0DF]">
              Verify CRM Holdout Integrity & Randomization Validity
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="srm-threshold" className="text-xs text-[#C6D8E5] whitespace-nowrap">
              Alert Threshold:
            </label>
            <select
              id="srm-threshold"
              value={alphaThreshold}
              onChange={(e) => setAlphaThreshold(Number(e.target.value))}
              className="rounded-md border border-[#42657E] bg-[#1B3243] px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#55B8A8] focus:outline-none"
            >
              {THRESHOLD_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  p &lt; {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Two-Column Calculator Body */}
        <div className="grid gap-6 p-6 lg:grid-cols-12">
          {/* Left Inputs Card */}
          <div className="rounded-xl border border-[#D4DFE7] bg-white p-5 lg:col-span-4">
            <div className="text-xs font-bold tracking-wide text-[#254257]">
              PLANNED ALLOCATION RATIO
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="planned-treatment" className="block text-xs font-medium text-[#5B7082]">
                  Treatment (%)
                </label>
                <input
                  id="planned-treatment"
                  type="number"
                  min={1}
                  max={99}
                  step={0.5}
                  value={plannedTreatmentPct}
                  onChange={(e) => {
                    setActivePresetId('');
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) setPlannedTreatmentPct(Math.min(99.9, Math.max(0.1, v)));
                  }}
                  className="font-mono-tabular mt-1.5 w-full rounded-md border border-[#C6D4DF] bg-[#F5F8FA] px-3 py-2 text-sm font-semibold text-[#1A2B38] focus:border-[#38988E] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="planned-holdout" className="block text-xs font-medium text-[#5B7082]">
                  Holdout (%)
                </label>
                <input
                  id="planned-holdout"
                  type="number"
                  readOnly
                  value={Number((100 - plannedTreatmentPct).toFixed(2))}
                  className="font-mono-tabular mt-1.5 w-full rounded-md border border-[#DCE5EC] bg-[#EEF3F6] px-3 py-2 text-sm font-semibold text-[#516678]"
                />
              </div>
            </div>

            <div className="mt-6 text-xs font-bold tracking-wide text-[#254257]">
              OBSERVED SAMPLE COUNTS
            </div>

            <div className="mt-3 space-y-3.5">
              <div>
                <label htmlFor="obs-treatment" className="block text-xs font-medium text-[#5B7082]">
                  Treatment (Target Users)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="obs-treatment"
                    type="number"
                    min={0}
                    value={observedTreatment}
                    onChange={(e) => {
                      setActivePresetId('');
                      setObservedTreatment(Math.max(0, Math.round(Number(e.target.value) || 0)));
                    }}
                    className="font-mono-tabular w-full rounded-md border border-[#C6D4DF] bg-[#F5F8FA] py-2 pr-14 pl-3 text-sm font-semibold text-[#1A2B38] focus:border-[#38988E] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#6B8092]">
                    users
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="obs-holdout" className="block text-xs font-medium text-[#5B7082]">
                  Holdout (Control Users)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="obs-holdout"
                    type="number"
                    min={0}
                    value={observedHoldout}
                    onChange={(e) => {
                      setActivePresetId('');
                      setObservedHoldout(Math.max(0, Math.round(Number(e.target.value) || 0)));
                    }}
                    className="font-mono-tabular w-full rounded-md border border-[#C6D4DF] bg-[#F5F8FA] py-2 pr-14 pl-3 text-sm font-semibold text-[#1A2B38] focus:border-[#38988E] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#6B8092]">
                    users
                  </span>
                </div>
              </div>

              <div className="border-t border-[#E4EBF0] pt-3">
                <div className="flex items-center justify-between text-xs text-[#5B7082]">
                  <span>Total Sample Size</span>
                  <span className="font-mono-tabular text-sm font-bold text-[#1A2B38]">
                    {result.totalObserved.toLocaleString()} users
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Diagnostic Results Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#D4DFE7] bg-white lg:col-span-8">
            <div>
              {/* Status Banner (Dual-Coded Icon + Explicit Label) */}
              <div
                className={`flex items-center justify-center gap-2.5 px-5 py-3.5 text-sm font-extrabold tracking-wide ${
                  !result.isValidInput
                    ? 'bg-[#364B5C] text-[#DCE6EE]'
                    : result.isMismatch
                      ? 'bg-[#254257] text-[#E6B35A]'
                      : 'bg-[#1D4A45] text-[#84E7D7]'
                }`}
              >
                {!result.isValidInput ? (
                  <span>ENTER SAMPLE COUNTS TO RUN DIAGNOSTIC</span>
                ) : result.isMismatch ? (
                  <>
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>SAMPLE RATIO MISMATCH DETECTED</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>NO STATISTICALLY SIGNIFICANT SRM DETECTED</span>
                  </>
                )}
              </div>

              <div className="p-5">
                {/* Numeric Chi-Square & P-Value Grid */}
                <div className="grid grid-cols-1 gap-4 border-b border-[#E4EBF0] pb-5 sm:grid-cols-2">
                  <div>
                    <div className="text-xs font-medium text-[#5B7082]">
                      Pearson Chi-Square Statistic (df = 1)
                    </div>
                    <div className="font-mono-tabular mt-1 text-3xl font-bold text-[#162734]">
                      {result.isValidInput ? result.chiSquare.toFixed(2) : '—'}
                    </div>
                    <div className="mt-1 text-xs text-[#6B8092]">
                      Expected:{' '}
                      <span className="font-mono-tabular font-medium text-[#2A3F4F]">
                        {Math.round(result.expectedTreatment).toLocaleString()}
                      </span>{' '}
                      /
                      <span className="font-mono-tabular font-medium text-[#2A3F4F]">
                        {' '}
                        {Math.round(result.expectedHoldout).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="sm:border-l sm:border-[#E4EBF0] sm:pl-5">
                    <div className="text-xs font-medium text-[#5B7082]">
                      p-value (Threshold: p &lt; {alphaThreshold})
                    </div>
                    <div
                      className={`font-mono-tabular mt-1 text-3xl font-bold ${
                        result.isMismatch ? 'text-[#B8432E]' : 'text-[#1E7C71]'
                      }`}
                    >
                      {result.isValidInput ? formatPValue(result.pValue) : '—'}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#5B7082]">
                      {result.isValidInput
                        ? result.isMismatch
                          ? 'Highly significant allocation discrepancy'
                          : 'Within expected sampling variation'
                        : 'Awaiting valid counts'}
                    </div>
                  </div>
                </div>

                {/* Explicit Verdict Message */}
                {result.isValidInput && (
                  <div
                    className={`mt-4 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
                      result.isMismatch
                        ? 'border-[#E7B5AB] bg-[#FCECE9] text-[#8E2A1C]'
                        : 'border-[#B2DFD7] bg-[#EAF7F5] text-[#17574F]'
                    }`}
                  >
                    <span className="font-bold">
                      {result.isMismatch ? 'FAIL:' : 'PASS:'}
                    </span>{' '}
                    Observed split ({result.observedTreatmentPct.toFixed(2)}% vs{' '}
                    {result.observedHoldoutPct.toFixed(2)}%) compared to planned{' '}
                    {plannedTreatmentPct.toFixed(1)}% / {(100 - plannedTreatmentPct).toFixed(1)}%.{' '}
                    {result.isMismatch
                      ? 'Stop before interpreting conversion lift and reconcile Assignment, Execution, and Analysis.'
                      : 'A clean SRM check is necessary, but still verify holdout suppression, consent handling, and join coverage.'}
                  </div>
                )}

                {result.warningMessage && (
                  <div className="mt-3 rounded-lg border border-[#E7CE98] bg-[#FDF6E4] px-3.5 py-2 text-xs text-[#7E5410]">
                    {result.warningMessage}
                  </div>
                )}

                {/* Visual Expected vs Observed Split Bars */}
                {result.isValidInput && (
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5B7082]">
                      <span>Expected vs Observed Split</span>
                      <span>Treatment · Holdout</span>
                    </div>

                    {/* Expected Bar */}
                    <div className="grid grid-cols-[110px_1fr] items-center gap-3">
                      <span className="text-right text-xs font-semibold text-[#2A3F4F]">
                        Expected Split:
                      </span>
                      <div className="flex h-10 w-full overflow-hidden rounded-md bg-[#E1E9EE]">
                        <div
                          style={{ width: `${plannedTreatmentPct}%` }}
                          className="flex flex-col items-center justify-center bg-[#38988E] px-2 text-white"
                        >
                          <span className="font-mono-tabular text-xs font-bold">
                            {plannedTreatmentPct.toFixed(1)}%
                          </span>
                          <span className="font-mono-tabular text-[10px] opacity-85">
                            ({Math.round(result.expectedTreatment).toLocaleString()})
                          </span>
                        </div>
                        <div
                          style={{ width: `${100 - plannedTreatmentPct}%` }}
                          className="flex min-w-[68px] flex-col items-center justify-center bg-[#D5DFE6] px-1.5 text-[#1A2B38]"
                        >
                          <span className="font-mono-tabular text-xs font-bold">
                            {(100 - plannedTreatmentPct).toFixed(1)}%
                          </span>
                          <span className="font-mono-tabular text-[10px] text-[#516678]">
                            ({Math.round(result.expectedHoldout).toLocaleString()})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Observed Bar with Amber Highlight Ring when Mismatch */}
                    <div className="grid grid-cols-[110px_1fr] items-center gap-3">
                      <span className="text-right text-xs font-semibold text-[#2A3F4F]">
                        Observed Split:
                      </span>
                      <div className="flex h-10 w-full overflow-hidden rounded-md bg-[#E1E9EE]">
                        <div
                          style={{ width: `${result.observedTreatmentPct}%` }}
                          className="flex flex-col items-center justify-center bg-[#38988E] px-2 text-white"
                        >
                          <span className="font-mono-tabular text-xs font-bold">
                            {result.observedTreatmentPct.toFixed(2)}%
                          </span>
                          <span className="font-mono-tabular text-[10px] opacity-85">
                            ({observedTreatment.toLocaleString()})
                          </span>
                        </div>
                        <div
                          style={{ width: `${result.observedHoldoutPct}%` }}
                          className={`flex min-w-[68px] flex-col items-center justify-center px-1.5 ${
                            result.isMismatch
                              ? 'border-2 border-[#D99B38] bg-[#F7E1BE] text-[#7D430C]'
                              : 'bg-[#D5DFE6] text-[#1A2B38]'
                          }`}
                        >
                          <span className="font-mono-tabular text-xs font-bold">
                            {result.observedHoldoutPct.toFixed(2)}%
                          </span>
                          <span className="font-mono-tabular text-[10px]">
                            ({observedHoldout.toLocaleString()})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EBF0] bg-[#F7FAFC] px-5 py-3">
              <p className="max-w-md text-xs text-[#5B7082]">
                {activePreset
                  ? activePreset.note
                  : 'Formula assumes independent randomized units, fixed allocation probabilities, and expected counts ≥ 5.'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('winback-10k')}
                  className="flex items-center gap-1.5 rounded-md border border-[#C6D4DF] bg-white px-3 py-1.5 text-xs font-medium text-[#2A3F4F] hover:bg-[#EEF3F6] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Example
                </button>
                <button
                  type="button"
                  onClick={handleCopyFormulas}
                  className="flex items-center gap-1.5 rounded-md bg-[#38988E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2F847B] whitespace-nowrap shrink-0"
                >
                  {copiedFormula ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedFormula ? 'Copied Sheet Formulas' : 'Copy Sheet Formulas'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Spreadsheet Formula Reference Strip */}
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            label: 'Expected Count (D2, copy to D3)',
            formula: '=SUM($B$2:$B$3)*C2',
            detail: 'Multiplies total observed customers by planned allocation fraction.',
          },
          {
            label: 'Cell Chi-Square (E2, copy to E3)',
            formula: '=(B2-D2)^2/D2',
            detail: 'Squared deviation between observed and expected divided by expected.',
          },
          {
            label: 'Right-Tail P-Value (df = 1)',
            formula: '=CHISQ.DIST.RT(SUM(E2:E3),1)',
            detail: 'Compare against predeclared alert threshold (e.g., 0.0005).',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-[#263B4D] bg-[#16232F] p-4"
          >
            <div className="text-xs font-medium text-[#8EA6B8]">{item.label}</div>
            <div className="font-mono-tabular mt-1.5 text-sm font-semibold text-[#66CEBD]">
              {item.formula}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9BB2C4]">{item.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
