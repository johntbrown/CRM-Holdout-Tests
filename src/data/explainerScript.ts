export interface CaptionCue {
  id: string;
  chapterIndex: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface VideoChapter {
  index: number;
  id: string;
  title: string;
  shortTitle: string;
  startSec: number;
  endSec: number;
  summary: string;
  keyTakeaway: string;
  visualFocus: string;
}

export const TOTAL_DURATION_SEC = 168;

export const VIDEO_CHAPTERS: VideoChapter[] = [
  {
    index: 0,
    id: 'hook',
    title: 'Before You Trust That CRM Lift',
    shortTitle: 'The Quality Gate',
    startSec: 0,
    endSec: 18,
    summary:
      'Why positive CRM lift in Q1 planning can hide a broken holdout, and what a Sample Ratio Mismatch (SRM) actually signals.',
    keyTakeaway:
      'A clean SRM check is necessary before trusting incremental lift, though it does not prove validity on its own.',
    visualFocus: 'Checklist clipboard, mini SRM calculator widget, and channel icons on blueprint grid.',
  },
  {
    index: 1,
    id: 'holdout-mechanics',
    title: 'How CRM Holdout Testing Works',
    shortTitle: 'Holdout Mechanics',
    startSec: 18,
    endSec: 40,
    summary:
      'Splitting 100% of eligible customers into a 90% Treatment group and a 10% Suppressed Holdout to measure true incremental lift.',
    keyTakeaway:
      '4.2% vs 3.5% equals +0.7 percentage points absolute lift (+20% relative). Keep required service messages active for both groups.',
    visualFocus: 'Animated 90/10 split stream into Email, SMS, Push, In-App versus suppressed organic baseline.',
  },
  {
    index: 2,
    id: 'denominator-rule',
    title: 'What Belongs in the Denominator',
    shortTitle: 'Denominator Rule',
    startSec: 40,
    endSec: 58,
    summary:
      'Intention-to-treat discipline: one row per randomized customer with stable experiment ID, timestamp, and original variant.',
    keyTakeaway:
      'Keep unsubscribes, undelivered users, and non-purchasers in the denominator; track delivery separately and honor consent.',
    visualFocus: 'Immutable customer assignment ledger showing retained unsubscribed and non-purchase rows.',
  },
  {
    index: 3,
    id: 'srm-math',
    title: 'Calculating SRM in a Spreadsheet',
    shortTitle: 'Chi-Square Math',
    startSec: 58,
    endSec: 84,
    summary:
      'Running the Pearson Chi-Square goodness-of-fit test on observed vs expected counts, and why sample size makes small percentage gaps huge.',
    keyTakeaway:
      'In a 10,000-user 90/10 test, 9,200 vs 800 produces χ² = 44.44 (p < 0.000001). Microsoft recommends a conservative p < 0.0005 alert.',
    visualFocus: 'Light-slate SRM calculator window with animated 90/10 split bars and live spreadsheet formulas.',
  },
  {
    index: 4,
    id: 'root-causes',
    title: '5 Hidden Pitfalls Behind Broken Holdouts',
    shortTitle: '5 Root Causes',
    startSec: 84,
    endSec: 112,
    summary:
      'Exploring hashing flaws, message leakage, anonymous-to-known identity stitching, asymmetric delivery drops, and tracking lag.',
    keyTakeaway:
      'Distinguish risks carefully: message leakage contaminates treatment without changing counts; delivery drops trigger SRM only if they change inclusion.',
    visualFocus: 'Magnifying glass scanning a cracked pipeline with five coral-and-amber diagnostic cards.',
  },
  {
    index: 5,
    id: 'three-checkpoints',
    title: 'Reconcile 3 Checkpoints: Assignment to Analysis',
    shortTitle: '3 Checkpoints',
    startSec: 112,
    endSec: 132,
    summary:
      'Where did the missing customers go? Audit Assignment, Execution, and Analysis using an immutable LEFT JOIN and verified order feeds.',
    keyTakeaway:
      'Never filter Treatment to send-received against all Control, and never treat missing outcome data as automatic zero revenue.',
    visualFocus: 'Three-stage reconciliation diagram with SQL LEFT JOIN and order-feed completeness guard.',
  },
  {
    index: 6,
    id: 'ai-guardrails',
    title: 'How AI Should—and Shouldn’t—Help Audit',
    shortTitle: 'AI Guardrails',
    startSec: 132,
    endSec: 148,
    summary:
      'Using AI to draft reconciliation SQL and cluster error patterns while prohibiting silent row deletions or denominator edits.',
    keyTakeaway:
      'Keep the original assignment table immutable, inspect all generated SQL, and require analyst sign-off on any corrected dataset.',
    visualFocus: 'Split governance card contrasting safe AI diagnostics against prohibited silent dataset mutations.',
  },
  {
    index: 7,
    id: 'five-step-checklist',
    title: 'The 5-Step Launch Approval Checklist',
    shortTitle: '5-Step Checklist',
    startSec: 148,
    endSec: 168,
    summary:
      'Logging every diagnostic metric before promoting a rollout—and connecting trusted lift to retention scorecard owners.',
    keyTakeaway:
      'Do not promote an experiment solely because lift is positive. The first approval gate is whether the comparison deserves to be trusted.',
    visualFocus: 'Five connected checklist cards lighting up sequentially above the final integrity rule.',
  },
];

export const CAPTION_CUES: CaptionCue[] = [
  // Chapter 0: Hook (0 - 18s)
  {
    id: 'c0-1',
    chapterIndex: 0,
    startSec: 0.4,
    endSec: 5.8,
    text: 'Before you trust a positive lift number from a CRM holdout test, ask one critical question first.',
  },
  {
    id: 'c0-2',
    chapterIndex: 0,
    startSec: 6.0,
    endSec: 12.2,
    text: 'Do the customers in your final report actually match the randomized allocation you intended to run?',
  },
  {
    id: 'c0-3',
    chapterIndex: 0,
    startSec: 12.4,
    endSec: 17.8,
    text: 'Holiday cohorts, shifting rules, and overlapping campaigns easily create a Sample Ratio Mismatch—or SRM.',
  },

  // Chapter 1: Holdout Mechanics (18 - 40s)
  {
    id: 'c1-1',
    chapterIndex: 1,
    startSec: 18.4,
    endSec: 24.4,
    text: 'Here is how a clean CRM holdout works. Start with 100% of eligible customers and split them randomly.',
  },
  {
    id: 'c1-2',
    chapterIndex: 1,
    startSec: 24.6,
    endSec: 30.8,
    text: '90% enter Treatment and receive email, SMS, push, and in-app campaigns. 10% stay in a suppressed Holdout.',
  },
  {
    id: 'c1-3',
    chapterIndex: 1,
    startSec: 31.0,
    endSec: 36.2,
    text: 'If Treatment converts at 4.2% and Holdout at 3.5%, you see +0.7 percentage points absolute lift—or 20% relative.',
  },
  {
    id: 'c1-4',
    chapterIndex: 1,
    startSec: 36.4,
    endSec: 39.8,
    text: 'Required service messages continue for both groups—and SRM is the quality gate before celebrating.',
  },

  // Chapter 2: Denominator Rule (40 - 58s)
  {
    id: 'c2-1',
    chapterIndex: 2,
    startSec: 40.4,
    endSec: 46.2,
    text: 'What belongs in the holdout denominator? Exactly one row per randomized customer.',
  },
  {
    id: 'c2-2',
    chapterIndex: 2,
    startSec: 46.4,
    endSec: 52.4,
    text: 'Lock in a stable experiment ID, assignment timestamp, and assigned variant—even if someone unsubscribes or never buys.',
  },
  {
    id: 'c2-3',
    chapterIndex: 2,
    startSec: 52.6,
    endSec: 57.8,
    text: 'In intention-to-treat analysis, keep everyone in the denominator, track delivery separately, and honor all consent changes.',
  },

  // Chapter 3: SRM Math (58 - 84s)
  {
    id: 'c3-1',
    chapterIndex: 3,
    startSec: 58.4,
    endSec: 64.2,
    text: 'Never eyeball split percentages alone. As Microsoft Research showed, sample size matters dramatically.',
  },
  {
    id: 'c3-2',
    chapterIndex: 3,
    startSec: 64.4,
    endSec: 71.2,
    text: 'In a 10,000-customer winback test planned 90/10, observing 9,200 treatment and 800 control looks small—only 2 points off.',
  },
  {
    id: 'c3-3',
    chapterIndex: 3,
    startSec: 71.4,
    endSec: 78.2,
    text: 'Run the spreadsheet Chi-Square formula: expected 9,000 and 1,000 gives χ² = 44.44 and a p-value below 0.000001.',
  },
  {
    id: 'c3-4',
    chapterIndex: 3,
    startSec: 78.4,
    endSec: 83.8,
    text: 'Compare against a predeclared alert threshold like Microsoft’s conservative 0.0005—and always verify your formula math.',
  },

  // Chapter 4: 5 Root Causes (84 - 112s)
  {
    id: 'c4-1',
    chapterIndex: 4,
    startSec: 84.4,
    endSec: 89.8,
    text: 'When an SRM alert fires, stop measuring lift and inspect the pipeline for five common integrity failures.',
  },
  {
    id: 'c4-2',
    chapterIndex: 4,
    startSec: 90.0,
    endSec: 96.4,
    text: 'First, broken user ID hashing. Second, message leakage—which contaminates holdouts even without changing allocation counts.',
  },
  {
    id: 'c4-3',
    chapterIndex: 4,
    startSec: 96.6,
    endSec: 103.6,
    text: 'Third, anonymous-to-known identity stitching that moves guests into treatment when they sign in.',
  },
  {
    id: 'c4-4',
    chapterIndex: 4,
    startSec: 103.8,
    endSec: 111.6,
    text: 'Fourth, asymmetric delivery drops that alter observed counts—and fifth, delayed or dropped tracking events.',
  },

  // Chapter 5: 3 Checkpoints (112 - 132s)
  {
    id: 'c5-1',
    chapterIndex: 5,
    startSec: 112.2,
    endSec: 118.2,
    text: 'To find missing customers, reconcile three checkpoints: Assignment, Execution, and Analysis.',
  },
  {
    id: 'c5-2',
    chapterIndex: 5,
    startSec: 118.4,
    endSec: 125.2,
    text: 'Always LEFT JOIN your immutable assigned roster to outcomes—never filter Treatment to send-received against all Control.',
  },
  {
    id: 'c5-3',
    chapterIndex: 5,
    startSec: 125.4,
    endSec: 131.6,
    text: 'And remember: missing outcome data is not automatic zero revenue. Confirm order feed completeness first.',
  },

  // Chapter 6: AI Guardrails (132 - 148s)
  {
    id: 'c6-1',
    chapterIndex: 6,
    startSec: 132.2,
    endSec: 139.2,
    text: 'AI assistants can speed up audits by drafting reconciliation SQL, grouping errors, and spotting join coverage drops.',
  },
  {
    id: 'c6-2',
    chapterIndex: 6,
    startSec: 139.4,
    endSec: 147.6,
    text: 'Never let AI silently delete unmatched rows or edit the denominator. Keep assignments immutable and require analyst sign-off.',
  },

  // Chapter 7: 5-Step Checklist (148 - 168s)
  {
    id: 'c7-1',
    chapterIndex: 7,
    startSec: 148.2,
    endSec: 154.8,
    text: 'Before approving any rollout, run the five-step audit: Randomization, Suppression, Cross-Channel Delivery, SRM, and Lift.',
  },
  {
    id: 'c7-2',
    chapterIndex: 7,
    startSec: 155.0,
    endSec: 161.4,
    text: 'Log planned split, observed counts, chi-square, p-value, missing outcomes, contamination, and issue owners.',
  },
  {
    id: 'c7-3',
    chapterIndex: 7,
    startSec: 161.6,
    endSec: 167.6,
    text: 'A broken holdout destroys experiment validity. Audit the comparison first—then trust your incremental lift.',
  },
];

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatSrtTimestamp(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped % 1) * 1000);
  return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs
    .toString()
    .padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
}

