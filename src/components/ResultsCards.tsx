import type { MortgageResult } from '../types/mortgage';
import { formatCurrency, formatPercent } from '../utils/format';
import { InfoTip } from './InfoTip';

export function ResultsCards({ result }: { result: MortgageResult }) {
  const isVariableLike = result.maxPayment - result.minPayment > 1;
  return (
    <div className="card">
      <div className="card-header">
        <h2>Resumen</h2>
        <span className="card-eyebrow">{result.effectiveMonths} cuotas</span>
      </div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Cuota inicial</div>
          <div className="kpi-value num">{formatCurrency(result.initialPayment, true)}</div>
          <div className="kpi-sub">al mes</div>
        </div>
        {isVariableLike && (
          <div className="kpi-card">
            <div className="kpi-label">Cuota máx. simulada</div>
            <div className="kpi-value num">{formatCurrency(result.maxPayment, true)}</div>
            <div className="kpi-sub">según escenario elegido</div>
          </div>
        )}
        <div className="kpi-card">
          <div className="kpi-label">Total intereses</div>
          <div className="kpi-value num accent-interes">{formatCurrency(result.totalInterest)}</div>
          <div className="kpi-sub">durante toda la vida del préstamo</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total pagado</div>
          <div className="kpi-value num">{formatCurrency(result.totalPaid)}</div>
          <div className="kpi-sub">capital + intereses</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">
            % intereses
            <InfoTip text="Porcentaje del total pagado que corresponde a intereses, frente al capital prestado." />
          </div>
          <div className="kpi-value num">{formatPercent(result.interestToPrincipalRatio, 1)}</div>
          <div className="kpi-sub">sobre el total pagado</div>
        </div>
        {result.totalCostWithExtras > result.totalPaid + 1 && (
          <div className="kpi-card">
            <div className="kpi-label">Coste total con gastos</div>
            <div className="kpi-value num">{formatCurrency(result.totalCostWithExtras)}</div>
            <div className="kpi-sub">incluye apertura, tasación y seguros</div>
          </div>
        )}
      </div>
    </div>
  );
}
