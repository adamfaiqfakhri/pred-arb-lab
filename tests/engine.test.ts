import { describe, expect, it } from 'vitest';
import {
  BOOK_DEPTH, FEE_PRESETS, PAIRS, annualizedRoi, breakevenContracts, evaluate, evaluateBookWalk,
  scoreResolutionRisk, sizeCurve, syntheticBook, takerFee, walkBook,
  type ArbInput, type ArbPair, type ArbResult,
} from '../src/engine';

const rate = (id: string) => {
  const preset = FEE_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown fee preset: ${id}`);
  return preset.rate;
};
const toInput = (p: ArbPair): ArbInput => ({
  yesAsk: p.yes.ask, noAsk: p.no.ask, yesRate: rate(p.yes.feeId), noRate: rate(p.no.feeId),
  contracts: p.contracts, days: p.days, slippageBps: p.slippageBps,
});
const pair1 = toInput(PAIRS[0]);

function expectClose(actual: ArbResult, expected: Partial<ArbResult>) {
  for (const [key, value] of Object.entries(expected)) {
    expect(actual[key as keyof ArbResult], key).toBeCloseTo(value as number, 9);
  }
}

describe('fees and net', () => {
  it('matches the pair #1 worked example', () => {
    expectClose(evaluate(pair1), {
      payout: 100, gross: 97, yesFee: 1.7472, noFee: 1.2495, totalFees: 2.9967,
      netBeforeSlippage: 0.0033, slippage: 0.097, net: -0.0937,
    });
  });

  it('charges the published fee on 100 contracts at 50c', () => {
    expect(takerFee(0.07, 100, 0.5)).toBeCloseTo(1.75, 9);
    expect(takerFee(0.11, 100, 0.5)).toBeCloseTo(2.75, 9);
  });

  it('returns zeros, not NaN, for non-positive sizes', () => {
    for (const contracts of [0, -10]) {
      for (const run of [evaluate, evaluateBookWalk]) {
        const { apr, ...dollars } = run({ ...pair1, contracts });
        expect(apr).toBeNull();
        expect(Object.values(dollars).every((v) => v === 0)).toBe(true);
      }
    }
  });

  it('has no APR without a positive holding period or capital', () => {
    for (const days of [0, -5]) expect(evaluate({ ...pair1, days }).apr).toBeNull();
    expect(annualizedRoi(1, 0, 30)).toBeNull();
    expect(annualizedRoi(1, 100, 365)).toBeCloseTo(0.01, 9);
  });
});

describe('book walk', () => {
  it('never beats top of book, and VWAP only rises with size', () => {
    const book = syntheticBook(0.48);
    let previous = 0;
    for (const size of [1, 250, 251, 750, 1500, 2500, BOOK_DEPTH]) {
      const { filled, vwap, topOfBook } = walkBook(book, size);
      expect(filled).toBe(size);
      expect(vwap).toBeGreaterThanOrEqual(topOfBook - 1e-9);
      expect(vwap).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = vwap;
    }
    expect(previous).toBeGreaterThan(0.48);
    expect(walkBook(book, BOOK_DEPTH + 1).filled).toBe(BOOK_DEPTH);
  });

  it('equals the quoted evaluation inside the first level', () => {
    expect(evaluateBookWalk(pair1)).toEqual(evaluate(pair1));
  });

  it('finds the largest size that breaks even', () => {
    expect(breakevenContracts(pair1)).toBe(0);
    expect(breakevenContracts({ ...pair1, slippageBps: 0 })).toBe(250);
  });

  it('spans the whole book in the size curve', () => {
    const curve = sizeCurve(pair1);
    expect([curve[0].contracts, curve[curve.length - 1].contracts]).toEqual([1, BOOK_DEPTH]);
    expect(curve.every((p) => p.walked <= p.quoted + 1e-9)).toBe(true);
  });
});

describe('demo snapshot', () => {
  it.each([
    [0, 'RED', 5, -0.0937],
    [1, 'AMBER', 1, -5.3895],
    [2, 'AMBER', 2, 3.2664],
    [3, 'GREEN', 0, -3.91675],
  ] as const)('pair %i is %s (score %i) with net %f', (index, level, score, net) => {
    const pair = PAIRS[index];
    expect(scoreResolutionRisk(pair.yes.rules, pair.no.rules)).toMatchObject({ level, score });
    expect(evaluate(toInput(pair)).net).toBeCloseTo(net, 6);
  });
});
