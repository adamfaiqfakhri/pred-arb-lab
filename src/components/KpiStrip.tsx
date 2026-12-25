import { CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ArbResult, RiskLevel, RuleCheck } from '../engine';
import { money, percent, RISK_TEXT, signColor } from './format';

const RISK_ICON = { RED: OctagonAlert, AMBER: TriangleAlert, GREEN: CircleCheck };

function Kpi({ label, note, color = '', children }: { label: string; note: string; color?: string; children: ReactNode }) {
  return (
    <div className="panel">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`num mt-0.5 text-xl font-semibold wrap-anywhere ${color}`}>{children}</dd>
      <dd className="num mt-0.5 text-xs text-muted">{note}</dd>
    </div>
  );
}

interface Props {
  result: ArbResult;
  days: number;
  risk: { level: RiskLevel; checks: RuleCheck[] };
}

export default function KpiStrip({ result: r, days, risk }: Props) {
  const Icon = RISK_ICON[risk.level];
  const differing = risk.checks.filter((c) => !c.match).length;
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      <Kpi label="Gross Cost" note={`YES ${money(r.yesCost)} + NO ${money(r.noCost)}`}>{money(r.gross)}</Kpi>
      <Kpi label="Total Fees" note={`YES ${money(r.yesFee, 4)} + NO ${money(r.noFee, 4)}`}>{money(r.totalFees, 4)}</Kpi>
      <Kpi label="Net Spread" note={`${money(r.netBeforeSlippage, 4)} before slippage`} color={signColor(r.net)}>{money(r.net, 4)}</Kpi>
      <Kpi label="APR" note={r.apr === null ? 'needs at least 1 day' : `simple, over ${days} ${days === 1 ? 'day' : 'days'}`} color={r.apr === null ? 'text-muted' : signColor(r.apr)}>
        {r.apr === null ? 'n/a' : percent(r.apr)}
      </Kpi>
      <Kpi label="Resolution Risk" note={`${differing} of ${risk.checks.length} rules differ`} color={RISK_TEXT[risk.level]}>
        <span className="inline-flex items-center gap-1.5 rounded border border-current px-2 text-base leading-6">
          <Icon size={16} aria-hidden /> {risk.level}
        </span>
      </Kpi>
    </dl>
  );
}
