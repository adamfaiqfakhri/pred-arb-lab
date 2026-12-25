import { Bar, BarChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import type { ArbResult } from '../engine';
import { money, signColor } from './format';

export default function CostChart({ result: r, contracts }: { result: ArbResult; contracts: number }) {
  const parts = [
    { label: 'YES ask', value: r.yesCost / contracts, color: 'var(--color-yes)' },
    { label: 'NO ask', value: r.noCost / contracts, color: 'var(--color-no)' },
    { label: 'YES fee', value: r.yesFee / contracts, color: 'var(--color-fee)' },
    { label: 'NO fee', value: r.noFee / contracts, color: 'var(--color-fee)' },
    { label: 'Slippage', value: r.slippage / contracts, color: 'var(--color-slip)' },
  ];
  const allIn = r.allIn / contracts;
  const net = r.net / contracts;
  const max = Math.max(1.1, allIn * 1.05);

  return (
    <section className="panel">
      <h2 className="panel-title">Cost vs $1.00</h2>
      <p className="text-xs text-muted">Per contract, at quoted asks</p>
      {/* The table below carries the same numbers, so the drawing is hidden from screen readers. */}
      <div aria-hidden className="num text-xs">
        <ResponsiveContainer width="100%" height={92}>
          <BarChart
            layout="vertical"
            accessibilityLayer={false}
            data={[Object.fromEntries(parts.map((p) => [p.label, p.value]))]}
            margin={{ top: 20, right: 20, bottom: 0, left: 20 }}
          >
            <XAxis
              type="number"
              domain={[0, max]}
              interval="equidistantPreserveStart"
              ticks={[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].filter((t) => t <= max)}
              tickFormatter={(v: number) => money(v)}
              tick={{ fill: 'var(--color-muted)' }}
              stroke="var(--color-line)"
            />
            <YAxis type="category" hide />
            {parts.map((p) => (
              <Bar
                key={p.label}
                dataKey={p.label}
                stackId="cost"
                fill={p.color}
                // The gap between segments; slippage is often under 1px and a stroke would erase it.
                stroke={p.label === 'Slippage' ? 'none' : 'var(--color-panel)'}
                barSize={24}
                isAnimationActive={false}
              />
            ))}
            <ReferenceLine
              x={1}
              stroke="var(--color-ink)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              label={{ value: '$1.00 payout', position: 'top', fill: 'var(--color-ink)' }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="mt-2 w-full">
        <caption className="sr-only">Cost per contract</caption>
        <tbody>
          {parts.map((p) => (
            <tr key={p.label} className="border-t border-line">
              <th scope="row" className="py-0.5 text-left font-normal text-muted">
                <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[2px]" style={{ background: p.color }} />
                {p.label}
              </th>
              <td className="num text-right">{money(p.value, 6)}</td>
            </tr>
          ))}
          <tr className="border-t border-muted font-semibold">
            <th scope="row" className="py-0.5 text-left">All-in cost</th>
            <td className="num text-right">{money(allIn, 6)}</td>
          </tr>
          <tr className="font-semibold">
            <th scope="row" className="py-0.5 text-left">Left from $1.00</th>
            <td className={`num text-right ${signColor(r.net)}`}>{money(net, 6)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
