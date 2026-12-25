import { useMemo } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BOOK_DEPTH, breakevenContracts, evaluate, evaluateBookWalk, sizeCurve, type ArbInput } from '../engine';
import { count, money, signColor } from './format';

const QUOTED = 'At quoted asks';
const WALKED = 'Walking the book';

function LineKey({ label, color, dash }: { label: string; color: string; dash?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="18" height="4" aria-hidden><line x1="0" y1="2" x2="18" y2="2" stroke={color} strokeWidth="2" strokeDasharray={dash} /></svg>
      {label}
    </span>
  );
}

export default function SizeChart({ input }: { input: ArbInput }) {
  const { yesAsk, noAsk, yesRate, noRate, slippageBps, contracts } = input;
  // Neither depends on the selected size or days, so dragging those sliders does not recompute them.
  const { curve, breakeven } = useMemo(() => {
    const base = { yesAsk, noAsk, yesRate, noRate, slippageBps, contracts: 1, days: 1 };
    return { curve: sizeCurve(base), breakeven: breakevenContracts(base) };
  }, [yesAsk, noAsk, yesRate, noRate, slippageBps]);
  const quoted = evaluate(input).net;
  const walked = evaluateBookWalk(input).net;
  const dot = { x: contracts, r: 4.5, stroke: 'var(--color-panel)', strokeWidth: 2 };

  return (
    <section className="panel flex flex-col">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="panel-title">Net profit vs size</h2>
        <p>
          {breakeven === 0 ? 'No profitable size' : (
            <>Breakeven size: <span className="num">{count(breakeven)}</span> contracts{breakeven === BOOK_DEPTH && ' (full demo book)'}</>
          )}
        </p>
      </div>
      <div className="flex flex-wrap gap-x-4 text-xs text-muted">
        <LineKey label={QUOTED} color="var(--color-muted)" dash="5 3" />
        <LineKey label={WALKED} color="var(--color-ink)" />
      </div>
      <div className="num mt-2 min-h-52 flex-1 text-xs">
        <ResponsiveContainer width="100%" height="100%" minHeight={208}>
          <LineChart data={curve} margin={{ top: 8, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-line)" vertical={false} />
            <XAxis
              dataKey="contracts"
              type="number"
              domain={[1, BOOK_DEPTH]}
              ticks={[1, 1000, 2000, 3000, BOOK_DEPTH]}
              tickFormatter={count}
              tick={{ fill: 'var(--color-muted)' }}
              stroke="var(--color-line)"
            />
            <YAxis
              width={60}
              tickFormatter={(v: number) => money(v, Number.isInteger(v) ? 0 : 2)}
              tick={{ fill: 'var(--color-muted)' }}
              stroke="var(--color-line)"
            />
            <Tooltip
              isAnimationActive={false}
              cursor={{ stroke: 'var(--color-muted)' }}
              contentStyle={{ background: 'var(--color-raised)', border: '1px solid var(--color-line)', borderRadius: 4 }}
              itemStyle={{ color: 'var(--color-ink)', padding: 0 }}
              labelStyle={{ color: 'var(--color-muted)' }}
              labelFormatter={(size) => `${count(Number(size))} contracts`}
              formatter={(value) => money(Number(value), 4)}
            />
            <ReferenceLine y={0} stroke="var(--color-muted)" ifOverflow="extendDomain" />
            <ReferenceLine x={contracts} stroke="var(--color-muted)" strokeDasharray="2 3" />
            <Line dataKey="quoted" name={QUOTED} stroke="var(--color-muted)" strokeWidth={2} strokeDasharray="5 3" dot={false} isAnimationActive={false} />
            <Line dataKey="walked" name={WALKED} stroke="var(--color-ink)" strokeWidth={2} dot={false} isAnimationActive={false} />
            <ReferenceDot {...dot} y={quoted} fill="var(--color-muted)" />
            <ReferenceDot {...dot} y={walked} fill="var(--color-ink)" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-xs text-muted">
        At <span className="num">{count(contracts)}</span> contracts: quoted{' '}
        <span className={`num ${signColor(quoted)}`}>{money(quoted, 4)}</span>, walking the book{' '}
        <span className={`num ${signColor(walked)}`}>{money(walked, 4)}</span>
      </p>
    </section>
  );
}
