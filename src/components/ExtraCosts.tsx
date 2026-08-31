import type { ExtraCosts as ExtraCostsType } from '../types/mortgage';
import { formatCurrency } from '../utils/format';
import { InfoTip } from './InfoTip';

export function ExtraCostsPanel({
  costs,
  principal,
  initialCosts,
  annualRecurringCosts,
  onChange,
}: {
  costs: ExtraCostsType;
  principal: number;
  initialCosts: number;
  annualRecurringCosts: number;
  onChange: (c: ExtraCostsType) => void;
}) {
  function patch(p: Partial<ExtraCostsType>) {
    onChange({ ...costs, ...p });
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>Costes adicionales</h2>
        <InfoTip text="Estos gastos no forman parte del préstamo en sí, pero afectan al coste real de la operación. No se asumen automáticamente: solo se incluyen los que introduzcas." />
      </div>
      <p className="card-sub">
        Coste del préstamo (capital + intereses) frente a costes asociados a la operación —
        apertura, tasación, notaría, seguros o productos vinculados.
      </p>

      <div className="two-col">
        <div className="field">
          <label htmlFor="opening-fee">Comisión de apertura</label>
          <div className="amount-input-row">
            <input
              id="opening-fee"
              type="number"
              step="0.01"
              min={0}
              max={5}
              value={costs.openingFeePct}
              onChange={(e) => patch({ openingFeePct: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>%</span>
          </div>
          <p className="field-hint">{formatCurrency((costs.openingFeePct / 100) * principal, true)} sobre el capital</p>
        </div>
        <div className="field">
          <label htmlFor="appraisal">Tasación</label>
          <div className="amount-input-row">
            <input
              id="appraisal"
              type="number"
              min={0}
              value={costs.appraisal}
              onChange={(e) => patch({ appraisal: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>€</span>
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="field">
          <label htmlFor="other-initial">Otros costes iniciales</label>
          <div className="amount-input-row">
            <input
              id="other-initial"
              type="number"
              min={0}
              value={costs.otherInitial}
              onChange={(e) => patch({ otherInitial: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>€</span>
          </div>
          <p className="field-hint">Notaría, gestoría, registro…</p>
        </div>
        <div className="field">
          <label htmlFor="linked-products">Productos vinculados</label>
          <div className="amount-input-row">
            <input
              id="linked-products"
              type="number"
              min={0}
              value={costs.linkedProductsAnnual}
              onChange={(e) => patch({ linkedProductsAnnual: Number(e.target.value) })}
            />
            <span className="num" style={{ color: 'var(--ink-faint)' }}>€/año</span>
          </div>
        </div>
      </div>

      <div className="field">
        <label htmlFor="insurance">Seguro (hogar/vida) asociado</label>
        <div className="amount-input-row">
          <input
            id="insurance"
            type="number"
            min={0}
            value={costs.insuranceAnnual}
            onChange={(e) => patch({ insuranceAnnual: Number(e.target.value) })}
          />
          <span className="num" style={{ color: 'var(--ink-faint)' }}>€/año</span>
        </div>
      </div>

      {(initialCosts > 0 || annualRecurringCosts > 0) && (
        <div className="callout neutral">
          <span>
            Costes iniciales: <strong>{formatCurrency(initialCosts, true)}</strong>. Costes anuales
            recurrentes: <strong>{formatCurrency(annualRecurringCosts, true)}</strong>/año. No se asumen
            impuestos ni gastos que dependan de tu operación concreta: añádelos aquí si aplican.
          </span>
        </div>
      )}
    </div>
  );
}
