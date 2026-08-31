import { useState } from 'react';
import type { EarlyRepayment, EarlyRepaymentMode, MortgageResult } from '../types/mortgage';
import { formatCurrency, formatDate, formatMonthsAsYears } from '../utils/format';
import { newId } from '../defaults';

export function EarlyRepaymentPanel({
  repayments,
  termYears,
  result,
  onChange,
}: {
  repayments: EarlyRepayment[];
  termYears: number;
  result: MortgageResult;
  onChange: (r: EarlyRepayment[]) => void;
}) {
  const [amount, setAmount] = useState(10000);
  const [month, setMonth] = useState(12);
  const [mode, setMode] = useState<EarlyRepaymentMode>('reducirPlazo');

  function add() {
    if (amount <= 0 || month < 1) return;
    onChange([...repayments, { id: newId(), amount, month, mode }]);
  }
  function remove(id: string) {
    onChange(repayments.filter((r) => r.id !== id));
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>¿Qué pasa si amortizo anticipadamente?</h2>
      </div>
      <p className="card-sub">
        Añade una o varias amortizaciones anticipadas y compara el resultado con y sin ellas.
      </p>

      <div className="two-col">
        <div className="field">
          <label htmlFor="early-amount">Importe a amortizar</label>
          <div className="amount-input-row">
            <input
              id="early-amount"
              type="number"
              min={100}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>€</span>
          </div>
        </div>
        <div className="field">
          <label htmlFor="early-month">Mes de amortización</label>
          <div className="amount-input-row">
            <input
              id="early-month"
              type="number"
              min={1}
              max={termYears * 12}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>cuota nº</span>
          </div>
        </div>
      </div>

      <div className="field">
        <div className="field-label-row">
          <label>Modalidad</label>
        </div>
        <div className="system-toggle" role="radiogroup" aria-label="Modalidad de amortización anticipada">
          <button type="button" className="tab-card" role="radio" aria-checked={mode === 'reducirPlazo'} aria-pressed={mode === 'reducirPlazo'} onClick={() => setMode('reducirPlazo')}>
            Reducir plazo
          </button>
          <button type="button" className="tab-card" role="radio" aria-checked={mode === 'reducirCuota'} aria-pressed={mode === 'reducirCuota'} onClick={() => setMode('reducirCuota')}>
            Reducir cuota
          </button>
        </div>
      </div>

      <button type="button" className="btn btn-primary" onClick={add}>
        Añadir amortización
      </button>

      {repayments.length > 0 && (
        <div className="repayment-list">
          {repayments.map((r) => (
            <div className="repayment-item" key={r.id}>
              <span>
                {formatCurrency(r.amount, true)} en la cuota nº{r.month} ·{' '}
                {r.mode === 'reducirPlazo' ? 'reduce plazo' : 'reduce cuota'}
              </span>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(r.id)}>
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}

      {repayments.length > 0 && (
        <div className="kpi-grid" style={{ marginTop: 16 }}>
          <div className="kpi-card">
            <div className="kpi-label">Intereses ahorrados</div>
            <div className="kpi-value num accent-capital">{formatCurrency(result.interestSaved)}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Tiempo ahorrado</div>
            <div className="kpi-value num">
              {result.monthsSaved > 0 ? formatMonthsAsYears(result.monthsSaved) : '—'}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Nueva fecha de fin</div>
            <div className="kpi-value num" style={{ fontSize: 16 }}>
              {formatDate(result.payoffDate)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
