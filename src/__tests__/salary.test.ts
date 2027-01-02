import { describe, it, expect } from 'vitest';
import { newRegimeTax, estimateInHand, hikePct, ctcAfterHike, DEFAULT_INHAND } from '../services/tracker/salary';

describe('newRegimeTax (FY2025-26)', () => {
  it('is zero up to the 87A rebate limit (₹12L taxable)', () => {
    expect(newRegimeTax(1200000)).toBe(0);
    expect(newRegimeTax(800000)).toBe(0);
  });
  it('taxes a higher income across slabs (incl. cess)', () => {
    // 16L taxable: 4-8L@5%=20k, 8-12L@10%=40k, 12-16L@15%=60k → 120k ×1.04 = 124,800
    expect(newRegimeTax(1600000)).toBe(124800);
  });
  it('increases monotonically with income', () => {
    expect(newRegimeTax(2000000)).toBeGreaterThan(newRegimeTax(1600000));
    expect(newRegimeTax(3000000)).toBeGreaterThan(newRegimeTax(2000000));
  });
});

describe('estimateInHand', () => {
  it('returns a take-home below the CTC with a sane monthly figure', () => {
    const r = estimateInHand(1500000, DEFAULT_INHAND);
    expect(r.annualInHand).toBeGreaterThan(0);
    expect(r.annualInHand).toBeLessThan(r.ctc);
    expect(r.monthlyInHand).toBeCloseTo(r.annualInHand / 12, 5);
    expect(r.employeePf).toBeCloseTo(1500000 * 0.4 * 0.12, 5);
  });
  it('custom tax mode applies a flat effective rate to gross', () => {
    const r = estimateInHand(1000000, { ...DEFAULT_INHAND, taxMode: 'custom', customTaxRate: 0.1 });
    expect(r.incomeTax).toBeCloseTo(r.gross * 0.1, 5);
  });
  it('taxMode none yields no income tax', () => {
    expect(estimateInHand(3000000, { ...DEFAULT_INHAND, taxMode: 'none' }).incomeTax).toBe(0);
  });
  it('handles zero/garbage without NaN', () => {
    const r = estimateInHand(0, { ...DEFAULT_INHAND, basicPct: NaN });
    expect(r.annualInHand).toBe(0);
    expect(Number.isNaN(r.monthlyInHand)).toBe(false);
  });
});

describe('hike helpers', () => {
  it('computes a hike percentage', () => {
    expect(hikePct(1000000, 1300000)).toBe(30);
    expect(hikePct(0, 500000)).toBe(0);
  });
  it('applies a hike percentage', () => {
    expect(ctcAfterHike(1000000, 25)).toBe(1250000);
  });
});