export function generateSrtContent(): string {
  return CAPTION_CUES.map(
    (cue, idx) =>
      `${idx + 1}\n${formatSrtTimestamp(cue.startSec)} --> ${formatSrtTimestamp(cue.endSec)}\n${cue.text}\n`
  ).join('\n');
}

export function generateYoutubeDescription(): string {
  const chapterLines = VIDEO_CHAPTERS.map(
    (ch) => `${formatTimecode(ch.startSec)} ${ch.title}`
  ).join('\n');

  return `Before trusting the incremental lift from a CRM holdout test, verify that the customers in your final analysis actually match your randomized allocation.

In this explainer, we break down John Brown's CRM Holdout Integrity Checklist and Sample Ratio Mismatch (SRM) Calculator—covering intention-to-treat denominators, the exact spreadsheet Chi-Square formula, 5 common holdout failure modes, 3-checkpoint reconciliation, AI audit guardrails, and the 5-step launch approval gate.

Source Article:
https://www.johntbrown.org/post/the-crm-holdout-integrity-checklist-a-sample-ratio-mismatch-calculator

Chapters:
${chapterLines}

Spreadsheet SRM Formula (Excel / Google Sheets):
- Expected count (D2): =SUM($B$2:$B$3)*C2
- Cell Chi-Square (E2): =(B2-D2)^2/D2
- Total Chi-Square: =SUM(E2:E3)
- P-Value (df = 1): =CHISQ.DIST.RT(SUM(E2:E3),1)

Key Takeaways:
- Preserve one immutable row per randomized customer (include unsubscribes, non-deliveries, and zero-purchase outcomes).
- Never rely on eyeballing percentages alone—sample size determines statistical significance.
- Agree on a conservative alert threshold before launch (e.g., Microsoft Research's p < 0.0005).
- Audit Assignment, Execution, and Analysis with a LEFT JOIN before measuring lift.`;
}
