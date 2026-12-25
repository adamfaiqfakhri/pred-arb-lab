import { Check, TriangleAlert } from 'lucide-react';
import type { RiskLevel, RuleCheck } from '../engine';
import { RISK_TEXT, utc } from './format';

interface Props {
  yesVenue: string;
  noVenue: string;
  risk: { level: RiskLevel; checks: RuleCheck[] };
}

export default function RulesDiff({ yesVenue, noVenue, risk }: Props) {
  return (
    <section className="panel">
      <h2 className="panel-title">Resolution rules</h2>
      <table className="mt-2 w-full table-fixed wrap-anywhere">
        <thead>
          <tr className="text-left align-bottom text-xs text-muted">
            <th scope="col" className="w-22 pb-1 font-normal sm:w-44">Rule</th>
            <th scope="col" className="px-2 pb-1 font-normal">YES · {yesVenue}</th>
            <th scope="col" className="px-2 pb-1 font-normal">NO · {noVenue}</th>
          </tr>
        </thead>
        <tbody>
          {risk.checks.map((c) => (
            <tr key={c.field} className={`border-t border-line align-top ${c.match ? '' : 'bg-raised'}`}>
              <th scope="row" className="py-1.5 pl-1 text-left font-normal sm:pr-3">
                <span className="flex flex-col gap-x-3 sm:flex-row sm:justify-between">
                  {c.label}
                  <span className={`inline-flex items-center gap-1 text-xs ${c.match ? 'text-muted' : RISK_TEXT[risk.level]}`}>
                    {c.match ? <Check size={13} aria-hidden /> : <TriangleAlert size={13} aria-hidden />}
                    {c.match ? 'Match' : 'Differs'}
                  </span>
                </span>
              </th>
              <td className="px-2 py-1.5">{c.field === 'cutoff' ? utc(c.yes) : c.yes}</td>
              <td className="px-2 py-1.5">{c.field === 'cutoff' ? utc(c.no) : c.no}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
