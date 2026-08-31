import { Fragment } from 'react';
import type { EuriborScenario, EuriborScenarioType } from '../types/mortgage';
import { InfoTip } from './InfoTip';

const SCENARIO_LABELS: Record<EuriborScenarioType, string> = {
  optimista: 'Optimista',
  central: 'Central',
  pesimista: 'Pesimista',
  personalizado: 'Personalizado',
};

const SCENARIO_DESCRIPTIONS: Record<EuriborScenarioType, string> = {
  optimista: 'El euríbor desciende gradualmente (−0,15 p.p./año aprox.).',
  central: 'El euríbor se mantiene estable en el nivel actual.',
  pesimista: 'El euríbor sube gradualmente (+0,15 p.p./año aprox.).',
  personalizado: 'Defines tú mismo el euríbor estimado para cada año.',
};

export function EuriborScenarioPicker({
  scenario,
  onChange,
  termYears,
}: {
  scenario: EuriborScenario;
  onChange: (s: EuriborScenario) => void;
  termYears: number;
}) {
  return (
    <div>
      <div className="field-label-row">
        <label>Escenario de evolución del euríbor</label>
        <InfoTip text="Estas opciones son simulaciones, no predicciones. Nadie puede saber con certeza cómo evolucionará el euríbor en el futuro." />
      </div>
      <div className="select-row" style={{ marginBottom: 8 }}>
        <select
          value={scenario.type}
          onChange={(e) => onChange({ ...scenario, type: e.target.value as EuriborScenarioType })}
          aria-label="Tipo de escenario de euríbor"
        >
          {(Object.keys(SCENARIO_LABELS) as EuriborScenarioType[]).map((k) => (
            <option key={k} value={k}>
              {SCENARIO_LABELS[k]}
            </option>
          ))}
        </select>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <label style={{ marginRight: 6, fontSize: 12.5 }} htmlFor="euribor-actual">
            Euríbor actual
          </label>
        </div>
      </div>
      <div className="amount-input-row" style={{ marginBottom: 6 }}>
        <input
          id="euribor-actual"
          type="number"
          step="0.01"
          value={scenario.initialRate}
          onChange={(e) => onChange({ ...scenario, initialRate: Number(e.target.value) })}
          aria-label="Euríbor actual en porcentaje"
        />
        <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
      </div>
      <p className="field-hint">{SCENARIO_DESCRIPTIONS[scenario.type]}</p>

      {scenario.type === 'personalizado' && (
        <CustomEuriborEditor scenario={scenario} onChange={onChange} termYears={termYears} />
      )}
    </div>
  );
}

function CustomEuriborEditor({
  scenario,
  onChange,
  termYears,
}: {
  scenario: EuriborScenario;
  onChange: (s: EuriborScenario) => void;
  termYears: number;
}) {
  const points = scenario.points ?? [{ year: 1, rate: scenario.initialRate }];
  const years = Array.from({ length: Math.min(termYears, 40) }, (_, i) => i + 1);

  function valueForYear(year: number): number {
    const exact = points.find((p) => p.year === year);
    if (exact) return exact.rate;
    return points.filter((p) => p.year <= year).sort((a, b) => b.year - a.year)[0]?.rate ?? scenario.initialRate;
  }

  function setYear(year: number, rate: number) {
    const others = points.filter((p) => p.year !== year);
    const next = [...others, { year, rate }].sort((a, b) => a.year - b.year);
    onChange({ ...scenario, points: next });
  }

  return (
    <div style={{ marginTop: 8 }}>
      <p className="field-hint" style={{ marginBottom: 6 }}>
        Introduce el euríbor estimado para cada año de la hipoteca. Los años no editados heredan el
        valor del año anterior.
      </p>
      <div className="euribor-year-grid">
        {years.map((y) => (
          <Fragment key={y}>
            <label htmlFor={`euribor-year-${y}`}>Año {y}</label>
            <input
              id={`euribor-year-${y}`}
              type="number"
              step="0.01"
              value={valueForYear(y)}
              onChange={(e) => setYear(y, Number(e.target.value))}
            />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
