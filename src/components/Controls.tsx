import { useId } from 'react';
import { FEE_PRESETS, FEE_PRESETS_AS_OF } from '../engine';
import { count, money } from './format';

export interface FormState {
  yesAsk: number;
  noAsk: number;
  yesFeeId: string;
  noFeeId: string;
  contracts: number;
  days: number;
  slippageBps: number;
}

interface SliderProps {
  label: string;
  value: number;
  text: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}

function Slider({ label, value, text, min, max, step = 1, onChange }: SliderProps) {
  const id = useId();
  return (
    <div>
      <div className="flex justify-between gap-2">
        <label htmlFor={id} className="text-muted">{label}</label>
        <output htmlFor={id} className="num">{text}</output>
      </div>
      <input
        id={id}
        type="range"
        className="mt-1 block w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function FeeSelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const id = useId();
  return (
    <div>
      <div className="flex justify-between gap-2">
        <label htmlFor={id} className="text-muted">{label}</label>
        <span className="num">rate {FEE_PRESETS.find((p) => p.id === value)?.rate}</span>
      </div>
      <select
        id={id}
        className="mt-1 block w-full rounded border border-line bg-raised px-2 py-1.5"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {FEE_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
    </div>
  );
}

interface Props {
  form: FormState;
  yesVenue: string;
  noVenue: string;
  onChange: (patch: Partial<FormState>) => void;
}

export default function Controls({ form, yesVenue, noVenue, onChange }: Props) {
  const legend = 'mb-2 text-xs font-semibold wrap-anywhere';
  return (
    <section className="panel" aria-label="Inputs">
      <div className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
        <fieldset className="min-w-0 space-y-3">
          <legend className={legend}>YES leg · {yesVenue}</legend>
          <Slider label="YES ask" value={form.yesAsk} text={money(form.yesAsk)} min={0.01} max={0.99} step={0.01} onChange={(yesAsk) => onChange({ yesAsk })} />
          <FeeSelect label="YES fee preset" value={form.yesFeeId} onChange={(yesFeeId) => onChange({ yesFeeId })} />
        </fieldset>
        <div className="border-line lg:border-t lg:pt-3">
          <fieldset className="min-w-0 space-y-3">
            <legend className={legend}>NO leg · {noVenue}</legend>
            <Slider label="NO ask" value={form.noAsk} text={money(form.noAsk)} min={0.01} max={0.99} step={0.01} onChange={(noAsk) => onChange({ noAsk })} />
            <FeeSelect label="NO fee preset" value={form.noFeeId} onChange={(noFeeId) => onChange({ noFeeId })} />
          </fieldset>
        </div>
        <div className="border-line lg:border-t lg:pt-3">
          <fieldset className="min-w-0 space-y-3">
            <legend className={legend}>Position</legend>
            <Slider label="Contracts" value={form.contracts} text={count(form.contracts)} min={1} max={4000} onChange={(contracts) => onChange({ contracts })} />
            <Slider label="Days to resolution" value={form.days} text={count(form.days)} min={0} max={365} onChange={(days) => onChange({ days })} />
            <Slider label="Slippage" value={form.slippageBps} text={`${form.slippageBps} bps`} min={0} max={100} onChange={(slippageBps) => onChange({ slippageBps })} />
          </fieldset>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">Fee presets as of {FEE_PRESETS_AS_OF}.</p>
    </section>
  );
}
