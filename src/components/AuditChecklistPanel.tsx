import React, { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';

interface ChecklistStep {
  id: string;
  num: string;
  title: string;
  summary: string;
  checks: string[];
}

const AUDIT_STEPS: ChecklistStep[] = [
  {
    id: 'randomization',
    num: '01',
    title: 'Randomization & Assignment',
    summary: 'Verify persistent user-level hashing and consistent group allocation across platforms.',
    checks: [
      'One immutable row per randomized customer_id with stable experiment_id and assigned_at',
      'No silent re-assignment when anonymous guests authenticate into known profiles',
    ],
  },
  {
    id: 'suppression',
    num: '02',
    title: 'Suppression & Exclusion Rules',
    summary: 'Confirm holdout users are suppressed from experiment marketing interventions only.',
    checks: [
      'Marketing journeys, ad-hoc blasts, and triggered promos respect the holdout list',
      'Required transactional and service communications continue for both groups',
    ],
  },
  {
    id: 'delivery',
    num: '03',
    title: 'Cross-Channel Delivery Audit',
    summary: 'Inspect email, SMS, mobile push, and in-app logs for holdout leakage or asymmetric drops.',
    checks: [
      'Delivery tracked as a separate diagnostic—never used to filter the Treatment denominator',
      'All unsubscribes and consent changes honored while retaining users in intention-to-treat analysis',
    ],
  },
  {
    id: 'srm',
    num: '04',
    title: 'Sample Ratio Mismatch (SRM) Check',
    summary: 'Run Pearson Chi-Square on observed vs expected counts before reading lift.',
    checks: [
      'Recorded planned split, observed counts, expected counts, chi-square statistic, and p-value',
      'Evaluated against a predeclared alert threshold (e.g., Microsoft’s conservative p < 0.0005)',
    ],
  },
  {
    id: 'incrementality',
    num: '05',
    title: 'Incrementality & Lift Approval',
    summary: 'Once the data is trustworthy, evaluate conversion, contribution, and guardrail metrics.',
    checks: [
      'Confirmed order feed completeness before filling genuine non-purchase outcomes with $0',
      'Logged known contamination, missing outcome counts, and named owners before rollout',
    ],
  },
];

const EXPORT_SCHEMA = [
  { field: 'experiment_id', type: 'STRING', purpose: 'Stable identifier tying all checkpoints to one test' },
  { field: 'customer_id', type: 'STRING', purpose: 'Unique randomized customer grain (1 row per customer)' },
  { field: 'assigned_variant', type: 'STRING', purpose: 'Immutable original bucket (treatment vs holdout)' },
  { field: 'assigned_at', type: 'TIMESTAMP', purpose: 'Exact timestamp when randomization occurred' },
  { field: 'eligibility_at_assignment', type: 'BOOLEAN', purpose: 'Confirms entry rules held at assignment time' },
  { field: 'attempted_send', type: 'BOOLEAN', purpose: 'Execution diagnostic: was a campaign send attempted' },
  { field: 'delivery_status', type: 'STRING', purpose: 'Delivered, bounced, suppressed, or unsubscribed' },
  { field: 'order_count', type: 'INTEGER', purpose: 'Orders within window after assignment timestamp' },
  { field: 'net_revenue', type: 'DECIMAL', purpose: 'Net contribution; fill $0 only after feed verification' },
  { field: 'outcome_data_available', type: 'BOOLEAN', purpose: 'Separates missing order feed data from true $0' },
];

const RECONCILIATION_SQL = `-- 3-Checkpoint CRM Holdout Reconciliation Query
-- Keeps the original randomized assignment table immutable
WITH assignments AS (
  SELECT
    experiment_id,
    customer_id,
    assigned_variant,
    assigned_at,
    eligibility_at_assignment
  FROM crm_experiment_assignments
  WHERE experiment_id = 'exp_q1_winback_2026'
),
execution_diag AS (
  SELECT
    customer_id,
    MAX(CASE WHEN attempted_send THEN 1 ELSE 0 END) AS attempted_send,
    MAX(delivery_status) AS delivery_status
  FROM crm_campaign_execution_logs
  WHERE experiment_id = 'exp_q1_winback_2026'
  GROUP BY customer_id
),
outcomes AS (
  SELECT
    customer_id,
    COUNT(order_id) AS order_count,
    SUM(net_revenue) AS net_revenue,
    TRUE AS outcome_data_available
  FROM verified_orders_feed
  WHERE order_timestamp >= TIMESTAMP '2026-01-01 00:00:00'
  GROUP BY customer_id
)
SELECT
  a.experiment_id,
  a.customer_id,
  a.assigned_variant,
  a.assigned_at,
  a.eligibility_at_assignment,
  COALESCE(e.attempted_send, 0) AS attempted_send,
  COALESCE(e.delivery_status, 'not_attempted') AS delivery_status,
  CASE WHEN o.outcome_data_available THEN o.order_count ELSE NULL END AS order_count,
  CASE WHEN o.outcome_data_available THEN o.net_revenue ELSE NULL END AS net_revenue,
  COALESCE(o.outcome_data_available, FALSE) AS outcome_data_available
FROM assignments a
LEFT JOIN execution_diag e ON a.customer_id = e.customer_id
LEFT JOIN outcomes o ON a.customer_id = o.customer_id;`;

export const AuditChecklistPanel: React.FC = () => {
  const [completedIds, setCompletedIds] = useState<string[]>(['randomization', 'suppression']);
  const [copiedSql, setCopiedSql] = useState(false);

  const toggleStep = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(RECONCILIATION_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Ignore
    }
  };

  const allVerified = completedIds.length === AUDIT_STEPS.length;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#F1F5F8]">
            The 5-Step CRM Holdout Integrity Checklist
          </h2>
          <p className="mt-1 text-sm text-[#9CB3C5]">
            Click each gate as your CRM and analytics teams verify assignment, suppression, delivery, SRM, and lift readiness.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#9BB2C4]">
          <span className="font-mono-tabular font-semibold text-[#55B8A8]">
            {completedIds.length} of {AUDIT_STEPS.length} gates verified
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setCompletedIds([])}
            className="flex items-center gap-1 text-[#9BB2C4] hover:text-white whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* 5 Connected Checklist Cards (Matched to Blog Image 5) */}
      <div className="relative grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {AUDIT_STEPS.map((step) => {
          const checked = completedIds.includes(step.id);
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => toggleStep(step.id)}
              aria-pressed={checked}
              className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                checked
                  ? 'border-[#55B8A8]/70 bg-[#1D3240]'
                  : 'border-[#2A3F52] bg-[#182735] hover:border-[#416079]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-semibold text-[#89A2B6]">
                    Step {step.num}
                  </span>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
                      checked
                        ? 'border-[#55B8A8] bg-[#55B8A8] text-[#11202B]'
                        : 'border-[#486278] bg-[#13202B] text-transparent group-hover:border-[#6B8AA3]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                </div>

                <h3 className="font-display mt-3 text-sm font-bold text-[#F1F5F8]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A3B9C9]">
                  {step.summary}
                </p>
              </div>

              <ul className="mt-4 space-y-2 border-t border-[#283E50] pt-3">
                {step.checks.map((c) => (
                  <li key={c} className="text-[11px] leading-snug text-[#8BA3B6]">
                    • {c}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Signature Teal Takeaway Banner (Matched to Blog Image 5 Footer) */}
      <div
        className={`rounded-xl border px-5 py-4 text-center text-sm font-semibold transition-colors ${
          allVerified
            ? 'border-[#55B8A8] bg-[#1A3840] text-[#DDF7F2]'
            : 'border-[#38988E]/50 bg-[#172836] text-[#DCE7F0]'
        }`}
      >
        {allVerified
          ? 'All 5 Integrity Gates Verified — Ready to Evaluate Incremental Conversion, Contribution & Guardrails'
          : 'A Broken Holdout Destroys Experiment Validity — Always Audit First Before Trusting Reported Lift'}
      </div>

      {/* Practical 10-Column Export Schema + SQL Reconciliation Starter */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 10-Column Export Schema */}
        <div className="rounded-xl border border-[#283D4F] bg-[#15222E] p-5 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-[#F1F5F8]">
            Practical Audit Export Schema (10 Columns)
          </h3>
          <p className="mt-1 text-xs text-[#95ADC0]">
            Minimum customer-level export required to reconcile Assignment, Execution, and Analysis without silent drops.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#283D4F] text-[#839CB0]">
                  <th className="py-2 pr-3 font-mono font-medium">Column</th>
                  <th className="py-2 pr-3 font-mono font-medium">Type</th>
                  <th className="py-2 font-medium">Role in Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#203242]">
                {EXPORT_SCHEMA.map((col) => (
                  <tr key={col.field}>
                    <td className="py-2 pr-3 font-mono text-[#66CEBD]">{col.field}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-[#89A1B4]">{col.type}</td>
                    <td className="py-2 text-[#C4D5E2]">{col.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: SQL LEFT JOIN Reconciliation Query */}
        <div className="flex flex-col rounded-xl border border-[#283D4F] bg-[#15222E] p-5 lg:col-span-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#F1F5F8]">
                3-Checkpoint SQL Reconciliation Template
              </h3>
              <p className="mt-1 text-xs text-[#95ADC0]">
                Preserves every assigned customer via LEFT JOIN and separates missing order feed data from $0 revenue.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="flex items-center gap-1.5 rounded-lg border border-[#345066] bg-[#1B2C3B] px-3 py-1.5 text-xs font-medium text-[#EDF3F7] hover:border-[#55B8A8] hover:text-[#55B8A8] whitespace-nowrap shrink-0"
            >
              {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedSql ? 'Copied SQL' : 'Copy SQL'}
            </button>
          </div>

          <pre className="mt-4 flex-1 overflow-x-auto rounded-lg border border-[#223444] bg-[#0F1922] p-4 font-mono text-[11.5px] leading-relaxed text-[#C9DCE8]">
            <code>{RECONCILIATION_SQL}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
