import type { PaymentRow } from '../types/mortgage';
import { formatDate } from './format';

export function exportAmortizationCsv(rows: PaymentRow[], filename = 'cuadro-amortizacion.csv'): void {
  const header = [
    'Nº cuota',
    'Fecha',
    'Cuota (€)',
    'Intereses (€)',
    'Capital amortizado (€)',
    'Amortización anticipada (€)',
    'Capital pendiente (€)',
    'Intereses acumulados (€)',
    'Capital acumulado (€)',
    'Tipo aplicado (%)',
  ];
  const lines = rows.map((r) =>
    [
      r.index,
      formatDate(r.date),
      r.payment.toFixed(2),
      r.interest.toFixed(2),
      r.principalPaid.toFixed(2),
      (r.extraRepayment ?? 0).toFixed(2),
      r.balance.toFixed(2),
      r.cumulativeInterest.toFixed(2),
      r.cumulativePrincipal.toFixed(2),
      r.appliedRate.toFixed(3),
    ].join(';')
  );
  const csv = [header.join(';'), ...lines].join('\n');
  // BOM para que Excel en Windows detecte UTF-8 correctamente.
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
