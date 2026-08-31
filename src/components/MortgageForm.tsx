import type { AmortizationSystem, EuriborScenario, MortgageInput, MortgageType } from '../types/mortgage';
import { InfoTip } from './InfoTip';
import { EuriborScenarioPicker } from './EuriborScenarioPicker';
import { MixedTimeline } from './MixedTimeline';

const TYPE_LABELS: Record<MortgageType, string> = {
  fija: 'Fija',
  variable: 'Variable',
  mixta: 'Mixta',
};

export function MortgageForm({
  input,
  onChange,
  errors,
}: {
  input: MortgageInput;
  onChange: (next: MortgageInput) => void;
  errors: string[];
}) {
  function patch(partial: Partial<MortgageInput>) {
    onChange({ ...input, ...partial });
  }

  return (
    <div className="card" aria-label="Datos de la hipoteca">
      <div className="card-header">
        <h2>Tu hipoteca</h2>
      </div>

      {errors.length > 0 && (
        <div className="error-banner" role="alert">
          <strong>Revisa estos datos:</strong>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Importe */}
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="principal">Importe del préstamo</label>
        </div>
        <div className="amount-input-row">
          <input
            id="principal"
            type="number"
            min={1000}
            step={1000}
            value={input.principal}
            onChange={(e) => patch({ principal: Number(e.target.value) })}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>€</span>
        </div>
        <input
          type="range"
          min={30000}
          max={1000000}
          step={5000}
          value={Math.min(Math.max(input.principal, 30000), 1000000)}
          onChange={(e) => patch({ principal: Number(e.target.value) })}
          aria-label="Importe del préstamo (deslizador)"
        />
        <div className="range-scale">
          <span>30.000 €</span>
          <span>1.000.000 €</span>
        </div>
      </div>

      {/* Plazo */}
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="term">Plazo — {input.termYears} años</label>
        </div>
        <input
          id="term"
          type="range"
          min={5}
          max={40}
          step={1}
          value={input.termYears}
          onChange={(e) => patch({ termYears: Number(e.target.value) })}
        />
        <div className="range-scale">
          <span>5 años</span>
          <span>40 años</span>
        </div>
      </div>

      {/* Tipo de hipoteca */}
      <div className="field">
        <div className="field-label-row">
          <label>Tipo de hipoteca</label>
        </div>
        <div className="tab-group" role="tablist" aria-label="Tipo de hipoteca">
          {(Object.keys(TYPE_LABELS) as MortgageType[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-pressed={input.type === t}
              aria-selected={input.type === t}
              className="tab-card"
              onClick={() => patch({ type: t })}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Sistema de amortización */}
      <div className="field">
        <div className="field-label-row">
          <label>Sistema de amortización</label>
          <InfoTip text="Sistema francés: cuota constante, es el habitual en España. Sistema alemán: capital constante, cuota decreciente; es menos frecuente pero también se utiliza." />
        </div>
        <div className="system-toggle" role="radiogroup" aria-label="Sistema de amortización">
          {(['frances', 'aleman'] as AmortizationSystem[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={input.system === s}
              aria-pressed={input.system === s}
              className="tab-card"
              onClick={() => patch({ system: s })}
            >
              {s === 'frances' ? 'Francés (cuota fija)' : 'Alemán (cuota decreciente)'}
            </button>
          ))}
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '18px 0' }} />

      {input.type === 'fija' && (
        <FixedFields tin={input.fixed?.tin ?? 0} tae={input.taeInformative} onChange={(fixed, tae) => patch({ fixed, taeInformative: tae })} />
      )}

      {input.type === 'variable' && input.variable && (
        <VariableFields
          principal={input.principal}
          termYears={input.termYears}
          spread={input.variable.spread}
          reviewFrequencyMonths={input.variable.reviewFrequencyMonths}
          euriborScenario={input.variable.euriborScenario}
          onChange={(variable) => patch({ variable })}
        />
      )}

      {input.type === 'mixta' && input.mixed && (
        <MixedFields
          termYears={input.termYears}
          mixed={input.mixed}
          onChange={(mixed) => patch({ mixed })}
        />
      )}
    </div>
  );
}

function FixedFields({
  tin,
  tae,
  onChange,
}: {
  tin: number;
  tae?: number;
  onChange: (fixed: { tin: number }, tae?: number) => void;
}) {
  return (
    <div>
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="tin">TIN — tipo de interés nominal</label>
          <InfoTip text="El TIN es el tipo de interés nominal utilizado para calcular los intereses del préstamo cada período." />
        </div>
        <div className="amount-input-row">
          <input
            id="tin"
            type="number"
            step="0.01"
            min={0}
            max={15}
            value={tin}
            onChange={(e) => onChange({ tin: Number(e.target.value) }, tae)}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
        </div>
        <input
          type="range"
          min={0.5}
          max={7}
          step={0.05}
          value={Math.min(Math.max(tin, 0.5), 7)}
          onChange={(e) => onChange({ tin: Number(e.target.value) }, tae)}
        />
      </div>
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="tae">TAE (informativa)</label>
          <InfoTip text="La TAE incorpora determinados costes y permite comparar mejor ofertas entre bancos, pero no se utiliza para calcular la cuota mensual." />
        </div>
        <div className="amount-input-row">
          <input
            id="tae"
            type="number"
            step="0.01"
            min={0}
            max={20}
            value={tae ?? ''}
            onChange={(e) => onChange({ tin }, e.target.value === '' ? undefined : Number(e.target.value))}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
        </div>
        <p className="field-hint">Dato solo informativo. No se usa en el cálculo de la cuota.</p>
      </div>
    </div>
  );
}

function VariableFields({
  spread,
  reviewFrequencyMonths,
  euriborScenario,
  termYears,
  onChange,
}: {
  principal: number;
  termYears: number;
  spread: number;
  reviewFrequencyMonths: 6 | 12;
  euriborScenario: EuriborScenario;
  onChange: (v: NonNullable<MortgageInput['variable']>) => void;
}) {
  const applied = euriborScenario.initialRate + spread;
  return (
    <div>
      <div className="field">
        <div className="field-label-row">
          <label htmlFor="spread">Diferencial</label>
          <InfoTip text="Porcentaje que el banco suma al euríbor para calcular el tipo aplicado." />
        </div>
        <div className="amount-input-row">
          <input
            id="spread"
            type="number"
            step="0.01"
            min={0}
            max={5}
            value={spread}
            onChange={(e) => onChange({ spread: Number(e.target.value), reviewFrequencyMonths, euriborScenario })}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
        </div>
      </div>

      <div className="field">
        <div className="field-label-row">
          <label htmlFor="review-freq">Frecuencia de revisión</label>
        </div>
        <select
          id="review-freq"
          value={reviewFrequencyMonths}
          onChange={(e) => onChange({ spread, reviewFrequencyMonths: Number(e.target.value) as 6 | 12, euriborScenario })}
        >
          <option value={12}>Anual</option>
          <option value={6}>Semestral</option>
        </select>
      </div>

      <div className="callout neutral">
        <span>
          Tipo aplicado = Euríbor ({euriborScenario.initialRate.toFixed(2)}%) + diferencial ({spread.toFixed(2)}%) ={' '}
          <strong>{applied.toFixed(2)}%</strong>
        </span>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <EuriborScenarioPicker
          scenario={euriborScenario}
          termYears={termYears}
          onChange={(s) => onChange({ spread, reviewFrequencyMonths, euriborScenario: s })}
        />
      </div>
    </div>
  );
}

function MixedFields({
  mixed,
  termYears,
  onChange,
}: {
  mixed: NonNullable<MortgageInput['mixed']>;
  termYears: number;
  onChange: (m: NonNullable<MortgageInput['mixed']>) => void;
}) {
  return (
    <div>
      <MixedTimeline
        fixedYears={mixed.fixedYears}
        termYears={termYears}
        fixedTin={mixed.fixedTin}
        euriborInitial={mixed.euriborScenario.initialRate}
        spread={mixed.spread}
      />

      <div className="two-col" style={{ marginTop: 16 }}>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="fixed-years">Duración del tramo fijo</label>
          </div>
          <div className="amount-input-row">
            <input
              id="fixed-years"
              type="number"
              min={1}
              max={termYears - 1}
              value={mixed.fixedYears}
              onChange={(e) => onChange({ ...mixed, fixedYears: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>años</span>
          </div>
        </div>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="fixed-tin">TIN tramo fijo</label>
          </div>
          <div className="amount-input-row">
            <input
              id="fixed-tin"
              type="number"
              step="0.01"
              value={mixed.fixedTin}
              onChange={(e) => onChange({ ...mixed, fixedTin: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="field-label-row">
          <label htmlFor="mixed-spread">Diferencial del tramo variable</label>
          <InfoTip text="Porcentaje que el banco suma al euríbor durante la fase variable de la hipoteca mixta." />
        </div>
        <div className="amount-input-row">
          <input
            id="mixed-spread"
            type="number"
            step="0.01"
            value={mixed.spread}
            onChange={(e) => onChange({ ...mixed, spread: Number(e.target.value) })}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
        </div>
      </div>

      <div className="field">
        <div className="field-label-row">
          <label htmlFor="mixed-review-freq">Frecuencia de revisión (tramo variable)</label>
        </div>
        <select
          id="mixed-review-freq"
          value={mixed.reviewFrequencyMonths}
          onChange={(e) => onChange({ ...mixed, reviewFrequencyMonths: Number(e.target.value) as 6 | 12 })}
        >
          <option value={12}>Anual</option>
          <option value={6}>Semestral</option>
        </select>
      </div>

      <div className="field">
        <EuriborScenarioPicker
          scenario={mixed.euriborScenario}
          termYears={termYears - mixed.fixedYears}
          onChange={(s) => onChange({ ...mixed, euriborScenario: s })}
        />
      </div>
    </div>
  );
}

