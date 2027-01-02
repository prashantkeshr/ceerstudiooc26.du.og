// Local, deterministic salary / CTC helpers. No network, no advice — a
// transparent estimator the user can sanity-check against their own payslip.
// Income-tax estimate uses the India new-regime slabs effective FY 2025-26.

export interface InHandOptions {
  /** Basic pay as a fraction of CTC (the rest is allowances/benefits). */
  basicPct: number;
  /** Whether the employer PF contribution is counted inside the quoted CTC. */
  employerPfInCtc: boolean;
  /** Annual professional tax (state levy; ~₹2,400 in many states). */
  professionalTaxAnnual: number;
  /** How to estimate income tax. */
  taxMode: 'new-regime' | 'none' | 'custom';
  /** Effective tax rate (0–1) when taxMode = 'custom'. */
  customTaxRate?: number;
}

export const DEFAULT_INHAND: InHandOptions = {
  basicPct: 0.4,
  employerPfInCtc: true,
  professionalTaxAnnual: 2400,
  taxMode: 'new-regime',
};

const NEW_REGIME_SLABS: { upto: number; rate: number }[] = [
  { upto: 400000, rate: 0 },
  { upto: 800000, rate: 0.05 },
  { upto: 1200000, rate: 0.1 },
  { upto: 1600000, rate: 0.15 },
  { upto: 2000000, rate: 0.2 },
  { upto: 2400000, rate: 0.25 },
  { upto: Infinity, rate: 0.3 },
];

const STANDARD_DEDUCTION = 75000;
const REBATE_87A_LIMIT = 1200000; // taxable income up to this → tax rebated to 0

/** India new-regime income tax (incl. 4% cess) on a taxable income, FY 2025-26. */
export function newRegimeTax(taxableIncome: number): number {
  const taxable = Math.max(0, taxableIncome);
  if (taxable <= REBATE_87A_LIMIT) return 0; // section 87A rebate
  let tax = 0;
  let prev = 0;
  for (const slab of NEW_REGIME_SLABS) {
    if (taxable > prev) {
      const band = Math.min(taxable, slab.upto) - prev;
      tax += band * slab.rate;
      prev = slab.upto;
    } else break;
  }
  return Math.round(tax * 1.04); // 4% health & education cess
}

export interface InHandResult {
  ctc: number;
  basic: number;
  employerPf: number;
  gratuity: number;
  gross: number; // annual gross (what's taxable/payable to you before deductions)
  employeePf: number;
  incomeTax: number;
  professionalTax: number;
  annualInHand: number;
  monthlyInHand: number;
}

/** Estimate annual & monthly take-home from an annual CTC. */
export function estimateInHand(ctc: number, opts: InHandOptions = DEFAULT_INHAND): InHandResult {
  const safeCtc = Math.max(0, ctc);
  const basic = safeCtc * clamp01(opts.basicPct);
  const employerPf = opts.employerPfInCtc ? basic * 0.12 : 0;
  const gratuity = basic * 0.0481; // ~15/26 days per year, accrued
  const gross = Math.max(0, safeCtc - employerPf - gratuity);
  const employeePf = basic * 0.12;

  let incomeTax = 0;
  if (opts.taxMode === 'new-regime') incomeTax = newRegimeTax(gross - STANDARD_DEDUCTION);
  else if (opts.taxMode === 'custom') incomeTax = gross * clamp01(opts.customTaxRate ?? 0);

  const professionalTax = Math.max(0, opts.professionalTaxAnnual);
  const annualInHand = Math.max(0, gross - employeePf - incomeTax - professionalTax);
  return {
    ctc: safeCtc, basic, employerPf, gratuity, gross,
    employeePf, incomeTax, professionalTax,
    annualInHand, monthlyInHand: annualInHand / 12,
  };
}

/** Percentage increase from `current` CTC to `next` CTC (0 when current is 0). */
export function hikePct(current: number, next: number): number {
  if (current <= 0) return 0;
  return Math.round(((next - current) / current) * 1000) / 10;
}

/** The CTC that results from applying a hike percentage to a current CTC. */
export function ctcAfterHike(current: number, pct: number): number {
  return Math.round(current * (1 + pct / 100));
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}
