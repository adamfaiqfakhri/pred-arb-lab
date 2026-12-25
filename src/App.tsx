import { useState } from 'react';
import Controls, { type FormState } from './components/Controls';
import CostChart from './components/CostChart';
import KpiStrip from './components/KpiStrip';
import RulesDiff from './components/RulesDiff';
import SizeChart from './components/SizeChart';
import { evaluate, FEE_PRESETS, PAIRS, scoreResolutionRisk, SNAPSHOT_LABEL, type ArbInput, type ArbPair } from './engine';

const formFrom = (p: ArbPair): FormState => ({
  yesAsk: p.yes.ask,
  noAsk: p.no.ask,
  yesFeeId: p.yes.feeId,
  noFeeId: p.no.feeId,
  contracts: p.contracts,
  days: p.days,
  slippageBps: p.slippageBps,
});

const rateOf = (id: string) => FEE_PRESETS.find((p) => p.id === id)!.rate;

export default function App() {
  const [pair, setPair] = useState(PAIRS[0]);
  const [form, setForm] = useState(() => formFrom(PAIRS[0]));

  const input: ArbInput = {
    yesAsk: form.yesAsk,
    noAsk: form.noAsk,
    yesRate: rateOf(form.yesFeeId),
    noRate: rateOf(form.noFeeId),
    contracts: form.contracts,
    days: form.days,
    slippageBps: form.slippageBps,
  };
  const result = evaluate(input);
  const risk = scoreResolutionRisk(pair.yes.rules, pair.no.rules);

  return (
    <div className="mx-auto max-w-[1440px] space-y-3 p-4">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="font-mono text-lg font-semibold">pred-arb-lab</h1>
        <span className="rounded border border-line px-2 py-0.5 text-xs text-muted">{SNAPSHOT_LABEL}</span>
        <p role="note" className="rounded border border-warn bg-raised px-3 py-1 lg:ml-auto">
          Educational simulator only · Illustrative demo data · Not financial advice
        </p>
      </header>

      <div role="group" aria-label="Demo pair" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {PAIRS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === pair.id}
            onClick={() => {
              setPair(p);
              setForm(formFrom(p));
            }}
            className="cursor-pointer rounded border border-line bg-panel px-3 py-2 text-left wrap-anywhere hover:bg-raised aria-pressed:border-yes aria-pressed:bg-raised"
          >
            <span className="block text-xs text-muted">{p.category}</span>
            <span className="block leading-snug">{p.title}</span>
          </button>
        ))}
      </div>

      <main className="grid items-start gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Controls
          form={form}
          yesVenue={pair.yes.venue}
          noVenue={pair.no.venue}
          onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        />
        <div className="min-w-0 space-y-3">
          <KpiStrip result={result} days={form.days} risk={risk} />
          <div className="grid gap-3 lg:grid-cols-2">
            <CostChart result={result} contracts={form.contracts} />
            <SizeChart input={input} />
          </div>
          <RulesDiff yesVenue={pair.yes.venue} noVenue={pair.no.venue} risk={risk} />
        </div>
      </main>
    </div>
  );
}
