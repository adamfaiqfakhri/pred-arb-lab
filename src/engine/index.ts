import snapshot from '../../data/pairs.json';

export interface FeePreset { id: string; label: string; rate: number }
export const FEE_PRESETS: FeePreset[] = [
  { id: 'kalshi-taker', label: 'Kalshi taker', rate: 0.07 },
  { id: 'kalshi-maker', label: 'Kalshi maker', rate: 0.0175 },
  { id: 'polyus-base', label: 'Polymarket US, under $10k/30d', rate: 0.11 },
  { id: 'polyus-high', label: 'Polymarket US, $250k+/30d', rate: 0.0695 },
  { id: 'polyintl-standard', label: 'Polymarket Intl, sports/finance/tech/elections', rate: 0.05 },
  { id: 'polyintl-low', label: 'Polymarket Intl, crypto/econ/weather', rate: 0.01 },
  { id: 'polyintl-geo', label: 'Polymarket Intl, geopolitics', rate: 0 },
];
export const FEE_PRESETS_AS_OF = 'Dec 2026';

export interface BookLevel { price: number; size: number }
export interface ResolutionRules { oracle: string; cutoff: string; rounding: string }
export interface Leg { venue: string; ask: number; feeId: string; rules: ResolutionRules }
export interface ArbPair { id: string; title: string; category: string; yes: Leg; no: Leg; contracts: number; days: number; slippageBps: number }

export const SNAPSHOT_LABEL: string = snapshot.label;
export const PAIRS: ArbPair[] = snapshot.pairs;

export interface ArbInput { yesAsk: number; noAsk: number; yesRate: number; noRate: number; contracts: number; days: number; slippageBps: number }
export interface ArbResult {
  payout: number;
  yesCost: number; noCost: number; gross: number;
  yesFee: number; noFee: number; totalFees: number;
  slippage: number;
  allIn: number;
  netBeforeSlippage: number;
  net: number;
  apr: number | null;
}

/** Quadratic taker fee in dollars. Left unrounded: real venues round per fill, so actual fees can be slightly higher. */
export function takerFee(rate: number, contracts: number, price: number): number {
  return contracts > 0 ? rate * contracts * price * (1 - price) : 0;
}

export function annualizedRoi(net: number, capital: number, days: number): number | null {
  return days > 0 && capital > 0 ? (net / capital) * (365 / days) : null;
}

function fillLevels(book: BookLevel[], contracts: number): BookLevel[] {
  const fills: BookLevel[] = [];
  let left = contracts;
  for (const { price, size } of book) {
    if (!(left > 0)) break; // negated so NaN also stops
    const take = Math.min(left, size);
    fills.push({ price, size: take });
    left -= take;
  }
  return fills;
}

const sum = (fills: BookLevel[], value: (f: BookLevel) => number) => fills.reduce((total, f) => total + value(f), 0);

function settle(input: ArbInput, yesBook: BookLevel[], noBook: BookLevel[]): ArbResult {
  const yes = fillLevels(yesBook, input.contracts);
  const no = fillLevels(noBook, input.contracts);
  const payout = sum(yes, (f) => f.size); // both books have the same depth, so the legs always fill equally
  const yesCost = sum(yes, (f) => f.size * f.price);
  const noCost = sum(no, (f) => f.size * f.price);
  const gross = yesCost + noCost;
  const yesFee = sum(yes, (f) => takerFee(input.yesRate, f.size, f.price));
  const noFee = sum(no, (f) => takerFee(input.noRate, f.size, f.price));
  const totalFees = yesFee + noFee;
  const slippage = (gross * input.slippageBps) / 10_000;
  const allIn = gross + totalFees + slippage;
  const net = payout - allIn;
  return {
    payout, yesCost, noCost, gross, yesFee, noFee, totalFees, slippage, allIn,
    netBeforeSlippage: payout - gross - totalFees,
    net,
    apr: annualizedRoi(net, allIn, input.days),
  };
}

export function evaluate(input: ArbInput): ArbResult {
  return settle(input, [{ price: input.yesAsk, size: Infinity }], [{ price: input.noAsk, size: Infinity }]);
}

const LEVEL_SIZES = [250, 500, 750, 1000, 1500];
export const BOOK_DEPTH: number = LEVEL_SIZES.reduce((a, b) => a + b, 0);

export function syntheticBook(bestAsk: number): BookLevel[] {
  // max() keeps level 1 at the quoted ask even when that ask is above the .99 cap
  return LEVEL_SIZES.map((size, i) => ({ price: Math.max(bestAsk, Math.min(0.99, bestAsk + i * 0.01)), size }));
}

export function walkBook(book: BookLevel[], contracts: number): { filled: number; cost: number; vwap: number; topOfBook: number } {
  const fills = fillLevels(book, contracts);
  const filled = sum(fills, (f) => f.size);
  const cost = sum(fills, (f) => f.size * f.price);
  const topOfBook = book[0]?.price ?? 0;
  return { filled, cost, vwap: filled > 0 ? cost / filled : topOfBook, topOfBook };
}

export function evaluateBookWalk(input: ArbInput): ArbResult {
  return settle(input, syntheticBook(input.yesAsk), syntheticBook(input.noAsk));
}

export function breakevenContracts(input: ArbInput): number {
  // Net is concave in size and 0 at size 0, so the first non-negative size from the top is the largest.
  for (let contracts = BOOK_DEPTH; contracts >= 1; contracts--) {
    if (evaluateBookWalk({ ...input, contracts }).net >= -1e-9) return contracts;
  }
  return 0;
}

/** Default of 81 points steps by 50, which lands on every book-level boundary. */
export function sizeCurve(input: ArbInput, points = 81): { contracts: number; quoted: number; walked: number }[] {
  return Array.from({ length: points }, (_, i) => {
    const contracts = Math.max(1, Math.round((i * BOOK_DEPTH) / (points - 1)));
    const at = { ...input, contracts };
    return { contracts, quoted: evaluate(at).net, walked: evaluateBookWalk(at).net };
  });
}

export type RiskLevel = 'RED' | 'AMBER' | 'GREEN';
export interface RuleCheck { field: 'oracle' | 'cutoff' | 'rounding'; label: string; yes: string; no: string; match: boolean }

const RULE_FIELDS = [
  { field: 'oracle', label: 'Oracle', weight: 3 },
  { field: 'cutoff', label: 'Cutoff', weight: 2 },
  { field: 'rounding', label: 'Rounding / ties', weight: 1 },
] as const;

export function scoreResolutionRisk(yes: ResolutionRules, no: ResolutionRules): { level: RiskLevel; score: number; checks: RuleCheck[] } {
  const checks = RULE_FIELDS.map(({ field, label }) => ({ field, label, yes: yes[field], no: no[field], match: yes[field] === no[field] }));
  const score = RULE_FIELDS.reduce((total, { weight }, i) => total + (checks[i].match ? 0 : weight), 0);
  return { level: score >= 3 ? 'RED' : score > 0 ? 'AMBER' : 'GREEN', score, checks };
}
